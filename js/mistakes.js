// Finds my mistakes in a game with an engine. No DOM: runs in the browser and in Node tests.
import { Chess } from '../vendor/chess.js';

export const QUICK = 60000, DEEP = 300000; // nodes, not time, so results do not depend on the device
const DROP = 10; // points of winning chance a move must lose to count
const LOST = 12, WON = 88; // outside this range the game was already decided
export const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const PIECE = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

// Talks UCI to an engine. `send` posts a command; feed every output line to `receive`.
export class Engine {
  constructor(send) { this.send = send; this.lines = {}; this.wait = null; }
  receive(text) {
    for (const line of String(text).split('\n')) {
      const m = /multipv (\d+) .*?score (cp|mate) (-?\d+).*? pv (.+)/.exec(line);
      if (m) this.lines[m[1]] = { [m[2]]: Number(m[3]), pv: m[4].trim().split(' ') };
      if (line.startsWith('bestmove') && this.wait) {
        const done = this.wait;
        this.wait = null;
        done(Object.values(this.lines));
      }
    }
  }
  search(fen, nodes, multipv = 1) {
    this.lines = {};
    return new Promise((resolve, reject) => {
      this.wait = resolve;
      this.fail = reject;
      this.send(`setoption name MultiPV value ${multipv}`);
      this.send(`position fen ${fen}`);
      this.send(`go nodes ${nodes}`);
    });
  }
  newGame() { this.send('ucinewgame'); }
}

// Chance of winning in percent for the side to move, using Lichess's published formula.
export const winChance = s => (s.mate !== undefined ? (s.mate > 0 ? 100 : 0) : 100 / (1 + Math.exp(-0.00368208 * s.cp)));
export const flip = s => (s.mate !== undefined ? { mate: -s.mate } : { cp: -s.cp });
export const uci = m => m.from + m.to + (m.promotion ?? '');
const play = (chess, u) => chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

export function balance(fen, me) {
  let n = 0;
  for (const c of fen.split(' ')[0]) if (/[a-z]/i.test(c)) n += VALUE[c.toLowerCase()] * ((c < 'a') === (me === 'w') ? 1 : -1);
  return n;
}

