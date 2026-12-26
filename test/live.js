// Manual check against the real API: npm run test:live -- <username>
import { importGames } from '../js/chesscom.js';
import { analyse, winRates } from '../js/core.js';
import { OPENINGS } from '../js/openings.js';

const user = process.argv[2] ?? 'erik';
// Chess.com refuses Node's default client name.
const fetchFn = (url, opts) => fetch(url, { ...opts, headers: { 'User-Agent': 'linewright-live-check/1.0' } });
try {
  const games = await importGames(user, { fetchFn, progress: console.log });
  const { slips } = analyse(games, OPENINGS.flatMap(o => o.lines));
  console.log(`OK: ${games.length} games for ${user}, ${winRates(games).length} opening rows, ${slips.length} positions to drill`);
} catch (e) {
  console.error(`FAILED (${e.kind ?? 'bug'}): ${e.message}`);
  process.exitCode = 1;
}
