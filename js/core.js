// Pure training logic: no DOM, no network, no storage.
import { Chess } from '../vendor/chess.js';

/* ---------- days, spaced repetition, streak ---------- */

const pad = n => String(n).padStart(2, '0');
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  return dayOf(new Date(y, m - 1, d + n));
}

export const INTERVALS = [1, 3, 7, 14, 30, 60, 120];

// A card is { box, due }. Box 0 is learned but never drilled.
export const newCard = today => ({ box: 0, due: today });

export function review(card, clean, today) {
  if (!clean) return { box: 1, due: addDays(today, INTERVALS[0]) };
  // Extra practice before the due date must not push a line further away.
  if (card && card.box > 0 && card.due > today) return card;
  const box = Math.min((card?.box ?? 0) + 1, INTERVALS.length);
  return { box, due: addDays(today, INTERVALS[box - 1]) };
}

export const dueKeys = (cards, today) =>
  Object.keys(cards).filter(k => cards[k].due <= today).sort((a, b) => cards[a].due.localeCompare(cards[b].due));

export function bumpStreak(streak, today) {
  if (streak.last === today) return streak;
  return { last: today, count: streak.last === addDays(today, -1) ? streak.count + 1 : 1 };
}
export const liveStreak = (streak, today) => (streak.last >= addDays(today, -1) ? streak.count : 0);

/* ---------- saved progress ---------- */

export const emptyProgress = () => ({ version: 1, cards: {}, streak: { last: '', count: 0 }, custom: [], excluded: [] });

// Card keys are "lineId:side:start", where start is the half-move the drill begins at.
export const cardKey = (lineId, side, start = 0) => `${lineId}:${side}:${start}`;
export function parseKey(key) {
  const [lineId, side, start] = key.split(':');
  return { lineId, side, start: Number(start) };
}

const isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);

// Imported files are untrusted: rebuild a clean object or throw.
export function readProgress(data) {
  const bad = () => { throw new Error('This is not a Linewright backup file.'); };
  if (!data || data.version !== 1 || typeof data.cards !== 'object' || !data.cards || !Array.isArray(data.custom)) bad();
  const out = emptyProgress();
  for (const [key, c] of Object.entries(data.cards)) {
    if (!/^[\w-]+:[wb]:\d+$/.test(key) || !isDay(c?.due) || !Number.isInteger(c.box) || c.box < 0 || c.box > INTERVALS.length) bad();
    out.cards[key] = { box: c.box, due: c.due };
  }
  if (isDay(data.streak?.last) && Number.isInteger(data.streak.count)) out.streak = { last: data.streak.last, count: data.streak.count };
  for (const l of data.custom) {
    if (!/^[\w-]+$/.test(l?.id) || !/^[wb]$/.test(l.side) || !Array.isArray(l.moves) || !l.moves.length) bad();
    try {
      const sans = playMoves(l.moves.map(m => m.san));
      out.custom.push({ id: l.id, name: String(l.name), side: l.side, opening: 'My lines', moves: l.moves.map((m, i) => ({ san: sans[i], why: String(m.why ?? '') })) });
    } catch { bad(); }
  }
  if (Array.isArray(data.excluded)) out.excluded = data.excluded.filter(x => typeof x === 'string');
  return out;
}

/* ---------- PGN ---------- */

export function playMoves(sans) {
  const chess = new Chess();
  return sans.map(san => chess.move(san).san);
}

const HEADER = /^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\s*\]\s*$/;

// Split a PGN file into { headers, movetext } per game.
export function splitPgn(text) {
  const games = [];
  let game = null;
  for (const row of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const h = HEADER.exec(row);
    if (h) {
      if (!game || game.movetext.trim()) games.push(game = { headers: {}, movetext: '' });
      game.headers[h[1]] = h[2].replace(/\\(.)/g, '$1');
    } else if (row.trim()) {
      if (!game) games.push(game = { headers: {}, movetext: '' });
      game.movetext += row + '\n';
    }
  }
  return games.filter(g => g.movetext.trim());
}

