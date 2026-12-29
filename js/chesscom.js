// Chess.com public API import: one request at a time, cached by month.
import { splitPgn, gameRecord, playMoves } from './core.js';

const API = 'https://api.chess.com/pub/player/';
const FRESH_MS = 10 * 60 * 1000;
const FORMAT = 3;

export class ImportError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}

const PGN_HINT = 'You can still download your games from Chess.com as PGN and upload the file in Settings.';

async function getJson(url, fetchFn) {
  let res;
  try {
    res = await fetchFn(url, { signal: AbortSignal.timeout(30000) });
  } catch {
    // Browsers report offline, blockers and Cloudflare pages without CORS headers all the same way.
    throw new ImportError('blocked', `Could not reach Chess.com. You may be offline, or the request was blocked by a browser extension or by Chess.com. ${PGN_HINT}`);
  }
  if (res.status === 404 || res.status === 410) throw new ImportError('unknown', 'Chess.com has no player with that username. Check the spelling.');
  if (res.status === 429) throw new ImportError('limited', 'Chess.com is asking us to slow down. Wait a minute, then import again. Months already fetched are saved.');
  if (res.status === 403) throw new ImportError('blocked', `Chess.com blocked this request. ${PGN_HINT}`);
  if (!res.ok) throw new ImportError('server', `Chess.com returned an error (${res.status}). Try again later. ${PGN_HINT}`);
  try {
    return await res.json();
  } catch {
    throw new ImportError('blocked', `Chess.com sent something other than game data. ${PGN_HINT}`);
  }
}

function toRecords(json, user) {
  const out = [];
  for (const g of json.games ?? []) {
    if (g.rules !== 'chess' || !g.pgn) continue;
    try {
      const rec = gameRecord(splitPgn(g.pgn)[0], user);
      if (!rec) continue;
      playMoves(rec.moves.split(' '));
      out.push({ ...rec, class: g.time_class ?? rec.class, end: g.end_time, url: g.url });
    } catch { /* skip a game we cannot read */ }
  }
  return out;
}

const ym = d => `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;

function cutoffFor(now) {
  const cutoff = new Date(now);
  cutoff.setUTCDate(1);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - 3);
  const lastDay = new Date(Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth() + 1, 0)).getUTCDate();
  cutoff.setUTCDate(Math.min(now.getUTCDate(), lastDay));
  return cutoff;
}

/* Import the last 3 months. `cache` is { user, months: { "2026/11": { at, games } } }.
   `save(cache)` runs after each month so an interrupted import resumes. */
export async function importGames(username, { cache = null, save = () => {}, progress = () => {}, fetchFn = (...a) => fetch(...a), now = new Date() } = {}) {
  const user = username.trim().toLowerCase();
  if (!/^[\w-]{1,50}$/.test(user)) throw new ImportError('unknown', 'Enter a Chess.com username: letters, numbers, - and _ only.');
  if (cache?.user !== user || !cache.months) cache = { ...cache, user, months: {} };

  const cutoff = cutoffFor(now);

  progress('Looking up player');
  const { archives = [] } = await getJson(`${API}${user}/games/archives`, fetchFn);
  const months = archives.map(u => /(\d{4}\/\d\d)$/.exec(u)?.[1]).filter(m => m && m >= ym(cutoff) && m <= ym(now));

  for (const [i, month] of months.entries()) {
    const have = cache.months[month]?.v === FORMAT ? cache.months[month] : null; // older caches lack full moves
    const [y, m] = month.split('/').map(Number);
    const finished = have && have.at > Date.UTC(y, m, 2); // fetched a day after the month ended, so it cannot change
    if (finished || (have && now - have.at < FRESH_MS)) continue;
    progress(`Fetching month ${i + 1} of ${months.length}`);
    const json = await getJson(`${API}${user}/games/${month}`, fetchFn);
    cache.months[month] = { v: FORMAT, at: now.getTime(), games: toRecords(json, user) };
    save(cache);
  }
  for (const month of Object.keys(cache.months)) if (!months.includes(month)) delete cache.months[month];
  save(cache);
  return cachedGames(cache, now);
}

export function cachedGames(cache, now = new Date()) {
  const from = cutoffFor(now).getTime();
  return Object.values(cache.months).flatMap(m => m.games).filter(g => g.end * 1000 >= from).sort((a, b) => b.end - a.end);
}