// Follow a line and note my material at each point where the captures and checks have stopped.
export function follow(fen, pv, me) {
  const chess = new Chess(fen);
  const moves = [];
  for (const u of pv.slice(0, 12)) {
    try { moves.push(play(chess, u)); } catch { break; }
  }
  const quiet = [];
  moves.forEach((m, i) => {
    const next = moves[i + 1];
    if (!next || !(next.captured || next.promotion || /[+#]/.test(next.san) || /[+#]/.test(m.san))) quiet.push({ at: i, material: balance(m.after, me) });
  });
  return { moves, quiet };
}
export const numbered = (moves, ply) => moves.map((m, i) => {
  const n = ply + i;
  return n % 2 ? (i ? m.san : `${(n >> 1) + 1}...${m.san}`) : `${(n >> 1) + 1}.${m.san}`;
}).join(' ');

/* Judge one move. `before` is the engine's list for `fen`, best first. `after` is its best line once `played` is on the board.
   Both are from the point of view of the side to move there. Returns null when it is not one of the four mistakes. */
export function judge(fen, played, before, after, ply = 0) {
  const me = fen.split(' ')[1];
  const best = before[0];
  if (!best || !after || uci(played) === best.pv[0]) return null;
  const could = winChance(best), did = winChance(flip(after));
  if (could - did < DROP || could <= LOST || did >= WON) return null;

  const start = balance(fen, me);
  const line = follow(fen, best.pv, me);
  const reply = follow(played.after, after.pv, me);
  const first = line.moves[0], answer = reply.moves[0];
  let type, why;

  // Hung: they take a piece at once, or win one with their second move after a check or a fork.
  const direct = VALUE[answer?.captured] >= 3;
  const end = direct ? reply.quiet[0] : reply.quiet.find(q => q.at <= 4 && start - q.material >= 2);
  const taken = direct ? answer : end && [reply.moves[2]].find(m => VALUE[m?.captured] >= 3);
  const lost = taken && end ? start - end.material : 0;
  const free = VALUE[first.captured] >= 3 && line.quiet.length ? line.quiet[0].material - start : 0;
  const gain = Math.max(0, ...line.quiet.filter(q => q.at <= 6).map(q => q.material - start));

  if (best.mate > 0 && best.mate <= 5) {
    type = 'mate';
    why = best.mate === 1 ? `${first.san} was checkmate.` : `${first.san} forced checkmate in ${best.mate}: ${numbered(line.moves, ply)}.`;
  } else if (lost >= 2) {
    type = 'hung';
    why = `${taken === answer ? `${answer.san} takes` : `${numbered(reply.moves.slice(0, 3), ply + 1)} wins`} your ${PIECE[taken.captured]}, and you come out ${lost} points of material down.`;
  } else if (free >= 2) {
    type = 'free';
    why = `The ${PIECE[first.captured]} on ${first.to} was there to take with ${first.san}.`;
  } else if (gain >= 2 && could >= 50) { // below 50 the best move was only the least bad defence
    type = 'tactic';
    why = `${numbered(line.moves.slice(0, 7), ply)} wins ${gain} points of material.`;
  } else return null;

  return {
    ply, fen, type, why, played: played.san, best: first.san,
    accept: before.filter(l => (type === 'mate' ? l.mate > 0 : winChance(l) >= could - 5)).map(l => l.pv[0]).filter(u => u !== uci(played)),
    answer: answer?.san ?? '', from: Math.round(could), to: Math.round(did),
  };
}

export const gameId = g => (/(\w+)$/.exec(g.url)?.[1] ?? `${g.date}-${g.opponent}-${g.moves.length}`.replace(/[^\w-]/g, '_'));

// Check every move I made. `tick(done, total)` runs after each position and may return a promise to pause.
export async function analyseGame(game, engine, tick = () => {}) {
  const chess = new Chess();
  const moves = game.moves.split(' ').map(san => chess.move(san));
  const over = chess.isGameOver();
  engine.newGame();
  const evals = [];
  for (const [i, m] of moves.entries()) {
    evals.push((await engine.search(m.before, QUICK))[0]);
    await tick(i + 1, moves.length);
  }
  if (!over) evals.push((await engine.search(chess.fen(), QUICK))[0]);

  const mistakes = [];
  for (const [i, m] of moves.entries()) {
    if (m.color !== game.side || !evals[i] || !evals[i + 1]) continue;
    // A generous first pass picks candidates, then a deeper look decides.
    if (winChance(evals[i]) - winChance(flip(evals[i + 1])) < DROP - 4) continue;
    const found = judge(m.before, m, await engine.search(m.before, DEEP, 8), (await engine.search(m.after, DEEP))[0], i);
    if (found) mistakes.push({ id: `${gameId(game)}-${i}`, ...found });
    await tick(moves.length, moves.length);
  }
  return { end: game.end, url: game.url, opponent: game.opponent, side: game.side, mistakes };
}

// The newest 20 rapid games first, then every rapid game that arrives later.
export function toAnalyse(games, done) {
  const rapid = games.filter(g => g.class === 'rapid').sort((a, b) => b.end - a.end);
  const since = done.since ?? rapid[Math.min(19, rapid.length - 1)]?.end ?? 0;
  return { since, queue: rapid.filter(g => g.end >= since && !done.games[gameId(g)]) };
}

/* ---------- what the results say ---------- */

export const TYPES = { hung: 'Hung a piece', free: 'Missed a free piece', tactic: 'Missed a tactic', mate: 'Missed a mate' };

const newest = done => Object.values(done.games).sort((a, b) => b.end - a.end);
export function hungAverage(done, skip = 0) {
  const ten = newest(done).slice(skip, skip + 10);
  return ten.length ? { games: ten.length, value: ten.reduce((n, g) => n + g.mistakes.filter(m => m.type === 'hung').length, 0) / ten.length } : null;
}

export function weekSummary(done, now = Date.now()) {
  const recent = newest(done).filter(g => g.end * 1000 > now - 7 * 864e5);
  const count = {};
  for (const g of recent) for (const m of g.mistakes) count[m.type] = (count[m.type] ?? 0) + 1;
  const [top] = Object.entries(count).sort((a, b) => b[1] - a[1]);
  if (!recent.length) return 'No rapid games checked this week.';
  if (!top) return `No clear mistakes in ${recent.length} rapid ${recent.length === 1 ? 'game' : 'games'} this week.`;
  const what = { hung: 'leaving a piece where it could be taken', free: 'not taking a piece that was free', tactic: 'missing a tactic that wins material', mate: 'missing a forced checkmate' }[top[0]];
  return `Your most common mistake this week was ${what}: ${top[1]} ${top[1] === 1 ? 'time' : 'times'} in ${recent.length} ${recent.length === 1 ? 'game' : 'games'}.`;
}

// Imported backups are untrusted: keep only results that have the right shape.
export function readAnalysis(data) {
  const out = { games: {} };
  if (Number.isFinite(data?.since)) out.since = data.since;
  for (const [id, g] of Object.entries(data?.games ?? {})) {
    if (!/^[\w-]+$/.test(id) || !Number.isFinite(g?.end) || !Array.isArray(g.mistakes)) continue;
    const mistakes = g.mistakes.filter(m => {
      try { new Chess(m.fen).move(m.played); } catch { return false; }
      return /^[\w-]+$/.test(m.id) && Object.hasOwn(TYPES, m.type) && Number.isInteger(m.ply) && Array.isArray(m.accept) && m.accept.length && m.accept.every(u => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u));
    });
    out.games[id] = { end: g.end, url: /^https:\/\//.test(g.url) ? g.url : '', opponent: String(g.opponent), side: g.side === 'b' ? 'b' : 'w', mistakes };
  }
  return out;
}
