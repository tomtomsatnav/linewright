import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { RESPONSES, samplePgn } from './sample.js';

const saved = JSON.parse(await fs.readFile(new URL('./saved-v1.json', import.meta.url)));
const sq = (page, name) => page.locator(`[data-sq=${name}]`);
const tapMove = async (page, from, to) => { await sq(page, from).tap(); await sq(page, to).tap(); };
const heading = page => page.locator('#say h2');
const stored = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), `linewright.${key}`);
const seed = (page, data) => page.addInitScript(d => {
  if (localStorage.getItem('seeded')) return;
  localStorage.setItem('seeded', '1');
  for (const [k, v] of Object.entries(d)) localStorage.setItem(`linewright.${k}`, JSON.stringify(v));
}, data);

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('dialog', d => d.accept());
  await page.clock.setFixedTime(new Date('2026-12-26T12:00:00Z'));
  page.api = [];
  page.respond = null;
  await page.route('https://api.chess.com/**', route => {
    page.api.push(route.request().url());
    if (page.respond) return page.respond(route);
    const json = RESPONSES[route.request().url()];
    return route.fulfill({ status: json ? 200 : 404, headers: { 'access-control-allow-origin': '*' }, json: json ?? { code: 0 } });
  });
});
test.afterEach(async ({ page }) => {
  expect(page.errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('saved progress from the first version survives the update', async ({ page }) => {
  await seed(page, { progress: saved, games: { user: 'sampleplayer', months: { '2026/11': { at: 1, games: [] } } } });
  await page.goto('/');
  await expect(page.locator('.train-now')).toContainText('3 lines due'); // two London, one Caro-Kann; removed openings are not offered
  const now = await stored(page, 'progress');
  for (const k of ['cards', 'streak', 'custom', 'excluded']) expect(now[k]).toEqual(saved[k]);
  expect(now.settings.user).toBe('sampleplayer'); // picked up from the old games cache
  expect(await stored(page, 'progress.v1')).toEqual(saved);
  await page.goto('/#/lines');
  await expect(page.getByRole('link', { name: /Main line with ...c5 due/ })).toBeVisible();
  await expect(page.getByText('My Scotch')).toBeVisible();
});

test('a mix of old and new files repairs itself, and a lasting failure is explained', async ({ page }) => {
  let stale = 1;
  await page.route('**/js/core.js*', r => (stale-- > 0 ? r.fulfill({ contentType: 'text/javascript', body: 'export const old = 1;' }) : r.continue()));
  await page.goto('/');
  await expect(page.locator('.train-now')).toBeVisible();
  stale = Infinity;
  await page.reload(); // repairs once, then explains
  await expect(page.locator('#start')).toContainText('could not start');
  await expect(page.getByText(/^Details: .*(clampRating|export)/)).toBeVisible();
  expect(await stored(page, 'progress')).toMatchObject({ version: 1 }); // repairing never clears saved progress
  page.errors.length = 0; // the failed starts above are the point of this test
});

test('learn: every move has a reason, wrong moves are refused, the plan is shown', async ({ page }) => {
  await page.goto('/#/lines');
  await page.getByRole('link', { name: /3...Bf5 new/ }).tap();
  await expect(heading(page)).toHaveText('Play d4');
  await tapMove(page, 'd2', 'd5'); // illegal: nothing happens
  await expect(heading(page)).toHaveText('Play d4');
  await tapMove(page, 'e2', 'e4'); // legal, but not this line
  await expect(heading(page)).toHaveText('This line plays d4');
  await expect(sq(page, 'e4').locator('.badge.no')).toBeVisible();
  await tapMove(page, 'd2', 'd4');
  await expect(heading(page)).toHaveText('Black plays d5');
  for (let i = 0; i < 14; i++) {
    await expect(page.locator('#say p')).toHaveText(/\w.*\.$/);
    await page.getByRole('button', { name: /^(Next|Play it)$/ }).tap();
  }
  await expect(heading(page)).toHaveText('Your plan');
  await expect(page.locator('#say p')).toContainText('Prepare e4');
  await page.goto('/');
  await expect(page.locator('.train-now')).toContainText('1 line due');
});

async function addLine(page, pgn, side = 'White') {
  await page.goto('/#/add');
  await page.getByLabel('Name').fill('Tiny');
  await page.getByRole('radio', { name: side }).tap();
  await page.getByLabel('PGN').fill(pgn);
  await page.getByRole('button', { name: 'Add lines' }).tap();
}
const drillTiny = async page => {
  const id = (await stored(page, 'progress')).custom[0];
  await page.goto(`/#/drill/${id.id}:${id.side}:0`);
};

test('drill: replies, a mistake shown on the board and repeated, no layout shift', async ({ page }) => {
  await addLine(page, '1. e4 {Centre first.} e5 2. Nf3 Nc6');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lines');
  await drillTiny(page);
  const layout = () => page.evaluate(() => ['.board', '.actions', '.actions .button', '#say'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }));
  await expect(heading(page)).toHaveText('Move 1');
  const start = await layout();
  await tapMove(page, 'd2', 'd4'); // in the London, so a nudge rather than a mistake
  await expect(heading(page)).toHaveText('That is another of your lines');
  await tapMove(page, 'a2', 'a3');
  await expect(heading(page)).toHaveText('Not a3. Play e4');
  await expect(sq(page, 'a3').locator('.badge.no')).toBeVisible();
  await expect(page.locator('.sq.hint')).toHaveCount(2);
  expect(await layout()).toEqual(start);
  await tapMove(page, 'e2', 'e4');
  await expect(sq(page, 'e4').locator('.badge.ok')).toBeVisible();
  await expect(sq(page, 'e5')).toHaveAttribute('aria-label', 'e5, black pawn');
  await expect(heading(page)).toHaveText('Move 2');
  expect(await layout()).toEqual(start);

  const a = await sq(page, 'g1').boundingBox(), b = await sq(page, 'f3').boundingBox();
  await page.mouse.move(a.x + 20, a.y + 20);
  await page.mouse.down();
  await page.mouse.move(b.x + 10, b.y + 30, { steps: 4 });
  await page.mouse.move(b.x + 20, b.y + 20);
  await page.mouse.up();

  await expect(heading(page)).toHaveText('Try this one again');
  expect(await layout()).toEqual(start);
  await tapMove(page, 'e2', 'e4');
  await expect(heading(page)).toHaveText('1 move to remember');
  const { cards, streak } = await stored(page, 'progress');
  expect(Object.values(cards)[0]).toMatchObject({ box: 1, due: '2026-12-27', seen: 1, missed: 1 });
  expect(streak.count).toBe(1);
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Tiny.*missed 1 of 1/ })).toBeVisible(); // weakest lines
});

