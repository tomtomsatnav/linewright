import test from 'node:test';
import assert from 'node:assert/strict';
import { importGames } from '../js/chesscom.js';
import { analyse, winRates } from '../js/core.js';
import { OPENINGS } from '../js/openings.js';
import { NOW, RESPONSES } from './sample.js';

function fakeApi(override = {}) {
  const api = { calls: [], active: 0, most: 0 };
  api.fetchFn = async url => {
    api.calls.push(url.split('/games/')[1]);
    api.most = Math.max(api.most, ++api.active);
    await new Promise(r => setTimeout(r, 2));
    api.active--;
    const o = override[url.split('/games/')[1]];
    if (o instanceof Error) throw o;
    return o ?? (RESPONSES[url] ? Response.json(RESPONSES[url]) : Response.json({}, { status: 404 }));
  };
  return api;
}
const status = s => new Response('<html>', { status: s });

test('imports the last 3 months one request at a time', async () => {
  const api = fakeApi();
  const games = await importGames(' SamplePlayer ', { fetchFn: api.fetchFn, now: NOW });
  assert.deepEqual(api.calls, ['archives', '2026/09', '2026/11', '2026/12']);
  assert.equal(api.most, 1);
  assert.equal(games.length, 5); // no 2025, no early September, no chess960
  assert.deepEqual(winRates(games).map(r => [r.side, r.opening, r.games, r.rate]), [['b', 'Caro-Kann Defense', 2, 50], ['w', 'Ruy Lopez Opening', 2, 50], ['w', "King's Pawn Opening", 1, 0]]);
});

test('sample games give the expected departures and drills', async () => {
  const games = await importGames('sampleplayer', { fetchFn: fakeApi().fetchFn, now: NOW });
  const { checked, slips } = analyse(games, OPENINGS.flatMap(o => o.lines));
  assert.deepEqual(slips.map(s => [s.key, s.count, [...s.played]]), [['london-main:w:0', 3, ['e4']], ['caro-classical:b:5', 1, ['Nf6']]]);
  assert.equal(checked.filter(x => x.dev.by === 'nobody').length, 1);
  assert.deepEqual([...new Set(games.map(g => [g.class, g.rating].join()))].sort(), ['rapid,510', 'rapid,520']);
});

test('cache: finished months are never refetched, the current month after 10 minutes', async () => {
  let cache;
  const save = x => { cache = JSON.parse(JSON.stringify(x)); };
  await importGames('sampleplayer', { fetchFn: fakeApi().fetchFn, now: NOW, save });
  const soon = fakeApi();
  assert.equal((await importGames('sampleplayer', { fetchFn: soon.fetchFn, now: new Date(+NOW + 60e3), cache, save })).length, 5);
  assert.deepEqual(soon.calls, ['archives']);
  const later = fakeApi();
  await importGames('sampleplayer', { fetchFn: later.fetchFn, now: new Date(+NOW + 3600e3), cache, save });
  assert.deepEqual(later.calls, ['archives', '2026/12']);
});

test('a rate limit half way keeps finished months and resumes', async () => {
  let cache;
  const save = x => { cache = JSON.parse(JSON.stringify(x)); };
  await assert.rejects(importGames('sampleplayer', { fetchFn: fakeApi({ '2026/12': status(429) }).fetchFn, now: NOW, save }), e => e.kind === 'limited' && /slow down/.test(e.message));
  const again = fakeApi();
  await importGames('sampleplayer', { fetchFn: again.fetchFn, now: NOW, cache, save });
  assert.deepEqual(again.calls, ['archives', '2026/12']);
});

test('unknown, blocked, offline, broken and invalid requests each say so', async () => {
  const kind = async (name, archives) => {
    const api = fakeApi(archives && { archives });
    const e = await importGames(name, { fetchFn: api.fetchFn, now: NOW }).then(() => assert.fail('should reject'), x => x);
    return [e.kind, api.calls.length];
  };
  assert.deepEqual(await kind('nobody-here'), ['unknown', 1]);
  assert.deepEqual(await kind('../../evil'), ['unknown', 0]);
  assert.deepEqual(await kind('sampleplayer', status(403)), ['blocked', 1]);
  assert.deepEqual(await kind('sampleplayer', new TypeError('Failed to fetch')), ['blocked', 1]);
  assert.deepEqual(await kind('sampleplayer', new Response('<html>Just a moment')), ['blocked', 1]);
  assert.deepEqual(await kind('sampleplayer', status(500)), ['server', 1]);
});

test('the 3 month cutoff survives short months', async () => {
  const api = fakeApi();
  await importGames('sampleplayer', { fetchFn: api.fetchFn, now: new Date('2026-12-31T12:00:00Z') });
  assert.ok(api.calls.includes('2026/09'));
});

test('a cache from the first version is refetched once, and uploaded games are kept', async () => {
  const old = { user: 'sampleplayer', pgn: [{ url: 'mine' }], months: { '2026/11': { at: Date.UTC(2026, 11, 20), games: [] } } };
  let cache;
  const api = fakeApi();
  await importGames('sampleplayer', { fetchFn: api.fetchFn, now: NOW, cache: old, save: c => { cache = c; } });
  assert.ok(api.calls.includes('2026/11'));
  assert.deepEqual(cache.pgn, old.pgn);
});
