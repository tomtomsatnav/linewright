// Reviews one whole game: a verdict on every move of both players, and an accuracy score. No DOM.
import { Chess } from '../vendor/chess.js';
import { posKey, moveNo } from './core.js';
import { QUICK, VALUE, winChance, flip, uci, follow, numbered, judge } from './mistakes.js';

const DECIDED = 88; // with this chance even after the second best move, no single move is special

// Best first. `says` follows the move: "Nf3 is brilliant".
export const KINDS = {
  brilliant: { name: 'Brilliant', sign: '!!', says: 'is brilliant' },
  great: { name: 'Great', sign: '!', says: 'is a great move' },
  best: { name: 'Best', sign: '★', says: 'is the best move' },
  excellent: { name: 'Excellent', sign: '✓', says: 'is excellent' },
  good: { name: 'Good', sign: '+', says: 'is good' },
  book: { name: 'Book', sign: '≡', says: 'is in your lines' },
  inaccuracy: { name: 'Inaccuracy', sign: '?!', says: 'is an inaccuracy' },
  mistake: { name: 'Mistake', sign: '?', says: 'is a mistake' },
  miss: { name: 'Miss', sign: '×', says: 'is a missed chance' },
  blunder: { name: 'Blunder', sign: '??', says: 'is a blunder' },
};
export const isError = kind => ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(kind);

// Can the opponent now take a piece and come out at least two points ahead?
export function sacrifices(m) {
  if (m.promotion) return false;
  return new Chess(m.after).moves({ verbose: true }).some(r => {
    if (!(VALUE[r.captured] >= 3)) return false;
    const back = new Chess(r.after).moves({ verbose: true }).some(x => x.to === r.to);
    return (VALUE[m.captured] ?? 0) - VALUE[r.captured] + (back ? VALUE[r.piece] : 0) <= -2;
  });
}

function kindOf({ m, loss, did, top, other, book, slipped }) {
  if (book && loss < 10) return 'book';
  if (loss >= 10 && slipped && did >= 45) return 'miss'; // they had just gone wrong, and I let them off
  if (loss >= 20) return 'blunder';
  if (loss >= 10) return 'mistake';
  if (loss >= 5) return 'inaccuracy';
  if (loss >= 2) return 'good';
  const open = other !== null && other < DECIDED && !m.san.endsWith('#');
  if (open && did >= 50 && sacrifices(m)) return 'brilliant';
  if (top && open && !m.captured && did - other >= 10 && did > 100 - DECIDED) return 'great';
  return top ? 'best' : 'excellent';
}

/* Lichess's published accuracy formula. `chance` is one player's winning chance before each move and at the end.
   Moves in sharp phases count for more, and one bad move pulls the score down more than one good move lifts it. */
export function accuracy(chance, losses) {
  const size = Math.min(8, Math.max(2, Math.floor(losses.length / 10)));
  const rows = losses.map(({ ply, loss }) => {
    const from = Math.max(0, Math.min(ply + 2, chance.length) - size), part = chance.slice(from, from + size);
    const mean = part.reduce((a, b) => a + b, 0) / part.length;
    const spread = Math.sqrt(part.reduce((a, b) => a + (b - mean) ** 2, 0) / part.length);
    return { score: Math.min(100, Math.max(1, 103.1668 * Math.exp(-0.043544 * loss) - 2.1669)), weight: Math.min(12, Math.max(0.5, spread)) };
  });
  if (!rows.length) return null;
  const weighted = rows.reduce((n, r) => n + r.score * r.weight, 0) / rows.reduce((n, r) => n + r.weight, 0);
  const harmonic = rows.length / rows.reduce((n, r) => n + 1 / r.score, 0);
  return Math.round((weighted + harmonic) * 5) / 10;
}

/* `book` holds the positions of my lines. `known` are mistakes the deeper check already found in this game: they win,
   so a puzzle and a review never disagree. `chance` in the result is my winning chance after each number of moves. */
export async function reviewGame(game, engine, { book = new Map(), known = [], tick = () => {} } = {}) {
  const chess = new Chess();
  const moves = game.moves.split(' ').map(san => chess.move(san));
  engine.newGame();
  const lines = [];
  for (const [i, m] of moves.entries()) {
    lines.push(await engine.search(m.before, QUICK, 2));
    await tick(i + 1, moves.length);
  }
  lines.push(chess.isGameOver() ? [{ ...(chess.isCheckmate() ? { mate: -1 } : { cp: 0 }), pv: [] }] : await engine.search(chess.fen(), QUICK));

  const out = [], losses = { w: [], b: [] };
  let inBook = true, before = 0;
  for (const [i, m] of moves.entries()) {
    const [best, second] = lines[i], after = lines[i + 1][0];
    const mine = m.color === game.side, found = mine && known.find(k => k.ply === i);
    const could = winChance(best), did = winChance(flip(after)), top = uci(m) === best.pv[0];
    const loss = found ? found.from - found.to : top ? 0 : Math.max(0, could - did);
    inBook &&= Boolean(book.get(posKey(m.before))?.some(x => x.san === m.san));
    const kind = kindOf({ m, loss, did, top, other: second ? winChance(second) : null, book: inBook, slipped: before >= 10 });
    const better = follow(m.before, best.pv, m.color).moves;
    out.push({
      kind, best: found ? found.best : better[0].san,
      ok: found ? found.accept : lines[i].filter(l => could - winChance(l) < 2).map(l => l.pv[0]),
      ...(isError(kind) && !found && { line: numbered(better.slice(0, 5), i) }),
      ...(mine && isError(kind) && { why: found ? found.why : judge(m.before, m, lines[i], after, i)?.why ?? '' }),
    });
    losses[m.color].push({ ply: i, loss });
    before = loss;
  }
  const white = lines.map((l, i) => (i % 2 ? 100 - winChance(l[0]) : winChance(l[0])));
  const chance = game.side === 'w' ? white : white.map(c => 100 - c);
  const them = game.side === 'w' ? 'b' : 'w';
  return { chance: chance.map(Math.round), moves: out, you: accuracy(chance, losses[game.side]), them: accuracy(chance, losses[them]) };
}

// What to say about move `ply` of a reviewed game.
export function comment(review, game, ply) {
  const { kind, best, line, why } = review.moves[ply], mine = (ply % 2 ? 'b' : 'w') === game.side;
  const reply = review.moves[ply + 1]?.best;
  const text = isError(kind)
    ? [why, !why?.includes(best) && `${best} was better${line?.includes(' ') && !why ? `: ${line}` : ''}.`, !mine && reply && `Your best answer: ${reply}.`].filter(Boolean).join(' ')
    : { brilliant: 'It gives up material and it works.', great: 'Every other move was clearly worse.', excellent: `${best} was just as good or slightly better.`, good: `${best} was a little better.` }[kind] ?? '';
  return { head: `${moveNo(ply)}${game.moves.split(' ')[ply]} ${KINDS[kind].says}`, text };
}
