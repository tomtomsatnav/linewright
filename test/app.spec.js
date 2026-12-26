import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { RESPONSES, samplePgn } from './sample.js';

const sq = (page, name) => page.locator(`[data-sq=${name}]`);
const tapMove = async (page, from, to) => { await sq(page, from).tap(); await sq(page, to).tap(); };
const heading = page => page.locator('#say h2');

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('dialog', d => d.accept());
});
test.afterEach(async ({ page }) => {
  expect(page.errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

const mockApi = (page, override) => page.route('https://api.chess.com/**', route => {
  if (override) return override(route);
  const json = RESPONSES[route.request().url()];
  return route.fulfill({ status: json ? 200 : 404, headers: { 'access-control-allow-origin': '*' }, json: json ?? { code: 0 } });
});

test('learn: every move has a reason, wrong moves are refused, finishing queues the line', async ({ page }) => {
  await page.goto('/#/opening/italian');
  await page.getByRole('link', { name: 'Learn Rousseau Gambit' }).tap();
  await expect(heading(page)).toHaveText('Play 1. e4');
  await expect(page.locator('.hint[data-sq]')).toHaveCount(2);

  await tapMove(page, 'e2', 'e5'); // illegal: nothing happens
  await expect(sq(page, 'e2')).toHaveAttribute('aria-label', 'e2, white pawn');
  await tapMove(page, 'd2', 'd4'); // legal, but not this line
  await expect(heading(page)).toHaveText('This line plays e4');
  await tapMove(page, 'e2', 'e4');
  await expect(heading(page)).toHaveText('Black plays 1... e5');

  for (let i = 0; i < 12; i++) {
    await expect(page.locator('#say p')).toHaveText(/\w.*\.$/);
    await page.getByRole('button', { name: /^(Next|Play it for me)$/ }).tap();
  }
  await expect(heading(page)).toHaveText('Line learned');
  await page.getByRole('link', { name: 'Drill it now' }).tap();
  await expect(heading(page)).toHaveText('Move 1, your turn');
  await page.goto('/#/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('1 line due today');
});

async function addLine(page, pgn, side = 'White') {
  await page.goto('/#/add');
  await page.getByLabel('Name').fill('Tiny');
  await page.getByRole('radio', { name: side }).tap();
  await page.getByLabel('PGN').fill(pgn);
  await page.getByRole('button', { name: 'Add to my lines' }).tap();
}

test('drill: app replies, a mistake is shown and repeated, then the line is rescheduled', async ({ page }) => {
  await addLine(page, '1. e4 {Centre first.} e5 2. Nf3 Nc6');
  await page.getByRole('link', { name: 'Drill Tiny' }).tap();
  await tapMove(page, 'd2', 'd4'); // in the London lines, so a nudge rather than a mistake
  await expect(heading(page)).toHaveText('Also in your repertoire');
  await tapMove(page, 'a2', 'a3');
  await expect(heading(page)).toHaveText('Not a3. Play e4');
  await expect(page.locator('#say p')).toHaveText('Centre first.');
  await tapMove(page, 'e2', 'e4');
  await expect(sq(page, 'e5')).toHaveAttribute('aria-label', 'e5, black pawn'); // the reply
  await expect(heading(page)).toHaveText('Move 2, your turn');

  // Drag the knight.
  const a = await sq(page, 'g1').boundingBox(), b = await sq(page, 'f3').boundingBox();
  await page.mouse.move(a.x + 20, a.y + 20);
  await page.mouse.down();
  await page.mouse.move(b.x + 10, b.y + 30, { steps: 4 });
  await page.mouse.move(b.x + 20, b.y + 20);
  await page.mouse.up();

  await expect(heading(page)).toHaveText('Try this one again');
  await tapMove(page, 'e2', 'e4');
  await expect(heading(page)).toHaveText('1 move to remember');
  await expect(page.locator('.missed')).toContainText('1. e4');
  await expect(page.locator('#say')).toContainText('1 day streak');
  await page.goto('/#/opening/mine');
  await expect(page.locator('.lines')).toContainText('Next review');
});

test('drill as Black: board flips and White moves first', async ({ page }) => {
  await addLine(page, '1. e4 c5', 'Black');
  await page.getByRole('link', { name: 'Drill Tiny' }).tap();
  await expect(page.locator('.sq').first()).toHaveAttribute('data-sq', 'h1');
  await expect(heading(page)).toHaveText('Move 1, your turn');
  await expect(sq(page, 'e4')).toHaveAttribute('aria-label', 'e4, white pawn');
  await tapMove(page, 'c7', 'c5');
  await expect(heading(page)).toHaveText('Clean run');
});

test('starter openings can be played from the other side', async ({ page }) => {
  await page.goto('/#/opening/italian');
  await page.getByRole('radio', { name: 'Black' }).tap();
  await page.getByRole('link', { name: 'Learn Quiet main line' }).tap();
  await expect(heading(page)).toHaveText('White plays 1. e4');
  await page.getByRole('button', { name: 'Next' }).tap();
  await expect(heading(page)).toHaveText('Play 1... e5');
});

test('keyboard can play a move', async ({ page }) => {
  await page.goto('/#/learn/italian-quiet:w');
  await sq(page, 'a1').focus();
  for (const k of ['ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'Enter', 'ArrowUp', 'ArrowUp', 'Enter']) await page.keyboard.press(k);
  await expect(heading(page)).toHaveText('Black plays 1... e5');
});

test('PGN with an illegal move is explained and nothing is saved', async ({ page }) => {
  await addLine(page, '1. e4 e5 2. Ke3');
  await expect(page.getByRole('alert').filter({ hasText: 'not legal' })).toContainText('Move 2. "Ke3"');
  await page.goto('/#/openings');
  await expect(page.getByText('My lines')).toHaveCount(0);
});

test('import: win rates, departures, and a drill from the position', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-26T12:00:00Z'));
  await mockApi(page);
  await page.goto('/#/games');
  await page.getByLabel('Chess.com username').fill('SamplePlayer');
  await page.getByRole('button', { name: 'Import last 3 months' }).tap();
  await expect(page.locator('#status')).toHaveText('4 games from the last 3 months.');
  await expect(page.getByRole('row', { name: /Ruy Lopez Opening 2 1 \/ 0 \/ 1 50%/ })).toBeVisible();
  await expect(page.locator('#results')).toContainText('You left first in 3 of 4 games');
  await page.reload();
  await expect(page.locator('#status')).toHaveText('4 saved games.'); // cached
  await page.getByRole('link', { name: 'Drill move 3, Quiet main line' }).tap();
  await expect(sq(page, 'c6')).toHaveAttribute('aria-label', 'c6, black knight');
  await expect(heading(page)).toHaveText('Move 3, your turn');
  await tapMove(page, 'f1', 'c4');
  await expect(heading(page)).toHaveText('Bc4 is right');
});

test('import: unknown player, rate limit and blocked requests are explained', async ({ page }) => {
  let respond;
  await mockApi(page, route => respond(route));
  await page.goto('/#/games');
  await page.getByLabel('Chess.com username').fill('someone');
  const status = page.locator('#status'), go = page.getByRole('button', { name: 'Import last 3 months' });
  const cors = { 'access-control-allow-origin': '*' };
  for (const [fn, text] of [
    [r => r.fulfill({ status: 404, headers: cors, json: {} }), 'no player with that username'],
    [r => r.fulfill({ status: 429, headers: cors, body: '' }), 'slow down'],
    [r => r.fulfill({ status: 403, body: '<html>' }), 'blocked'], // no CORS header, like Cloudflare
    [r => r.abort(), 'upload the file below'],
  ]) {
    respond = fn;
    await go.tap();
    await expect(status).toContainText(text);
    await expect(go).toBeEnabled();
  }
});

test('import: PGN file fallback', async ({ page }) => {
  await page.goto('/#/games');
  const file = { name: 'games.pgn', mimeType: 'text/plain', buffer: Buffer.from(samplePgn) };
  await page.locator('#pgn').setInputFiles(file);
  await expect(page.locator('#status')).toContainText('Enter your username first');
  await page.getByLabel('Chess.com username').fill('sampleplayer');
  await page.locator('#pgn').setInputFiles(file);
  await expect(page.locator('#status')).toContainText('3 games read from games.pgn');
  await expect(page.locator('#results table')).toHaveCount(2);
});

test('backup: export, wipe, import', async ({ page }) => {
  await addLine(page, '1. e4 e5 {<img src=x onerror=alert(1)>}');
  await page.goto('/#/backup');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export progress' }).tap()]);
  const json = await fs.readFile(await download.path());
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('#import').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.locator('#status')).toContainText('Nothing was changed');
  await page.locator('#import').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: json });
  await expect(page.locator('#status')).toContainText('1 added line');
  await page.goto('/#/opening/mine');
  await page.getByRole('link', { name: 'Learn Tiny' }).tap();
  await page.getByRole('button', { name: 'Play it for me' }).tap();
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
  await page.goto('/#/learn/london-main:w');
  await expect(heading(page)).toHaveText('Play 1. d4');
});
});
