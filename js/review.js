// Reviews one whole game: a verdict on every move of both players, and an accuracy score. No DOM.
import { Chess } from '../vendor/chess.js';
import { posKey, moveNo } from './core.js';
import { QUICK, VALUE, PIECE, winChance, flip, uci, balance, follow, numbered } from './mistakes.js';

export const VERSION = 2; // older reviews are made again when opened
const DECIDED = 88; // with this chance even after the second best move, no single move is special

// Best first. `says` follows the move: "Nf3 is brilliant".
export const KINDS = {
  brilliant: { name: 'Brilliant', sign: '!!', says: 'is brilliant', rule: 'The best move by a clear margin, and it leaves a piece to be taken.' },
  great: { name: 'Great', sign: '!', says: 'is a great move', rule: 'The only good move: the next best is at least 10 points worse.' },
  best: { name: 'Best', sign: '★', says: 'is the best move', rule: "The engine's first choice." },
  excellent: { name: 'Excellent', sign: '✓', says: 'is excellent', rule: 'Less than 2 points worse than the best move.' },
  good: { name: 'Good', sign: '+', says: 'is good', rule: '2 to 5 points worse than the best move.' },
  book: { name: 'Book', sign: '≡', says: 'is in your lines', rule: 'A move from your saved lines.' },
  inaccuracy: { name: 'Inaccuracy', sign: '?!', says: 'is an inaccuracy', rule: 'Costs 5 to 10 points of winning chance.' },
  mistake: { name: 'Mistake', sign: '?', says: 'is a mistake', rule: 'Costs 10 to 20 points.' },
  miss: { name: 'Miss', sign: '×', says: 'is a missed chance', rule: 'Costs 10 points or more right after the other player went wrong, without falling clearly behind.' },
  blunder: { name: 'Blunder', sign: '??', says: 'is a blunder', rule: 'Costs 20 points or more.' },
};
export const isError = kind => ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(kind);

// The capture that takes a piece I left behind and puts the opponent at least two points ahead, if there is one.
export function sacrifices(m) {
  if (m.promotion) return undefined;
  const was = new Chess(m.before);
  return new Chess(m.after).moves({ verbose: true }).find(r => {
    if (!(VALUE[r.captured] >= 3) || (r.to !== m.to && loose(was, r.to))) return false; // already hanging is not a sacrifice
    const back = new Chess(r.after).moves({ verbose: true }).some(x => x.to === r.to);
    return (VALUE[m.captured] ?? 0) - VALUE[r.captured] + (back ? VALUE[r.piece] : 0) <= -2;
  });
}

export function kindOf({ m, loss, did, top, other, book, slipped }) {
  if (book && loss < 10) return 'book';
  if (loss >= 10 && slipped && did >= 45) return 'miss'; // they had just gone wrong, and I let them off
  if (loss >= 20) return 'blunder';
  if (loss >= 10) return 'mistake';
  if (loss >= 5) return 'inaccuracy';
  if (loss >= 2) return 'good';
  const open = other !== null && other < DECIDED && !m.san.endsWith('#');
  if (top && open && did >= 50 && did - other >= 5 && sacrifices(m)) return 'brilliant';
  if (top && open && !m.captured && did - other >= 10 && did > 100 - DECIDED) return 'great';
  return top ? 'best' : 'excellent';
}

/* ---------- why ---------- */

const other = c => (c === 'w' ? 'b' : 'w');
const the = (type, sq) => `the ${PIECE[type]} on ${sq}`;
const both = list => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0]);

// Could the piece on `sq` be taken at a profit? Counts attackers and defenders, not longer exchanges or pins.
function loose(chess, sq) {
  const { type, color } = chess.get(sq);
  const by = chess.attackers(sq, other(color)).map(s => chess.get(s).type), safe = chess.attackers(sq, color).length;
  return by.length > 0 && (!safe || by.some(t => t !== 'k' && VALUE[t] < VALUE[type]));
}