test('the board fills the width and the buttons sit at the bottom', async ({ page }) => {
  await page.goto('/#/drill/london-main:w:0');
  const board = await page.locator('.board').boundingBox(), dock = await page.locator('.actions').boundingBox();
  expect(board.width).toBe(390);
  expect(dock.y + dock.height).toBeCloseTo(844, 0);
});

test('drill as Black: board flips and White moves first', async ({ page }) => {
  await addLine(page, '1. e4 c6', 'Black');
  await drillTiny(page);
  await expect(page.locator('.sq').first()).toHaveAttribute('data-sq', 'h1');
  await expect(heading(page)).toHaveText('Move 1');
  await tapMove(page, 'c7', 'c6');
  await expect(heading(page)).toHaveText('Clean run');
});

test('keyboard: arrows and Enter on the board, H to show, Escape to leave', async ({ page }) => {
  await page.goto('/#/drill/london-main:w:0');
  await expect(heading(page)).toHaveText('Move 1');
  await page.keyboard.press('h');
  await expect(heading(page)).toHaveText('Play d4');
  await sq(page, 'a1').focus();
  for (const k of ['ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'Enter', 'ArrowUp', 'ArrowUp', 'Enter']) await page.keyboard.press(k);
  await expect(heading(page)).toHaveText('Move 2');
  await page.keyboard.press('Escape');
  await expect(page.locator('.train-now')).toBeVisible();
});

test('PGN with an illegal move is explained and nothing is saved', async ({ page }) => {
  await addLine(page, '1. e4 e5 2. Ke3');
  await expect(page.getByRole('alert').filter({ hasText: 'not legal' })).toContainText('Move 2. "Ke3"');
  expect((await stored(page, 'progress')).custom).toEqual([]);
});

test('import: username kept, engine finds the hung knight, mistake becomes a puzzle', async ({ page }) => {
  await page.goto('/#/settings');
  await page.getByLabel('Username').fill('SamplePlayer');
  await page.getByRole('button', { name: 'Save and sync' }).tap();
  await expect(page.locator('#status')).toContainText('5 games from the last 3 months.');
  await expect(page.getByRole('row', { name: /Ruy Lopez Opening 2 1 \/ 0 \/ 1 50%/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Move 1: d4 You played e4.*3 games/ })).toBeVisible();
  const mistake = page.getByRole('link', { name: /3\.Nxe5 Hung a piece/ });
  await expect(mistake).toBeVisible({ timeout: 12000 });
  await expect.poll(async () => Object.keys((await stored(page, 'analysis')).games).length, { timeout: 12000 }).toBe(5);

  const calls = page.api.length;
  await page.reload();
  await expect(page.locator('#status')).toContainText('Synced');
  expect(page.api.length).toBe(calls); // within the hour, so no new request

  await mistake.tap();
  await expect(heading(page)).toHaveText('White to move');
  await tapMove(page, 'a2', 'a4');
  await expect(heading(page)).toHaveText(/^Not a4\. Play \w/);
  const [from, to] = await page.locator('.sq.hint').evaluateAll(l => l.map(b => b.dataset.sq));
  await tapMove(page, ...(await sq(page, from).getAttribute('aria-label')).includes('white') ? [from, to] : [to, from]);
  await expect(heading(page)).toHaveText('Seen it now');
  await expect(page.locator('#say')).toContainText('You played Nxe5. Nxe5 takes your knight');
  await expect(page.getByRole('link', { name: 'Open the game' })).toHaveAttribute('href', 'https://www.chess.com/game/live/7');
  expect((await stored(page, 'progress')).puzzles['7-4']).toMatchObject({ box: 1, due: '2026-12-27', missed: 1 });

  await page.goto('/#/progress');
  await expect(page.locator('.hero strong')).toHaveText('0.2'); // one in five games
  await expect(page.locator('.week')).toContainText('leaving a piece where it could be taken: 1 time');
  await expect(page.locator('#chart')).toContainText('1400');
});

test('game review: verdicts, accuracy, stepping, best move, try again, kept after a reload', async ({ page }) => {
  test.setTimeout(90000); // the engine is several times slower in WebKit
  const at = Date.parse('2026-12-26T12:00:00Z');
  const g = (id, more) => ({ side: 'w', moves: 'e4 e5 Nf3 Nc6 Nxe5 Nxe5 d4 Ng6', class: 'rapid', rating: 500, result: 'loss', opening: 'King Pawn', opponent: `rival${id}`, date: '2026-12-21', end: at / 1000 - id, url: `https://www.chess.com/game/live/${id}`, ...more });
  await seed(page, { progress: { ...saved, settings: { user: 'sampleplayer' } }, games: { user: 'sampleplayer', months: { '2026/12': { v: 3, at: 1, games: [g(7), g(8), g(9, { class: 'blitz', moves: Array(10).fill('Nf3 Nf6 Ng1 Ng8').join(' ') })] } }, tried: at, synced: at } });
  await page.goto('/#/games'); // the background check starts at the same time and must not get in the way
  await page.getByRole('link', { name: /rival7 .*White, King Pawn loss/ }).tap();
  await expect(page.getByText('Your accuracy')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('.facts .big')).toHaveText([/^\d{2,3}\.\d$/, /^\d{2,3}\.\d$/]);
  await expect(page.getByText('Too short to rate')).toHaveCount(2); // four moves each
  const counts = await page.locator('tbody td').allTextContents();
  expect(counts.map(Number).reduce((a, b) => a + b)).toBe(8);
  await expect.poll(async () => Object.keys((await stored(page, 'analysis'))?.games ?? {}).length, { timeout: 30000 }).toBe(2);

  const kept = await stored(page, 'reviews');
  await page.reload();
  await page.getByRole('link', { name: /3\.Nxe5 (Mistake|Blunder)/ }).tap();
  expect(await stored(page, 'reviews')).toEqual(kept);
  await expect(heading(page)).toHaveText(/3\.Nxe5 is a (mistake|blunder)$/);
  await expect(page.locator('#say')).toContainText(/takes your knight|leaves the knight on e5 to be taken by Nxe5/);
  await expect(page.locator('#say')).toContainText(/Your winning chance fell from \d+% to \d+%/);
  await expect(sq(page, 'e5').locator('.badge.kind')).toBeVisible();
  await expect(sq(page, 'e5')).toHaveAttribute('aria-label', 'e5, white knight');

  await page.getByRole('button', { name: 'Try again' }).tap();
  await expect(sq(page, 'f3')).toHaveAttribute('aria-label', 'f3, white knight');
  await tapMove(page, 'f3', 'd4'); // loses the knight
  await expect(heading(page)).toHaveText('Not Nd4');
  const [ok] = kept['7'].moves[4].ok;
  await tapMove(page, ok.slice(0, 2), ok.slice(2, 4));
  await expect(heading(page)).toHaveText(/^Yes, /);
  await page.getByRole('button', { name: 'Back to the game' }).tap();
  await page.getByRole('button', { name: 'Show best move' }).tap();
  await expect(heading(page)).toHaveText(`${kept['7'].moves[4].best} was best`);
  await page.getByRole('button', { name: 'Back to the game' }).tap();

  await page.getByRole('button', { name: 'Next' }).tap();
  await expect(heading(page)).toContainText('3...Nxe5');
  await page.keyboard.press('ArrowLeft');
  await expect(heading(page)).toContainText('3.Nxe5');
  const graph = await page.locator('.graph svg').boundingBox();
  await page.touchscreen.tap(graph.x + graph.width - 3, graph.y + 30);
  await expect(heading(page)).toContainText('4...Ng6');
  await page.getByRole('link', { name: 'Done' }).tap();
  await expect(page.getByText('Your accuracy')).toBeVisible();

  await page.goto('/#/review/9'); // a blitz game saved by an older version, cut at move 20
  await expect(page.getByText('Only the first 20 moves')).toBeVisible();
  await page.goto('/#/review/nope');
  await expect(page.getByRole('heading', { name: 'Not here any more' })).toBeVisible();
});

test('syncs again after an hour, not before', async ({ page }) => {
  const at = Date.parse('2026-12-26T12:00:00Z');
  const base = { ...saved, settings: { user: 'sampleplayer', paused: true } };
  await seed(page, { progress: base, games: { user: 'sampleplayer', months: {}, tried: at - 59 * 60e3, synced: at - 59 * 60e3 } });
  await page.goto('/');
  await expect(page.locator('.train-now')).toBeVisible();
  expect(page.api).toEqual([]);
  await page.clock.setFixedTime(new Date(at + 2 * 60e3));
  await page.reload();
  await expect.poll(() => page.api.length).toBe(4);
});

test('import: unknown player, rate limit and blocked requests are explained', async ({ page }) => {
  await seed(page, { progress: { ...saved, settings: { user: 'someone' } } });
  const status = page.locator('#status'), go = page.getByRole('button', { name: 'Sync now' });
  const cors = { 'access-control-allow-origin': '*' };
  page.respond = r => r.fulfill({ status: 404, headers: cors, json: {} });
  await page.goto('/#/games');
  for (const [fn, text] of [
    [page.respond, 'no player with that username'],
    [r => r.fulfill({ status: 429, headers: cors, body: '' }), 'slow down'],
    [r => r.fulfill({ status: 403, body: '<html>' }), 'blocked'], // no CORS header, like Cloudflare
    [r => r.abort(), 'upload the file in Settings'],
  ]) {
    await expect(go).toBeEnabled();
    page.respond = fn;
    await go.tap();
    await expect(status).toContainText(text);
  }
});

test('import: PGN file fallback', async ({ page }) => {
  await page.goto('/#/settings');
  const file = { name: 'games.pgn', mimeType: 'text/plain', buffer: Buffer.from(samplePgn) };
  await page.locator('#pgn').setInputFiles(file);
  await expect(page.locator('#status')).toContainText('Enter your username first');
  await page.getByLabel('Username').fill('sampleplayer');
  await page.locator('#pgn').setInputFiles(file);
  await expect(page.locator('#status')).toContainText('3 games read from games.pgn');
  await page.goto('/#/games');
  await expect(page.locator('table')).toHaveCount(2);
});

test('the app stays responsive while the engine runs, and pausing stops it', async ({ page }) => {
  // One long real-length game, so the engine is busy for the whole measurement.
  const moves = 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4 Qc7 Nbd2 cxd4 cxd4 Nc6 Nb3 a5 Be3 a4 Nbd2 Bd7';
  const g = i => ({ side: 'w', moves, class: 'rapid', rating: 500, result: 'draw', opening: 'Ruy Lopez', opponent: 'x', date: '2026-12-26', end: 1782000000 + i + 14e6, url: `https://www.chess.com/game/live/${i}` });
  await seed(page, { progress: { ...saved, settings: { user: 'sampleplayer' } }, games: { user: 'sampleplayer', months: { '2026/12': { v: 2, at: 1, games: [1, 2, 3, 4, 5, 6].map(g) } }, tried: Date.parse('2026-12-26T11:59:00Z'), synced: 1 } });
  await page.goto('/');
  await expect(page.getByText('Checking game 1 of 6')).toBeVisible();
  const worst = page.evaluate(() => new Promise(done => {
    let last = performance.now(), gap = 0, n = 0;
    const t = setInterval(() => { const now = performance.now(); gap = Math.max(gap, now - last); last = now; if (++n === 250) { clearInterval(t); done(Math.round(gap)); } }, 10);
  }));
  await page.goto('/#/drill/caro-advance:b:1');
  await tapMove(page, 'c7', 'c6');
  await expect(sq(page, 'd4')).toHaveAttribute('aria-label', 'd4, white pawn');
  const gap = await worst;
  console.log(`longest main-thread gap during analysis: ${gap} ms`);
  expect(gap).toBeLessThan(200);
  await page.goto('/');
  await page.getByRole('button', { name: 'Pause' }).tap();
  await expect(page.getByText(/Paused with \d games? left/)).toBeVisible();
  const n = Object.keys((await stored(page, 'analysis'))?.games ?? {}).length;
  await page.waitForTimeout(1500);
  expect(Object.keys((await stored(page, 'analysis'))?.games ?? {}).length).toBe(n);
  await page.getByRole('button', { name: 'Resume' }).tap();
  await expect(page.getByText(/Checking game/)).toBeVisible();
});

test('Train now: lines, then warm-up, then the prompt to play', async ({ page }) => {
  await page.route('**/data/puzzles.json', r => r.fulfill({ json: [['x', 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', 'g8f6 h5f7', 800, 5]] }));
  await seed(page, { progress: { ...saved, cards: { 'london-main:w:18': { box: 1, due: '2026-12-26' } }, session: { day: '2026-12-26', spent: { lines: 299000, blunders: 0, warmup: 0 } } } });
  await page.goto('/');
  await page.locator('.train-now').tap();
  await tapMove(page, 'e1', 'g1');
  await expect(heading(page)).toHaveText('Clean run');
  await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('linewright.progress')); p.session.spent.lines = 300000; p.session.spent.warmup = 1199000; localStorage.setItem('linewright.progress', JSON.stringify(p)); window.dispatchEvent(new StorageEvent('storage')); });
  await page.getByRole('button', { name: 'Next' }).tap();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Warm-up');
  await page.waitForTimeout(1100); // spend the last second of the 25 minutes
  await page.getByRole('button', { name: 'Show me' }).tap();
  await expect(heading(page)).toHaveText('Play Qxf7#');
  await tapMove(page, 'h5', 'f7');
  await expect(heading(page)).toHaveText('Seen it now');
  expect((await stored(page, 'progress')).warm.rating).toBe(753);
  await page.getByRole('button', { name: 'Next' }).tap();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Session done');
  await expect(page.getByRole('link', { name: 'Play a 15+10 game' })).toBeVisible();
  await page.getByRole('link', { name: 'Home' }).tap();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('All done today');
});

test('a puzzle that needs a knight promotion: a queen is wrong, a knight solves it', async ({ page }) => {
  await page.route('**/data/puzzles.json', r => r.fulfill({ json: [['DuYAe', '8/4NP1k/3pK2p/8/3B4/p7/1p5P/4b3 b - - 1 52', 'b2b1q f7f8n', 805, 5]] }));
  await page.goto('/#/warmup');
  await expect(sq(page, 'b1')).toHaveAttribute('aria-label', 'b1, black queen');
  await tapMove(page, 'f7', 'f8');
  await page.keyboard.press('Escape'); // cancels the choice, does not leave the puzzle
  await expect(heading(page)).toHaveText('White to move');
  await tapMove(page, 'f7', 'f8');
  await page.getByRole('dialog').getByRole('button', { name: 'queen' }).tap();
  await expect(heading(page)).toHaveText('Not f8=Q. Play f8=N#');
  await tapMove(page, 'f7', 'f8');
  await page.getByRole('dialog').getByRole('button', { name: 'knight' }).tap();
  await expect(heading(page)).toHaveText('Seen it now');
});

test('two rapid losses today: suggest stopping instead of playing on', async ({ page }) => {
  const g = (id, h) => ({ side: 'w', moves: 'd4 d5', class: 'rapid', rating: 500, result: 'loss', opening: 'x', opponent: 'x', date: '2026-12-26', end: Date.parse(`2026-12-26T${h}:00:00Z`) / 1000, url: `https://www.chess.com/game/live/${id}` });
  await seed(page, { progress: { ...saved, settings: { user: 'me', paused: true }, session: { day: '2026-12-26', spent: { lines: 3e5, blunders: 6e5, warmup: 6e5 } } }, games: { user: 'me', months: { '2026/12': { v: 2, at: 1, games: [g(1, 10), g(2, 11)] } }, tried: Date.parse('2026-12-26T11:59:00Z') } });
  await page.goto('/');
  await expect(page.locator('.stop')).toContainText('Two rapid losses in a row today');
  await expect(page.getByRole('link', { name: /15\+10/ })).toHaveCount(0);
});

test('Slav lock, manual override and settings are remembered', async ({ page }) => {
  await page.goto('/#/lines');
  await expect(page.getByText('Locked until you reach 1000 rapid.')).toBeVisible();
  await page.getByRole('button', { name: 'Unlock it now' }).tap();
  await expect(page.getByRole('link', { name: /Main line, 6.Ne5/ })).toBeVisible();
  await page.goto('/#/settings');
  await expect(page.getByLabel(/Learn the Slav/)).toBeChecked();
  await page.getByLabel('Sound').tap();
  await page.reload();
  await expect(page.getByLabel('Sound')).toBeChecked();
});

test('backup: export, wipe, import', async ({ page }) => {
  await addLine(page, '1. e4 e5 {<img src=x onerror=alert(1)>}');
  await expect(page.getByText('Tiny')).toBeVisible();
  await page.goto('/#/settings');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export progress' }).tap()]);
  const json = await fs.readFile(await download.path());
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('#import').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.locator('#backup')).toContainText('Nothing was changed');
  await page.locator('#import').setInputFiles({ name: 'v1.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
  await expect(page.locator('#backup')).toContainText('14 review cards'); // a backup from the first version
  await page.locator('#import').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: json });
  await expect(page.locator('#backup')).toContainText('1 added line');
  await page.goto('/#/lines');
  await page.getByRole('link', { name: /Tiny/ }).tap();
  await page.getByRole('button', { name: 'Play it' }).tap();
  await expect(page.locator('#say p')).toHaveText('<img src=x onerror=alert(1)>'); // shown as text, never run
});

test.describe('with the service worker', () => {
  test.use({ serviceWorkers: 'allow' });
  test('installable: manifest, icons and offline start', async ({ page, context }) => {
    await page.goto('/');
    const icons = await page.evaluate(async () => {
      const m = await (await fetch('manifest.webmanifest')).json();
      return Promise.all(m.icons.map(async i => (await fetch(i.src)).status));
    });
    expect(icons).toEqual([200, 200, 200]);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
    await page.reload();
    await page.goto('/#/warmup'); // puzzles are bundled
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Warm-up');
  });
});
