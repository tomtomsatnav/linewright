// What to train next: the 25 minute session, new lines, warm-up difficulty and when to stop.
import { addDays, cardKey, clampRating, dayOf } from './core.js';

const MIN = 60000;
export const BUDGET = { lines: 5 * MIN, blunders: 10 * MIN, warmup: 10 * MIN };
export const TOTAL = 25 * MIN;
const LONGEST = 3 * MIN; // one item never counts for more, so a phone left on the table does not end the session

export const spentAll = s => s.spent.lines + s.spent.blunders + s.spent.warmup;
export const sessionFor = (session, today) => (session?.day === today ? session : { day: today, spent: { lines: 0, blunders: 0, warmup: 0 } });
export const spend = (session, kind, ms) => ({ ...session, spent: { ...session.spent, [kind]: session.spent[kind] + Math.min(Math.max(ms, 0), LONGEST) } });

// Lines, then blunders, then warm-up. Time left over from an empty queue goes to warm-up.
export function nextStep(session, waiting) {
  if (spentAll(session) >= TOTAL) return 'done';
  if (waiting.lines && session.spent.lines < BUDGET.lines) return 'lines';
  if (waiting.blunders && session.spent.blunders < BUDGET.blunders) return 'blunders';
  return 'warmup';
}

/* ---------- new opening lines ---------- */

export const SLAV_RATING = 1000, NEW_PER_WEEK = 4;
export const slavOpen = p => p.settings.slav || p.history.some(([, rating]) => rating >= SLAV_RATING);
export const newLeft = (p, today) => Math.max(0, NEW_PER_WEEK - Object.values(p.cards).filter(c => c.added > addDays(today, -7)).length);

// `openings` is in the order to learn them. Only London and Caro-Kann count until the Slav opens.
export function nextNewLine(p, openings, today) {
  if (!newLeft(p, today)) return null;
  return openings.filter(o => o.id !== 'slav' || slavOpen(p)).flatMap(o => o.lines).find(l => !p.cards[cardKey(l.id, l.side)]) ?? null;
}

/* ---------- warm-up puzzles ---------- */

// Up a little when right, down more when wrong. The steps balance at 82.5% correct.
export const warmStep = (rating, right) => clampRating(Math.round(rating + (right ? 10 : -47)));

export function pickWarmup(puzzles, warm, random = Math.random) {
  const seen = new Set(warm.seen);
  const fresh = puzzles.filter(p => !seen.has(p[0]));
  const near = (fresh.length ? fresh : puzzles).map(p => [Math.abs(p[3] - warm.rating), p]).sort((a, b) => a[0] - b[0]).slice(0, 20);
  return near[Math.floor(random() * near.length)][1];
}

/* ---------- my mistakes ---------- */

// Reviews that are due come first, then mistakes not tried yet, newest game first.
export function dueMistakes(done, cards, today) {
  const all = Object.values(done.games).sort((a, b) => b.end - a.end).flatMap(g => g.mistakes.map(m => ({ ...m, game: g })));
  const due = all.filter(m => cards[m.id] && cards[m.id].due <= today).sort((a, b) => cards[a.id].due.localeCompare(cards[b.id].due));
  return [...due, ...all.filter(m => !cards[m.id])];
}

/* ---------- when to stop ---------- */

export function shouldStop(games, today) {
  const [a, b] = games.filter(g => g.class === 'rapid').sort((x, y) => y.end - x.end);
  return [a, b].every(g => g?.result === 'loss' && dayOf(new Date(g.end * 1000)) === today);
}

export function weakest(cards, lines, count = 3) {
  const score = c => ((c.missed ?? 0) + (c.box === 1 ? 0.5 : 0)) / ((c.seen ?? 0) + 1);
  return lines.map(line => ({ line, key: cardKey(line.id, line.side) })).map(x => ({ ...x, card: cards[x.key] }))
    .filter(x => x.card && score(x.card) > 0).sort((a, b) => score(b.card) - score(a.card) || a.card.box - b.card.box).slice(0, count);
}