// What a move does, as the end of a sentence starting with "it". Only things that can be read off the board.
export function deed(m, last) {
  const was = new Chess(m.before), now = new Chess(m.after), them = other(m.color);
  if (now.isCheckmate()) return 'is checkmate';
  const pieces = (chess, color) => chess.board().flat().filter(p => p?.color === color);
  const out = [];
  if (m.promotion) out.push(`makes a new ${PIECE[m.promotion]}`);
  if (m.captured) {
    const guarded = now.attackers(m.to, them).length, gain = VALUE[m.captured] - VALUE[m.piece];
    out.push(last?.captured && last.to === m.to ? `takes back on ${m.to}`
      : !guarded ? `takes an undefended ${PIECE[m.captured]}`
        : gain > 0 ? `takes a ${PIECE[m.captured]} with a ${PIECE[m.piece]}, which is worth less`
          : Math.abs(gain) === 0 && m.piece !== 'p' ? `trades a ${PIECE[m.piece]} for a ${PIECE[m.captured]}` : `takes the ${PIECE[m.captured]} on ${m.to}`);
  }
  if (/^O-O/.test(m.san)) out.push('castles, which makes the king safer and brings a rook into play');
  const targets = pieces(now, them).filter(p => p.type !== 'p' && now.attackers(p.square, m.color).includes(m.to)
    && (p.type === 'k' || VALUE[p.type] > VALUE[m.piece] || !now.attackers(p.square, them).length));
  if (targets.length > 1) out.push(`attacks ${both(targets.map(p => (p.type === 'k' ? 'the king' : the(p.type, p.square))))} at the same time`);
  else if (now.inCheck()) out.push('gives check');
  else if (targets.length) out.push(`attacks ${the(targets[0].type, targets[0].square)}`);
  if (was.inCheck()) out.push('gets out of check');
  else if (m.piece !== 'k' && m.piece !== 'p' && !m.captured && loose(was, m.from) && !loose(now, m.to)) out.push(`moves the ${PIECE[m.piece]} out of danger`);
  const saved = pieces(was, m.color).find(p => p.type !== 'k' && p.square !== m.from && loose(was, p.square) && !loose(now, p.square));
  if (saved && !m.captured && !was.inCheck()) out.push(`protects ${the(saved.type, saved.square)}`);
  if (!out.length && 'nb'.includes(m.piece) && m.from[1] === (m.color === 'w' ? '1' : '8')) out.push(`brings a ${PIECE[m.piece]} into play`);
  if (!out.length && m.piece === 'p' && /^[de][45]$/.test(m.to)) out.push('takes space in the centre');
  return both(out.slice(0, 2)) ?? '';
}

// Material lost by `me` at the first calm point of a line where at least `least` is gone, or where the line is cut off.
function cost(fen, pv, me, start, least) {
  const { moves, quiet } = follow(fen, pv, me);
  const end = quiet.find(q => q.at <= 6 && start - q.material >= least) ?? quiet.filter(q => q.at <= 6).at(-1);
  return { moves, at: end?.at ?? 0, lost: end ? start - end.material : 0 };
}

const points = n => `${n} ${n === 1 ? 'point' : 'points'} of material`;

/* Two or three sentences on why a move got its verdict. `you` is 'you' for my moves and 'they' for the opponent's.
   `could` and `did` are the mover's winning chance with the best move and after the move played. */
function explain({ m, i, last, kind, best, second, after, could, did, mine, found, better, note, reply }) {
  const you = mine ? 'you' : 'they', them = mine ? 'them' : 'you';
  const does = deed(m, last), says = does && `It ${does}.`;
  if (kind === 'book') return note || says || 'A move from your lines.';
  if (!isError(kind)) {
    if (m.san.endsWith('#')) return 'It is checkmate.';
    const next = second && follow(m.before, second.pv.slice(0, 1), m.color).moves[0]?.san;
    const chance = second && Math.round(winChance(second)), left = mine ? `your winning chance at ${chance}%` : `them at ${chance}%`;
    if (kind === 'brilliant') {
      const take = sacrifices(m);
      return `It lets ${them} take ${the(take.captured, take.to)}, and it is still the best move. ${after.pv[0] === uci(take) ? 'Even after' : 'If'} ${take.san}${after.pv[0] === uci(take) ? '' : ' is played'}, ${you} still have the better chances. The next best move, ${next}, leaves ${left}.`;
    }
    if (kind === 'great') return [says, `It is the only good move here: the next best, ${next}, leaves ${left} instead of ${Math.round(did)}%.`].filter(Boolean).join(' ');
    if (kind === 'best') return [says, !second ? 'It was the only legal move.' : could - winChance(second) < 2 ? `The engine's first choice, though ${next} was about as good.` : `The engine's first choice. Next best was ${next}.`].filter(Boolean).join(' ');
    const gap = Math.max(1, Math.round(could - did)), plan = deed(better[0], last), idea = plan !== does && plan;
    return [says, kind === 'excellent' ? `Practically as strong as the engine's choice, ${better[0].san}.` : `${better[0].san} was slightly stronger, by ${gap} points of winning chance${idea ? `: it ${idea}` : ''}.`].filter(Boolean).join(' ');
  }

  const start = balance(m.before, m.color), out = [];
  const bad = cost(m.after, after.pv, m.color, start, 1), good = cost(m.before, best.pv, m.color, start, 99);
  const idea = deed(better[0], last);
  let told = false; // the text already says what the better move does
  if (found) { out.push(found.why); told = found.why.includes(found.best); }
  else if (after.mate > 0 && !(best.mate < 0)) out.push(`It allows checkmate${after.mate > 1 ? ` in ${after.mate}` : ''}: ${numbered(bad.moves.slice(0, after.mate * 2 - 1), i + 1)}.`);
  else if (best.mate > 0) { told = true; out.push(best.mate === 1 ? `${better[0].san} was checkmate.` : `${better[0].san} forced checkmate in ${best.mate}: ${numbered(better.slice(0, 5), i)}.`); }
  else if (VALUE[bad.moves[0]?.captured] >= 3 && bad.lost - good.lost >= 2) out.push(`It leaves ${the(bad.moves[0].captured, bad.moves[0].to)} to be taken by ${bad.moves[0].san}.`);
  else if (bad.lost >= 1 && bad.lost - good.lost >= 1) out.push(`It loses material: after ${numbered(bad.moves.slice(0, bad.at + 1), i + 1)} ${you} are ${points(bad.lost)} worse off.`);
  else if (good.lost <= -1 && good.lost < bad.lost) { told = true; out.push(`It misses a chance to win material: ${numbered(good.moves.slice(0, good.at + 1), i)} wins ${points(-good.lost)}.`); }
  else if (bad.moves.length) {
    const threat = deed(bad.moves[0], m);
    out.push(`The problem is ${numbered(bad.moves.slice(0, 3), i + 1)}${threat ? `: ${bad.moves[0].san} ${threat}` : `, which helps ${them}`}.`);
  }
  if (!told) out.push(`${found ? found.best : better[0].san} was better${idea && !(found && found.best !== better[0].san) ? `: it ${idea}` : ''}.`);
  if (kind === 'miss') out.push(`${mine ? 'They' : 'You'} had just gone wrong, and this let ${them} off.`);
  const from = Math.round(mine ? could : 100 - could), to = Math.round(mine ? did : 100 - did);
  out.push(`Your winning chance ${mine ? 'fell' : 'rose'} from ${from}% to ${to}%.`);
  if (!mine && reply) out.push(`Your best answer: ${reply}.`);
  return out.join(' ');
}