const TOKEN = /\{([^}]*)\}|;([^\n]*)|([()])|\$\d+|\d+\.(?:\.\.)?|\.{2,}|1-0|0-1|1\/2-1\/2|\*|([^\s(){};]+)/g;
const cleanComment = s => s.replace(/\[%[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();

// Expand movetext, including variations, into one move list per branch.
export function movetextLines(movetext) {
  const lines = [];
  const stack = [];
  let cur = [];
  for (const [, brace, semi, paren, word] of movetext.matchAll(TOKEN)) {
    const comment = brace ?? semi;
    if (comment !== undefined) {
      if (cur.length) cur[cur.length - 1] = { ...cur.at(-1), why: [cur.at(-1).why, cleanComment(comment)].filter(Boolean).join(' ') };
    } else if (paren === '(') {
      stack.push(cur);
      cur = cur.slice(0, -1);
    } else if (paren === ')') {
      if (!stack.length) throw new Error('This PGN has a closing bracket without an opening one.');
      lines.push(cur);
      cur = stack.pop();
    } else if (word && !/^[!?]+$/.test(word)) {
      cur.push({ san: word.replace(/[!?]+$/, '').replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O'), why: '' });
    }
  }
  if (stack.length) throw new Error('This PGN has an unclosed variation bracket.');
  return [cur, ...lines].filter(l => l.length);
}

// Turn pasted PGN into trainable lines, or throw a message fit for the user.
export function linesFromPgn(text, name, side, newId) {
  const out = [];
  for (const { headers, movetext } of splitPgn(text)) {
    if (headers.FEN) throw new Error('Lines must begin from the normal starting position, and this PGN has a custom one.');
    for (const moves of movetextLines(movetext)) {
      const chess = new Chess();
      const checked = moves.map(({ san, why }, i) => {
        try {
          return { san: chess.move(san).san, why };
        } catch {
          throw new Error(`Move ${moveNo(i)} "${san}" is not legal in this position.`);
        }
      });
      out.push({ id: newId(), side, opening: 'My lines', moves: checked });
    }
  }
  if (!out.length) throw new Error('No moves found. Paste something like: 1. e4 e5 2. Nf3 Nc6');
  return out.map((l, i) => ({ ...l, name: out.length > 1 ? `${name} ${i + 1}` : name }));
}

export const moveNo = ply => `${(ply >> 1) + 1}${ply % 2 ? '...' : '.'}`;

/* ---------- drill ---------- */

// Walks one line. Missed moves are asked again at the end until each is right first time.
export class Drill {
  constructor(line, side, start = 0) {
    Object.assign(this, { line, side, ply: start, missed: new Set(), queue: null, revealed: false });
  }
  get done() { return this.queue ? this.ply === null : false; }
  get move() { return this.line.moves[this.ply]; }
  get mine() { return !this.done && (this.ply % 2 ? 'b' : 'w') === this.side; }
  get repeating() { return this.queue !== null && !this.done; }
  reveal() {
    this.revealed = true;
    this.missed.add(this.ply);
  }
  // Returns true when the move was right and the drill moved on.
  attempt(san) {
    if (san !== this.move.san) { this.reveal(); return false; }
    this.advance();
    return true;
  }
  advance() {
    if (this.queue) {
      if (this.revealed) this.queue.push(this.ply);
      this.ply = this.queue.shift() ?? null;
    } else if (++this.ply >= this.line.moves.length) {
      this.queue = [...this.missed];
      this.ply = this.queue.shift() ?? null;
    }
    this.revealed = false;
  }
}

/* ---------- repertoire and games ---------- */

const START = new Chess().fen();
export const posKey = fen => fen.split(' ').slice(0, 4).join(' ');

// Map of position -> moves the lines play there. Final positions map to an empty list.
export function buildBook(lines) {
  const book = new Map();
  for (const line of lines) {
    const chess = new Chess();
    for (let ply = 0; ply <= line.moves.length; ply++) {
      const key = posKey(chess.fen());
      if (!book.has(key)) book.set(key, []);
      if (ply === line.moves.length) break;
      const { san } = line.moves[ply];
      if (!book.get(key).some(m => m.san === san)) book.get(key).push({ san, lineId: line.id, ply });
      chess.move(san);
    }
  }
  return book;
}

// Many games share their first moves, so remember positions by move prefix.
const seen = new Map();
function step(prefix, fen, san) {
  const id = prefix + ' ' + san;
  let next = seen.get(id);
  if (!next) {
    const chess = new Chess(fen);
    const move = chess.move(san);
    if (seen.size > 50000) seen.clear();
    seen.set(id, next = { id, fen: chess.fen(), san: move.san });
  }
  return next;
}

/* Where did this game first leave the repertoire?
   { by: 'you', ply, played, expected, lineId, linePly } - you had a move ready and played another
   { by: 'opponent', ply, played }                       - they left first and you never missed one
   { by: 'nobody' }                                      - the game followed a line to its end */
export function findDeviation(game, book) {
  let at = { id: '', fen: START };
  let opponent = null;
  for (const [ply, raw] of game.moves.split(' ').filter(Boolean).entries()) {
    const known = book.get(posKey(at.fen));
    if (known && !known.length) return { by: 'nobody' };
    const next = step(at.id, at.fen, raw);
    if (known && !known.some(m => m.san === next.san)) {
      if ((ply % 2 ? 'b' : 'w') === game.side) {
        return { by: 'you', ply, played: next.san, expected: known.map(m => m.san), lineId: known[0].lineId, linePly: known[0].ply };
      }
      opponent ??= { by: 'opponent', ply, played: next.san };
    }
    at = next;
  }
  return opponent ?? { by: 'nobody' };
}

const KEEP_PLIES = 40; // longer than any starter line; keeps the cache small

export function openingName(headers) {
  const slug = headers.ECOUrl?.split('/openings/')[1];
  const full = slug ? decodeURIComponent(slug).replace(/-\d.*$/, '').replace(/-/g, ' ') : (headers.Opening ?? '');
  if (/London System/.test(full)) return 'London System';
  const family = /^.*?\b(?:Defen[cs]e|Opening|Game|Gambit|Attack|System)\b/.exec(full.split(':')[0])?.[0] ?? full.split(':')[0];
  return family.trim().replace(/\b(Queen|King|Bishop|Bird|Petrov|Alekhine|Owen)s\b/g, "$1's").replace('Caro Kann', 'Caro-Kann') || headers.ECO || 'Unknown opening';
}

// One PGN game -> the small record we cache, or null if it is not this user's standard game.
export function gameRecord({ headers, movetext }, user) {
  const me = user.toLowerCase();
  const side = headers.White?.toLowerCase() === me ? 'w' : headers.Black?.toLowerCase() === me ? 'b' : null;
  const result = { '1-0': 'w', '0-1': 'b', '1/2-1/2': 'draw' }[headers.Result];
  if (!side || !result || headers.FEN || (headers.Variant && headers.Variant !== 'Standard')) return null;
  const moves = movetextLines(movetext)[0]?.slice(0, KEEP_PLIES).map(m => m.san) ?? [];
  if (!moves.length) return null;
  return {
    side, moves: moves.join(' '),
    result: result === 'draw' ? 'draw' : result === side ? 'win' : 'loss',
    opening: openingName(headers),
    opponent: side === 'w' ? headers.Black ?? '?' : headers.White,
    date: (headers.UTCDate ?? headers.Date ?? '').replaceAll('.', '-'),
    url: /^https:\/\/(www\.)?(chess\.com|lichess\.org)\//.test(headers.Link ?? headers.Site ?? '') ? headers.Link ?? headers.Site : '',
  };
}

export function gamesFromPgn(text, user) {
  const all = splitPgn(text);
  const games = [];
  for (const g of all) {
    try {
      const rec = gameRecord(g, user);
      if (rec) { playMoves(rec.moves.split(' ')); games.push(rec); }
    } catch { /* unreadable game: counted as skipped */ }
  }
  return { games, skipped: all.length - games.length };
}

export function winRates(games) {
  const rows = new Map();
  for (const g of games) {
    const key = g.side + g.opening;
    if (!rows.has(key)) rows.set(key, { side: g.side, opening: g.opening, win: 0, draw: 0, loss: 0, games: 0 });
    const row = rows.get(key);
    row[g.result]++;
    row.games++;
  }
  return [...rows.values()].map(r => ({ ...r, rate: Math.round(100 * r.win / r.games) })).sort((a, b) => b.games - a.games || a.opening.localeCompare(b.opening));
}

// Check every game against the lines for the colour that was played, and group repeated slips.
export function analyse(games, lines) {
  const books = { w: buildBook(lines.filter(l => l.side === 'w')), b: buildBook(lines.filter(l => l.side === 'b')) };
  const slips = new Map();
  const checked = [];
  for (const game of games) {
    if (!books[game.side].size) continue;
    const dev = findDeviation(game, books[game.side]);
    checked.push({ game, dev });
    if (dev.by !== 'you') continue;
    const key = cardKey(dev.lineId, game.side, dev.linePly);
    if (!slips.has(key)) slips.set(key, { key, ...dev, side: game.side, played: new Set(), count: 0 });
    const slip = slips.get(key);
    slip.played.add(dev.played);
    slip.count++;
  }
  return { checked, slips: [...slips.values()].sort((a, b) => b.count - a.count) };
}