/* ---------- scores ---------- */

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

/* The rating one game looks like. It starts from the real rating and moves 20 points for each point of accuracy above
   or below what players of that rating average. Fitted with this engine and formula on 256 rated Lichess games (rating
   800 to 2400) and 17 Chess.com rapid games around 530. A single game is weak evidence, hence 20 and not more.
   shortcut: between 530 and 2100 the Chess.com average is a straight line, refit if ratings pass about 1200. */
export function playedLike(accuracy, moves, rating) {
  if (!rating || moves < 10) return null;
  const usual = 58.6 + 0.0128 * rating;
  return Math.min(3000, Math.max(100, Math.round((rating + 20 * (accuracy - usual)) / 50) * 50));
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
  let inBook = true, before = 0, saved;
  for (const [i, m] of moves.entries()) {
    const [best, second] = lines[i], after = lines[i + 1][0];
    const mine = m.color === game.side, found = mine ? known.find(k => k.ply === i) : undefined;
    const could = found?.from ?? winChance(best), did = found?.to ?? winChance(flip(after)), top = uci(m) === best.pv[0];
    const loss = found ? could - did : top ? 0 : Math.max(0, could - did);
    inBook &&= Boolean(saved = book.get(posKey(m.before))?.find(x => x.san === m.san));
    const kind = kindOf({ m, loss, did, top, other: second ? winChance(second) : null, book: inBook, slipped: before >= 10 });
    const better = follow(m.before, best.pv, m.color).moves;
    out.push({
      kind, best: found ? found.best : better[0].san,
      ok: found ? found.accept : lines[i].filter(l => could - winChance(l) < 2).map(l => l.pv[0]),
      ...(isError(kind) && !found && { line: numbered(better.slice(0, 5), i) }),
      why: explain({ m, i, last: moves[i - 1], kind, best, second, after, could, did, mine, found, better, note: saved?.why, reply: follow(m.after, after.pv.slice(0, 1), m.color).moves[0]?.san }),
    });
    losses[m.color].push({ ply: i, loss });
    before = loss;
  }
  const white = lines.map((l, i) => (i % 2 ? 100 - winChance(l[0]) : winChance(l[0])));
  const chance = game.side === 'w' ? white : white.map(c => 100 - c);
  const them = game.side === 'w' ? 'b' : 'w';
  return { v: VERSION, chance: chance.map(Math.round), moves: out, you: accuracy(chance, losses[game.side]), them: accuracy(chance, losses[them]) };
}

export const title = (review, game, ply) => `${moveNo(ply)}${game.moves.split(' ')[ply]} ${KINDS[review.moves[ply].kind].says}`;
