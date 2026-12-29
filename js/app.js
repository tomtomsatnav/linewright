import { Chess } from '../vendor/chess.js';
import { OPENINGS } from './openings.js';
import { createBoard } from './board.js';
import * as core from './core.js';
import * as plan from './session.js';
import { Engine, analyseGame, toAnalyse, gameId, readAnalysis, hungAverage, weekSummary, TYPES } from './mistakes.js';
import { KINDS, VERSION, isError, reviewGame, title, playedLike } from './review.js';
import { importGames, cachedGames } from './chesscom.js';

const { cardKey, moveNo } = core;
const main = document.querySelector('main');
const notice = document.querySelector('#notice');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const today = () => core.dayOf();
const colour = s => (s === 'w' ? 'White' : 'Black');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const niceDay = day => new Date(day + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const niceTime = end => niceDay(core.dayOf(new Date(end * 1000)));

/* ---------- storage ---------- */

const PROGRESS = 'linewright.progress', GAMES = 'linewright.games', ANALYSIS = 'linewright.analysis', REVIEWS = 'linewright.reviews';
let progress, games, analysis, reviews;

function say(text) {
  notice.textContent = text;
  notice.hidden = !text;
}
function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    say(key === PROGRESS
      ? 'Progress could not be saved because browser storage is full or switched off. Export a backup from Settings.'
      : 'This browser is out of storage, so your games or reviews will be loaded again next time.');
  }
}
const save = () => store(PROGRESS, progress);
const parse = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

function load() {
  progress = core.emptyProgress();
  const raw = localStorage.getItem(PROGRESS);
  try {
    if (raw) progress = core.readProgress(JSON.parse(raw));
    // One untouched copy of the save from before this version, in case anything needs recovering.
    if (raw && !raw.includes('"settings"') && !localStorage.getItem(PROGRESS + '.v1')) localStorage.setItem(PROGRESS + '.v1', raw);
  } catch {
    localStorage.setItem(PROGRESS + '.unreadable', raw); // keep the original rather than overwrite it
    say('Saved progress could not be read, so this is a fresh start. The old copy is kept in this browser.');
  }
  games = parse(GAMES);
  analysis = readAnalysis(parse(ANALYSIS));
  reviews = Object.fromEntries(Object.entries(parse(REVIEWS) ?? {}).filter(([, r]) => r.v === VERSION));
  progress.settings.user ||= games?.months ? games.user : '';
}

/* ---------- lookups ---------- */

const allLines = () => [...OPENINGS.flatMap(o => o.lines), ...progress.custom];
const findLine = id => allLines().find(l => l.id === id);
function validKey(key) {
  const { lineId, start } = core.parseKey(key);
  return start < (findLine(lineId)?.moves.length ?? 0);
}
const due = () => core.dueKeys(progress.cards, today()).filter(validKey);
const newLine = () => plan.nextNewLine(progress, OPENINGS, today());
const mistakes = () => plan.dueMistakes(analysis, progress.puzzles, today());
const locked = line => line.id.startsWith('slav-') && !plan.slavOpen(progress);
const loadedGames = () => {
  const list = [...(games?.months ? cachedGames(games) : []), ...(games?.pgn ?? [])];
  return [...new Map(list.map(g => [gameId(g), g])).values()].sort((a, b) => b.end - a.end);
};
// Comparing every game with every line is slow, and pages redraw often while the engine runs.
const compared = new Map();
function compare(list) {
  const key = [list.length, list[0]?.url, list[0]?.end, progress.custom.map(l => l.id)].join();
  if (!compared.has(key)) compared.set(key, core.analyse(list, allLines()));
  return compared.get(key);
}
const slipsIn = list => compare(list).slips.filter(s => !locked(findLine(s.lineId)));

/* ---------- sound and vibration ---------- */

let audio;
function feedback(kind) {
  navigator.vibrate?.({ move: 8, right: 15, wrong: [30, 40, 30] }[kind]);
  if (!progress.settings.sound) return;
  audio ??= new AudioContext();
  audio.resume();
  const [type, from, to, length] = { move: ['triangle', 320, 180, 0.06], right: ['sine', 520, 780, 0.14], wrong: ['triangle', 200, 120, 0.2] }[kind];
  const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(0.15, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length);
}

/* ---------- Chess.com sync ---------- */

const HOUR = 3600e3;
const sync = { busy: false, text: '', error: '' };

async function syncGames() {
  const { user } = progress.settings;
  if (!user || sync.busy) return;
  Object.assign(sync, { busy: true, error: '', text: 'Looking up your games' });
  refresh();
  try {
    games = { ...games, tried: Date.now() }; // failed tries count too, so opening the app never hammers the API
    store(GAMES, games);
    await importGames(user, {
      cache: games,
      save: c => { games = c; store(GAMES, c); },
      progress: text => { sync.text = text; refresh(); },
    });
    games.synced = Date.now();
    store(GAMES, games);
  } catch (err) {
    if (!err.kind) console.error(err);
    sync.error = err.kind ? err.message : 'Syncing failed. Try again later.';
  }
  sync.busy = false;
  keepRatings();
  refresh();
  checkGames();
}
function keepRatings() {
  const known = new Map(progress.history);
  for (const g of loadedGames()) if (g.class === 'rapid' && g.rating && g.end) known.set(g.end, g.rating);
  if (known.size === progress.history.length) return;
  progress.history = [...known].sort((a, b) => a[0] - b[0]);
  save();
}
function syncLine() {
  if (!progress.settings.user) return '<a href="#/settings">Add your Chess.com username</a> to check your own games.';
  if (sync.busy) return `${esc(sync.text)}...`;
  if (sync.error) return `<span class="error">${esc(sync.error)}</span>`;
  if (!games?.synced) return 'Not synced yet.';
  const min = Math.round((Date.now() - games.synced) / 60000);
  return `Synced ${min < 1 ? 'just now' : min < 60 ? `${min} min ago` : `at ${new Date(games.synced).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`}.`;
}

/* ---------- checking games with the engine ---------- */

const PAUSED = Symbol('paused');
const check = { busy: false, done: 0, total: 0, part: 0, error: '' };
let engine;

function startEngine() {
  const worker = new Worker('vendor/stockfish/stockfish-19-lite-single.js');
  const e = new Engine(cmd => worker.postMessage(cmd));
  worker.onmessage = m => e.receive(m.data);
  worker.onerror = () => { engine = null; e.fail?.(new Error('engine')); };
  return e;
}
async function checkGames() {
  if (check.busy || progress.settings.paused) return;
  const first = toAnalyse(loadedGames(), analysis);
  if (!first.queue.length) return;
  analysis.since = first.since;
  Object.assign(check, { busy: true, done: 0, total: first.queue.length, part: 0, error: '' });
  refresh();
  try {
    await reviewTurn();
    const mine = engine ??= startEngine();
    for (let queue = first.queue; queue.length; queue = toAnalyse(loadedGames(), analysis).queue) {
      const game = queue[0];
      check.part = 0;
      check.total = check.done + queue.length;
      analysis.games[gameId(game)] = await analyseGame(game, mine, async (n, of) => {
        await reviewTurn(); // a review I am waiting for goes first
        if (engine !== mine) throw new Error('engine');
        if (progress.settings.paused) throw PAUSED;
        check.part = n / of;
        paintCheck();
      });
      check.done++;
      store(ANALYSIS, analysis);
      refresh();
    }
  } catch (err) {
    if (err !== PAUSED) {
      console.error(err);
      check.error = 'The engine stopped. Reload the app to carry on from here.';
    }
  }
  check.busy = false;
  refresh();
  reviewTurn();
}

// One engine does both jobs, so a review runs in a gap of the background check. Asking for another game drops this one.
const review = { wanted: null, part: 0, failed: null };
let turn = null;
const reviewTurn = () => (turn ??= runReviews().finally(() => { turn = null; }));
async function runReviews() {
  while (review.wanted) {
    const id = review.wanted, game = loadedGames().find(g => gameId(g) === id);
    try {
      engine ??= startEngine();
      const result = await reviewGame(game, engine, {
        book: core.buildBook(allLines()), known: analysis.games[id]?.mistakes,
        tick(n, of) {
          if (review.wanted !== id) throw PAUSED;
          review.part = n / of;
          const bar = main.querySelector('#reviewing');
          if (bar) bar.value = review.part;
        },
      });
      reviews = Object.fromEntries([...Object.entries(reviews), [id, result]].slice(-50)); // about 12 kB each
      store(REVIEWS, reviews);
    } catch (err) {
      if (err === PAUSED) continue;
      console.error(err);
      review.failed = id;
    }
    if (review.wanted === id) review.wanted = null;
    refresh();
  }
}
function askReview(id) {
  Object.assign(review, { wanted: id, part: 0, failed: null });
  if (!check.busy) reviewTurn(); // otherwise the check picks it up after its current position
}
const checkHtml = () => {
  const { queue } = toAnalyse(loadedGames(), analysis);
  if (check.error) return `<p class="error">${check.error}</p>`;
  if (!check.busy && !queue.length) return '';
  return `<div class="check-row"><label>${progress.settings.paused ? `Paused with ${plural(queue.length, 'game')} left to check` : `<span>Checking game ${check.done + 1} of ${check.total}</span>`}
    <progress max="1" value="${check.total ? (check.done + check.part) / check.total : 0}"></progress></label>
    <button class="button" data-pause>${progress.settings.paused ? 'Resume' : 'Pause'}</button></div>`;
};
function paintCheck() {
  const bar = main.querySelector('.check-row progress');
  if (bar) bar.value = (check.done + check.part) / check.total;
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-pause]')) {
    progress.settings.paused = !progress.settings.paused;
    save();
    refresh();
    main.querySelector('[data-pause]')?.focus();
    checkGames();
  }
  if (e.target.closest('[data-sync]')) syncGames();
});

/* ---------- pages ---------- */

let refreshPage = null; // set by pages that show live sync and engine state
function refresh() {
  if (!refreshPage) return;
  const y = scrollY, open = [...main.querySelectorAll('details')].map(d => d.open);
  refreshPage(true);
  main.querySelectorAll('details').forEach((d, i) => { d.open = open[i] ?? d.open; });
  scrollTo(0, y);
}
function page(html, live) {
  main.innerHTML = html;
  if (live) return;
  main.querySelector('h1')?.focus({ preventScroll: true });
  scrollTo(0, 0);
}
const h1 = (text, cls = '') => `<h1 tabindex="-1" class="${cls}">${esc(text)}</h1>`;
const row = ({ href, title, detail = '', end = '' }) =>
  `<li><a href="${href}"><b>${title}</b>${detail ? `<span>${detail}</span>` : ''}${end ? `<em>${end}</em>` : ''}</a></li>`;

const slipRow = s => row({
  href: `#/drill/${s.key}`,
  title: `Move ${(s.ply >> 1) + 1}: ${esc(s.expected.join(' or '))}`,
  detail: `You played ${esc([...s.played].join(', '))}. ${esc(findLine(s.lineId).name)}, ${colour(s.side)}`,
  end: plural(s.count, 'game'),
});
const playLink = cls => `<a class="button ${cls}" href="https://www.chess.com/play/online" target="_blank" rel="noopener">Play a 15+10 game</a>`;

function homePage(live) {
  refreshPage = homePage;
  const session = plan.sessionFor(progress.session, today());
  const done = plan.spentAll(session) >= plan.TOTAL;
  const lines = due(), open = mistakes(), fresh = newLine();
  const stop = plan.shouldStop(loadedGames(), today());
  const left = Math.max(1, Math.round((plan.TOTAL - plan.spentAll(session)) / 60000));
  const weak = plan.weakest(progress.cards, allLines());
  const slips = slipsIn(loadedGames().slice(0, 30)).slice(0, 3);
  const streak = core.liveStreak(progress.streak, today());
  const facts = [lines.length ? `${plural(lines.length, 'line')} due` : fresh ? '1 new line' : 'No lines due', open.length ? plural(open.length, 'mistake') : '', `${left} min`].filter(Boolean).join(', ');
  page(`${stop ? `<p class="stop"><b>Two rapid losses in a row today.</b> Stop playing for now and come back tomorrow.</p>` : ''}
    ${done ? `<section class="done">${h1('All done today')}
        <p>${streak > 1 ? `${streak} days in a row. ` : ''}${lines.length ? `${plural(lines.length, 'line')} still due, first in line tomorrow.` : 'No lines left to review.'}</p>
        ${stop ? '' : playLink('primary wide')}<a class="button wide" href="#/warmup">More warm-up puzzles</a></section>`
      : `${h1('Train', 'hidden')}<a class="button primary train-now" href="#/train"><b>Train now</b><span>${facts}</span></a>`}
    <div class="columns"><section><h2>Weakest lines</h2>
      ${weak.length ? `<ul class="rows">${weak.map(({ line, key, card }) => row({ href: `#/drill/${key}`, title: esc(line.name), detail: `${esc(line.opening)}, ${colour(line.side)}`, end: card.missed ? `missed ${card.missed} of ${card.seen}` : 'missed last time' })).join('')}</ul>`
        : '<p class="empty">Nothing yet. Lines you slip up in will be listed here.</p>'}</section>
    <section><h2>Where your games left your lines</h2>
      ${slips.length ? `<ul class="rows">${slips.map(slipRow).join('')}</ul>`
        : `<p class="empty">${loadedGames().length ? 'Your recent games stayed in your lines.' : syncLine()}</p>`}</section></div>
    ${checkHtml()}`, live);
}

function linesPage() {
  const status = l => {
    const card = progress.cards[cardKey(l.id, l.side)];
    return !card ? 'new' : card.due <= today() ? 'due' : niceDay(card.due);
  };
  const lineRow = l => row({ href: progress.cards[cardKey(l.id, l.side)] ? `#/drill/${cardKey(l.id, l.side)}` : `#/learn/${l.id}`, title: esc(l.name), end: status(l) });
  const known = o => o.lines.filter(l => progress.cards[cardKey(l.id, l.side)]).length;
  const n = plan.newLeft(progress, today());
  page(`${h1('Lines')}<p class="lead">${n ? `${plural(n, 'new line')} left this week.` : 'No new lines left this week. Reviews carry on as normal.'}</p>
    <div class="columns">${OPENINGS.map(o => `<section><h2>${esc(o.name)}</h2><p class="hint">${colour(o.side)}, ${known(o)} of ${o.lines.length} learned</p>
      ${o.id === 'slav' && !plan.slavOpen(progress) ? `<p class="empty">Locked until you reach ${plan.SLAV_RATING} rapid.</p><button class="button" id="unlock">Unlock it now</button>`
        : `<ul class="rows tight">${o.lines.map(lineRow).join('')}</ul>`}</section>`).join('')}
    <section><h2>Added from PGN</h2>
      ${progress.custom.length ? `<ul class="rows tight">${progress.custom.map(l => `<li class="split">${lineRow(l).slice(4, -5)}<button class="quiet" data-delete="${l.id}" aria-label="Delete ${esc(l.name)}">Delete</button></li>`).join('')}</ul>` : '<p class="empty">No lines of your own yet.</p>'}
      <a class="button" href="#/add">Add lines</a></section></div>`);
  const unlock = main.querySelector('#unlock');
  if (unlock) unlock.onclick = () => { progress.settings.slav = true; save(); linesPage(); };
  for (const b of main.querySelectorAll('[data-delete]')) b.onclick = () => {
    const line = findLine(b.dataset.delete);
    if (!confirm(`Delete "${line.name}" and its review history?`)) return;
    progress.custom = progress.custom.filter(l => l !== line);
    for (const k of Object.keys(progress.cards)) if (core.parseKey(k).lineId === line.id) delete progress.cards[k];
    save();
    linesPage();
  };
}

function addPage() {
  page(`<a class="back" href="#/lines">Lines</a>${h1('Add lines from PGN')}
    <form id="add"><label>Name<input name="name" required maxlength="80"></label>
      <fieldset class="segment"><legend>I play</legend><label><input type="radio" name="side" value="w" checked><span>White</span></label><label><input type="radio" name="side" value="b"><span>Black</span></label></fieldset>
      <label>PGN<textarea name="pgn" rows="8" required spellcheck="false" autocapitalize="off" placeholder="1. d4 d5 2. Bf4 {Outside the chain}"></textarea></label>
      <p class="hint">Comments become the reason for a move. Each variation becomes its own line.</p>
      <p class="error" role="alert"></p><button class="button primary wide">Add lines</button></form>`);
  const form = main.querySelector('form');
  form.onsubmit = e => {
    e.preventDefault();
    let n = 0;
    try {
      progress.custom.push(...core.linesFromPgn(form.pgn.value, form.elements.name.value.trim(), form.side.value, () => `my-${Date.now().toString(36)}-${n++}`));
      save();
      location.hash = '#/lines';
    } catch (err) {
      form.querySelector('.error').textContent = err.message;
    }
  };
}

function gamesPage(live) {
  refreshPage = gamesPage;
  const list = loadedGames();
  const { checked } = compare(list), slips = slipsIn(list);
  const rates = core.winRates(list);
  const found = Object.values(analysis.games).sort((a, b) => b.end - a.end);
  const flagged = found.filter(g => g.mistakes.length), here = new Set(list.map(gameId));
  const table = side => {
    const rows = rates.filter(r => r.side === side);
    return rows.length ? `<table><caption>As ${colour(side)}</caption><thead><tr><th scope="col">Opening</th><th scope="col">Games</th><th scope="col">W / D / L</th><th scope="col">Won</th></tr></thead>
      <tbody>${rows.map(r => `<tr><th scope="row">${esc(r.opening)}</th><td>${r.games}</td><td>${r.win} / ${r.draw} / ${r.loss}</td><td><b>${r.rate}%</b></td></tr>`).join('')}</tbody></table>` : '';
  };
  const gameRow = (g, detail) => row({ href: `#/review/${gameId(g)}`, title: esc(g.opponent), detail, end: `${g.result}${reviews[gameId(g)]?.you ? `, ${reviews[gameId(g)].you.toFixed(1)}` : ''}` });
  const outcome = d => d.by === 'you' ? `You left at ${moveNo(d.ply)}${d.played}, your line plays ${d.expected.join(' or ')}`
    : d.by === 'opponent' ? `Opponent left at ${moveNo(d.ply)}${d.played}` : 'Stayed in your lines';
  page(`<div class="title">${h1('Games')}<button class="button" data-sync ${sync.busy || !progress.settings.user ? 'disabled' : ''}>Sync now</button></div>
    <p role="status" id="status">${list.length ? `${plural(list.length, 'game')} from the last 3 months. ` : games?.synced && !sync.busy ? 'No standard games in the last 3 months. ' : ''}${syncLine()}</p>
    ${checkHtml()}
    ${list.length ? `<div class="columns"><section><h2>Review a game</h2>
      <ul class="rows tight">${list.slice(0, 5).map(g => gameRow(g, `${niceTime(g.end)}, ${colour(g.side)}, ${esc(g.opening)}`)).join('')}</ul>
      <h2>Your mistakes</h2>
      ${flagged.length ? flagged.slice(0, 20).map(g => `<h3><a href="${here.has(gameId(g)) ? `#/review/${gameId(g)}` : esc(g.url)}">${niceTime(g.end)}, ${esc(g.opponent)}</a></h3>
        <ul class="rows tight">${g.mistakes.map(m => row({ href: `#/mistake/${m.id}`, title: `${moveNo(m.ply)}${esc(m.played)}`, detail: TYPES[m.type], end: progress.puzzles[m.id] ? niceDay(progress.puzzles[m.id].due) : 'new' })).join('')}</ul>`).join('')
        : `<p class="empty">${found.length ? 'No clear mistakes found so far.' : list.some(g => g.class === 'rapid') ? 'Rapid games are checked one at a time. Results appear here.' : 'No rapid games to check.'}</p>`}</section>
    <section><h2>Where you left your lines</h2>
      ${slips.length ? `<ul class="rows">${slips.slice(0, 8).map(slipRow).join('')}</ul>` : '<p class="empty">You never left first.</p>'}
      <h2>Results by opening</h2>${table('w')}${table('b')}
      <details><summary>Every game</summary><ul class="rows tight">${checked.slice(0, 100).map(({ game: g, dev }) => gameRow(g, esc(outcome(dev)))).join('')}</ul>
      ${checked.length > 100 ? `<p class="hint">The newest 100 of ${checked.length}.</p>` : ''}</details></section></div>`
      : `<p class="empty">${progress.settings.user ? 'No games here yet.' : ''}</p><a class="button" href="#/settings">Open settings</a>`}`, live);
}

/* ---------- game review ---------- */

const OLD_CUT = 40; // games fetched before reviews existed were cut here unless they were rapid
const badge = (kind, cls = '') => `<svg class="badge kind ${kind} ${cls}" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><text x="10" y="14">${KINDS[kind].sign}</text></svg>`;
const score = n => (n === null ? 'none' : n.toFixed(1));
// shortcut: only my rating is stored, so it stands in for the opponent's too. Store both if I play uneven pairings.
const player = (name, accuracy, moves, rating) => {
  const elo = playedLike(accuracy, moves, rating);
  return `<div><dt>${name}</dt><dd class="big">${score(accuracy)}</dd><dd>${elo ? `Played like ${elo}` : rating ? 'Too short to rate' : ''}</dd></div>`;
};

// My winning chance through the game. Tap a point to go to that move.
function drawChance(box, r, game, at, pick) {
  const W = box.clientWidth, H = 72, x = i => 5 + (W - 10) * i / r.moves.length, y = c => 5 + (H - 10) * (100 - c) / 100;
  const line = r.chance.map((c, i) => `${x(i).toFixed(1)},${y(c).toFixed(1)}`).join(' ');
  const mine = r.moves.map((m, i) => ({ ...m, i })).filter(({ kind, i }) => (i % 2 ? 'b' : 'w') === game.side && ['brilliant', 'great', 'mistake', 'miss', 'blunder'].includes(kind));
  box.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Your winning chance through the game, ending at ${r.chance.at(-1)}%">
    <polygon points="${x(0)},${H} ${line} ${x(r.moves.length)},${H}"/><line class="goal" x1="0" x2="${W}" y1="${y(50)}" y2="${y(50)}"/><polyline points="${line}"/>
    <line class="cursor" y1="0" y2="${H}" x1="${x(at ?? 0)}" x2="${x(at ?? 0)}" visibility="${at === null ? 'hidden' : 'visible'}"/>
    ${mine.map(m => `<circle class="kind ${m.kind}" r="4" cx="${x(m.i + 1)}" cy="${y(r.chance[m.i + 1])}"/>`).join('')}</svg>`;
  const svg = box.firstChild, cursor = svg.querySelector('.cursor');
  const near = e => Math.min(r.moves.length, Math.max(1, Math.round((e.clientX - svg.getBoundingClientRect().left - 5) / (W - 10) * r.moves.length)));
  svg.onclick = e => pick(near(e));
  const readout = main.querySelector('#readout');
  if (readout) svg.onpointermove = e => {
    const n = near(e);
    for (const a of ['x1', 'x2']) cursor.setAttribute(a, x(n));
    cursor.setAttribute('visibility', 'visible');
    readout.textContent = `${moveNo(n - 1)}${game.moves.split(' ')[n - 1]}: ${r.chance[n]}%`;
  };
}

function reviewPage(id, at) {
  const game = loadedGames().find(g => gameId(g) === id);
  if (!game) return notFound();
  if (reviews[id] && at) return stepPage(id, game, Number(at));
  const show = live => {
    const r = reviews[id], sans = game.moves.split(' ');
    const cut = !r && game.class !== 'rapid' && sans.length === OLD_CUT;
    if (!r && !cut && review.wanted !== id && review.failed !== id) askReview(id);
    const mine = i => (i % 2 ? 'b' : 'w') === game.side;
    const count = (kind, me) => r.moves.filter((m, i) => m.kind === kind && mine(i) === me).length;
    const key = r?.moves.map((m, i) => ({ ...m, i })).filter(m => mine(m.i) && ['brilliant', 'great', 'mistake', 'miss', 'blunder'].includes(m.kind));
    page(`<a class="back" href="#/games">Games</a>${h1(game.opponent)}
      <p class="lead">${{ win: 'You won', loss: 'You lost', draw: 'Draw' }[game.result]} as ${colour(game.side)}, ${niceTime(game.end)}. ${esc(game.opening)}.</p>
      ${cut ? `<p>Only the first 20 moves of this game were saved. ${game.url && progress.settings.user ? 'Sync to load the rest.' : 'Upload the PGN again in Settings to load the rest.'}</p>${progress.settings.user ? `<button class="button primary" data-sync ${sync.busy ? 'disabled' : ''}>Sync now</button><p>${syncLine()}</p>` : ''}`
        : review.failed === id ? '<p class="error">The engine stopped before the review was done.</p><button class="button primary" id="again">Try again</button>'
        : !r ? `<div class="check-row"><label><span>Reviewing ${plural(Math.ceil(sans.length / 2), 'move')}</span><progress id="reviewing" max="1" value="${review.part}"></progress></label></div>`
        : `<dl class="facts">${player('Your accuracy', r.you, sans.filter((_, i) => mine(i)).length, game.rating)}${player(esc(game.opponent), r.them, sans.filter((_, i) => !mine(i)).length, game.rating)}</dl>
      <section><h2>Your winning chance</h2><p class="hint" id="readout">Tap the graph to go to a move.</p><div class="graph"></div></section>
      <a class="button primary wide" href="#/review/${id}/1">Step through the game</a>
      <div class="columns"><section><h2>Key moves</h2>
        ${key.length ? `<ul class="rows tight">${key.map(m => row({ href: `#/review/${id}/${m.i + 1}`, title: `${badge(m.kind, 'inline')} ${moveNo(m.i)}${esc(sans[m.i])}`, end: KINDS[m.kind].name })).join('')}</ul>` : '<p class="empty">No big mistakes and no standout moves.</p>'}</section>
      <section><h2>All moves</h2><table><thead><tr><th scope="col">Verdict</th><th scope="col">You</th><th scope="col">Opponent</th></tr></thead>
        <tbody>${Object.entries(KINDS).map(([k, { name }]) => `<tr><th scope="row">${badge(k, 'inline')} ${name}</th><td>${count(k, true)}</td><td>${count(k, false)}</td></tr>`).join('')}</tbody></table>
        <details><summary>What the verdicts mean</summary><ul class="rules">${Object.entries(KINDS).map(([k, { name, rule }]) => `<li>${badge(k, 'inline')} <b>${name}.</b> ${rule}</li>`).join('')}</ul></details>
        <p class="hint">"Played like" is a rough rating for this one game. It starts from your real rating at the time, for both players, and goes up or down with accuracy. Expect swings of a few hundred points.</p>
        <p class="hint">Judged on this device with Stockfish. Chess.com uses its own private formula, so its numbers differ.${game.url ? ` <a href="${esc(game.url)}" target="_blank" rel="noopener">Open the game</a>` : ''}</p></section></div>`}`, live);
    const again = main.querySelector('#again'), graph = main.querySelector('.graph');
    if (again) again.onclick = () => { askReview(id); show(); };
    if (graph) drawChance(graph, r, game, null, n => { location.hash = `#/review/${id}/${n}`; });
  };
  refreshPage = show;
  show();
}

function stepPage(id, game, start) {
  const r = reviews[id], sans = game.moves.split(' '), flip = game.side === 'b';
  const pos = positions({ moves: sans.map(san => ({ san })) });
  let i = Math.min(sans.length, Math.max(0, Math.trunc(start) || 0));
  const ui = trainScreen({ title: game.opponent, detail: '', back: `#/review/${id}`, onMove(m) {
    const right = r.moves[i - 1].ok.includes(uci(m));
    feedback(right ? 'right' : 'wrong');
    if (!right) {
      ui.board.wrong(m);
      return aside(`Not ${m.san}`, 'Try again, or show the best move.', 'wrong', { label: 'Show best move', go: best });
    }
    const after = new Chess(pos[i - 1].fen);
    after.move(m);
    ui.board.set({ fen: after.fen(), last: [m.from, m.to], flip, right: m.to });
    aside(`Yes, ${m.san}`, `You played ${sans[i - 1]} in the game.`, 'right');
  } });
  const bar = main.querySelector('.steps'), detail = main.querySelector('.train header p');
  bar.classList.add('chance', game.side);
  bar.setAttribute('aria-label', 'Your winning chance');
  const go = n => { i = n; feedback('move'); show(); };
  // The text area for the detours: showing the best move and trying again.
  function aside(head, text, tone, extra) {
    ui.tell(head, text, tone);
    ui.buttons({ label: 'Back to the game', key: 'back', go: show }, extra);
  }
  function best() {
    const chess = new Chess(pos[i - 1].fen), m = chess.move(r.moves[i - 1].best);
    ui.board.set({ fen: chess.fen(), last: [m.from, m.to], flip, right: m.to });
    aside(`${m.san} was best`, r.moves[i - 1].line ?? '', 'right');
  }
  function retry() {
    ui.board.set({ ...pos[i - 1], flip, movable: game.side });
    aside('Find a better move', `You played ${sans[i - 1]} here.`, '', { label: 'Show best move', go: best });
  }
  function show() {
    const m = r.moves[i - 1], mine = i % 2 ? !flip : flip;
    ui.board.set({ ...pos[i], flip, tag: m && [pos[i].last[1], badge(m.kind)] });
    ui.step(r.chance[i], 100);
    detail.textContent = `${i ? `Move ${(i + 1) >> 1} of ${(sans.length + 1) >> 1}` : 'Start'}, your chance ${r.chance[i]}%`;
    ui.html(`<div class="graph"></div><h2>${m ? `${badge(m.kind, 'inline')} ${esc(title(r, game, i - 1))}` : 'Start of the game'}</h2>${m ? `<p>${esc(m.why)}</p>` : ''}
      ${m && isError(m.kind) ? `<div class="pair">${mine ? '<button class="button" id="retry">Try again</button>' : ''}<button class="button" id="best">Show best move</button></div>` : ''}`);
    drawChance(main.querySelector('.graph'), r, game, i, go);
    for (const [sel, fn] of [['#retry', retry], ['#best', best]]) { const b = main.querySelector(sel); if (b) b.onclick = fn; }
    ui.buttons(i > 0 && { label: 'Back', key: 'back', go: () => go(i - 1) }, i < sans.length ? { label: 'Next', go: () => go(i + 1) } : { label: 'Done', go: `#/review/${id}` });
  }
  show();
}

/* ---------- progress ---------- */

function progressPage(live) {
  refreshPage = progressPage;
  const now = hungAverage(analysis), before = hungAverage(analysis, 10);
  const trend = now && before ? now.value - before.value : null;
  page(`${h1('Progress')}
    <section class="hero"><p>Pieces hung per rapid game</p>
      ${now ? `<strong>${now.value.toFixed(1)}</strong><p>${now.games < 10 ? `Average of the ${now.games} checked so far.` : 'Average of the last 10 games.'}
        ${trend === null ? '' : Math.abs(trend) < 0.05 ? 'The same as before that.' : `${trend < 0 ? 'Down' : 'Up'} from ${before.value.toFixed(1)} in the ${before.games} before.`}</p>`
        : `<p class="empty">${progress.settings.user ? 'No rapid games checked yet.' : syncLine()}</p>`}</section>
    ${now ? `<p class="week">${weekSummary(analysis)}</p>` : ''}
    ${checkHtml()}
    <section><h2>Rapid rating</h2><div id="chart"></div></section>
    <dl class="facts"><div><dt>Streak</dt><dd>${plural(core.liveStreak(progress.streak, today()), 'day')}</dd></div>
      <div><dt>Warm-up level</dt><dd>${progress.warm.rating}</dd></div>
      <div><dt>Lines learned</dt><dd>${allLines().filter(l => progress.cards[cardKey(l.id, l.side)]).length} of ${allLines().length}</dd></div></dl>`, live);
  drawRating(main.querySelector('#chart'));
}

function drawRating(box) {
  const data = progress.history;
  if (data.length < 2) { box.innerHTML = '<p class="empty">Play two rapid games to see a line here.</p>'; return; }
  const W = box.clientWidth, H = 240, L = 4, R = 44, T = 14, B = 26;
  const t0 = data[0][0], t1 = data.at(-1)[0];
  const lo = Math.floor((Math.min(...data.map(d => d[1])) - 40) / 100) * 100, hi = Math.max(1450, ...data.map(d => d[1] + 40));
  // One step per game: several games in an evening would otherwise pile up on one spot.
  const spot = new Map(data.map((d, i) => [d[0], i])), x = t => L + (W - L - R) * spot.get(t) / (data.length - 1), y = r => T + (H - T - B) * (hi - r) / (hi - lo);
  const last = data.at(-1), when = d => `${niceTime(d[0])}: ${d[1]}`;
  box.innerHTML = `<p class="readout" aria-live="off">${when(last)}</p>
    <svg width="${W}" height="${H}" role="img" aria-label="Rapid rating from ${data[0][1]} on ${niceTime(t0)} to ${last[1]} on ${niceTime(t1)}">
      ${[1000, 1200, 1400].map(r => `<line class="goal" x1="${L}" x2="${W - R}" y1="${y(r)}" y2="${y(r)}"/><text x="${W - R + 6}" y="${y(r) + 4}">${r}</text>`).join('')}
      <line class="axis" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/>
      <text x="${L}" y="${H - 8}">${niceTime(t0)}</text><text x="${W - R}" y="${H - 8}" text-anchor="end">${niceTime(t1)}</text>
      <polyline points="${data.map(d => `${x(d[0]).toFixed(1)},${y(d[1]).toFixed(1)}`).join(' ')}"/>
      <line class="cursor" y1="${T}" y2="${H - B}" visibility="hidden"/><circle r="5" cx="${x(last[0])}" cy="${y(last[1])}"/></svg>
    <details><summary>As a table</summary><table><thead><tr><th scope="col">Date</th><th scope="col">Rating</th></tr></thead><tbody>${data.toReversed().slice(0, 50).map(d => `<tr><th scope="row">${niceTime(d[0])}</th><td>${d[1]}</td></tr>`).join('')}</tbody></table></details>`;
  const svg = box.querySelector('svg'), dot = svg.querySelector('circle'), cursor = svg.querySelector('.cursor');
  const show = (d, on) => {
    box.querySelector('.readout').textContent = when(d);
    dot.setAttribute('cx', x(d[0])); dot.setAttribute('cy', y(d[1]));
    cursor.setAttribute('x1', x(d[0])); cursor.setAttribute('x2', x(d[0]));
    cursor.setAttribute('visibility', on ? 'visible' : 'hidden');
  };
  svg.onpointermove = e => {
    const px = e.clientX - svg.getBoundingClientRect().left;
    show(data.reduce((a, b) => (Math.abs(x(b[0]) - px) < Math.abs(x(a[0]) - px) ? b : a)), true);
  };
  svg.onpointerleave = () => show(last, false);
}

/* ---------- settings ---------- */

function settingsPage() {
  const toggle = (id, label, on) => `<label class="check"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span>${label}</span></label>`;
  page(`${h1('Settings')}
    <div class="columns"><section><h2>Chess.com</h2><form id="user"><label>Username<input name="user" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="50" value="${esc(progress.settings.user)}"></label>
      <button class="button primary">Save and sync</button></form>
      <p class="hint">New games are fetched when you open the app, at most once an hour.</p>
      <label class="button file">Upload games as PGN<input type="file" id="pgn" accept=".pgn,.txt,application/x-chess-pgn,text/plain"></label>
      <p id="status" role="status"></p></section>
    <section><h2>Training</h2>
      ${toggle('sound', 'Sound', progress.settings.sound)}
      ${toggle('slav', `Learn the Slav before ${plan.SLAV_RATING} rapid`, progress.settings.slav)}
      ${toggle('auto', 'Check new rapid games for mistakes', !progress.settings.paused)}
      <h2>Backup</h2><p class="hint">Progress lives only in this browser.</p>
      <div class="pair"><button class="button" id="export">Export progress</button>
      <label class="button file">Import progress<input type="file" id="import" accept=".json,application/json"></label></div>
      <p id="backup" role="status"></p></section></div>`);
  const tell = (id, text, bad = false) => { const p = main.querySelector(id); if (p) { p.textContent = text; p.className = bad ? 'error' : ''; } };
  const form = main.querySelector('#user');
  form.onsubmit = e => {
    e.preventDefault();
    const user = form.user.value.trim();
    if (user && !/^[\w-]{1,50}$/.test(user)) return tell('#status', 'Usernames use only letters, numbers, - and _.', true);
    progress.settings.user = user;
    save();
    if (!user) return tell('#status', 'Username removed. Syncing is off.');
    location.hash = '#/games';
    syncGames();
  };
  for (const [id, set] of [['sound', v => { progress.settings.sound = v; if (v) feedback('right'); }], ['slav', v => { progress.settings.slav = v; }], ['auto', v => { progress.settings.paused = !v; checkGames(); }]]) {
    main.querySelector(`#${id}`).onchange = e => { set(e.target.checked); save(); };
  }
  main.querySelector('#pgn').onchange = async e => {
    const [file] = e.target.files;
    e.target.value = '';
    const user = form.user.value.trim();
    if (!file) return;
    if (!user) { tell('#status', 'Enter your username first, so I know which side you played.', true); return form.user.focus(); }
    tell('#status', 'Reading file...');
    try {
      const { games: list, skipped } = core.gamesFromPgn(await file.text(), user);
      if (!list.length) return tell('#status', `No standard games by "${user}" in that file. Check the username matches the one in the PGN.`, true);
      games = { ...games, pgn: list };
      store(GAMES, games);
      keepRatings();
      checkGames();
      tell('#status', `${plural(list.length, 'game')} read from ${file.name}.${skipped ? ` ${skipped} skipped: other players, variants or unreadable.` : ''}`);
    } catch {
      tell('#status', 'That file could not be read as PGN.', true);
    }
  };
  main.querySelector('#export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...progress, analysis }, null, 2)], { type: 'application/json' }));
    a.download = `linewright-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };
  main.querySelector('#import').onchange = async e => {
    const [file] = e.target.files;
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const next = core.readProgress(data);
      if (!confirm('Replace the progress in this browser with the backup?')) return;
      progress = next;
      if (data.analysis) { analysis = readAnalysis(data.analysis); store(ANALYSIS, analysis); }
      save();
      settingsPage();
      tell('#backup', `Restored ${plural(Object.keys(next.cards).length, 'review card')} and ${plural(next.custom.length, 'added line')}.`);
    } catch {
      tell('#backup', 'That is not a Linewright backup file. Nothing was changed.', true);
    }
  };
}

/* ---------- training screen ---------- */

let timer;
const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
let active = null; // the session item in progress: { kind, since }

function finishItem() {
  if (!active) return;
  progress.session = plan.spend(plan.sessionFor(progress.session, today()), active.kind, performance.now() - active.since);
  active.since = performance.now();
}

function positions(line) {
  const chess = new Chess();
  return [{ fen: chess.fen(), last: null }, ...line.moves.map(m => {
    const { from, to } = chess.move(m.san);
    return { fen: chess.fen(), last: [from, to] };
  })];
}
const reason = m => m.why || 'No note for this move.';

function trainScreen({ title, detail, back, study, onMove }) {
  refreshPage = null;
  page(`<div class="train"><header><a class="back" href="${active ? '#/' : back}">Leave</a><div>${h1(title)}<p>${esc(detail)}</p></div>${study ? `<a class="back" href="${study}">Study</a>` : ''}</header>
    <progress class="steps" max="1" value="0" aria-label="Progress in this item"></progress>
    <div id="board"></div><div id="say" aria-live="polite"></div><div class="actions"></div>
    <p class="keys">Space: main button. H: show me. Left arrow: back. Esc: leave.</p></div>`);
  document.body.classList.add('training');
  const talk = main.querySelector('#say'), actions = main.querySelector('.actions'), bar = main.querySelector('.steps');
  return {
    board: createBoard(main.querySelector('#board'), onMove),
    step(n, of) { bar.value = of ? n / of : 0; },
    tell(head, text = '', tone = '') { talk.innerHTML = `<h2 class="${tone}">${esc(head)}</h2><p>${esc(text)}</p>`; talk.scrollTop = 0; },
    html(html) { talk.innerHTML = html; talk.scrollTop = 0; },
    // Two fixed slots, so nothing moves under the thumb. Each is { label, go, key } or nothing.
    buttons(left, right) {
      const slot = (b, primary) => {
        if (!b) return document.createElement('span');
        const n = document.createElement(typeof b.go === 'string' ? 'a' : 'button');
        n.className = `button${primary ? ' primary' : ''}`;
        n.textContent = b.label;
        if (b.key) n.dataset.key = b.key;
        if (typeof b.go === 'string') n.href = b.go; else n.onclick = b.go;
        return n;
      };
      actions.replaceChildren(slot(left), slot(right, true));
    },
  };
}
const nextButton = other => (active ? { label: 'Next', go: trainPage } : other);

document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, dialog')) return;
  const press = sel => { const b = main.querySelector(sel); if (b) { e.preventDefault(); b.click(); } };
  if (!document.body.classList.contains('training')) {
    if (e.key === 't') press('.train-now');
    return;
  }
  if (e.key === 'Escape') return press('.train .back');
  if (e.key === 'h') return press('[data-key=hint]');
  if (e.target.closest('.board, .actions')) return; // these use the arrows, Space and Enter themselves
  if (e.key === ' ') press('.actions .primary');
  if (e.key === 'ArrowLeft') press('[data-key=back]');
  if (e.key === 'ArrowRight') press('.actions .primary');
});

function learnPage(id) {
  const line = findLine(id);
  if (!line) return notFound();
  const { side } = line, flip = side === 'b', pos = positions(line);
  let i = 0;
  const mine = () => (i % 2 ? 'b' : 'w') === side;
  const next = () => { feedback('move'); i++; show(); };
  const ui = trainScreen({ title: line.name, detail: `${line.opening}, new line`, back: '#/lines', onMove(m) {
    if (m.san === line.moves[i].san) return next();
    show();
    ui.board.wrong(m);
    feedback('wrong');
    ui.tell(`This line plays ${line.moves[i].san}`, reason(line.moves[i]), 'wrong');
  } });
  function show() {
    const back = i > 0 && { label: 'Back', key: 'back', go: () => { i--; show(); } };
    ui.step(i, line.moves.length);
    if (i === line.moves.length) {
      const key = cardKey(id, side);
      progress.cards[key] ??= core.newCard(today());
      finishItem();
      save();
      ui.board.set({ ...pos[i], flip });
      ui.tell('Your plan', line.plan ?? 'Line learned. Now play it from memory.');
      return ui.buttons(back, { label: 'Drill it now', go: active ? () => drillPage(key) : `#/drill/${key}` });
    }
    const m = line.moves[i];
    if (mine()) {
      ui.board.set({ ...pos[i], flip, movable: side, hint: pos[i + 1].last });
      ui.tell(`Play ${m.san}`, reason(m));
      ui.buttons(back, { label: 'Play it', go: next });
    } else {
      ui.board.set({ ...pos[i + 1], flip });
      ui.tell(`${colour(flip ? 'w' : 'b')} plays ${m.san}`, reason(m));
      ui.buttons(back, { label: 'Next', go: next });
    }
  }
  show();
}

function drillPage(key) {
  const { lineId, side, start } = core.parseKey(key);
  const line = findLine(lineId);
  if (!line || !/^[wb]$/.test(side) || !(start >= 0 && start < line.moves.length)) return notFound();
  const pos = positions(line), flip = side === 'b';
  const drill = new core.Drill(line, side, start);
  const book = core.buildBook(allLines().filter(l => l.side === side));
  let note = null;

  const ui = trainScreen({ title: line.name, detail: `${line.opening}${start ? `, from move ${(start >> 1) + 1}` : ''}`, back: '#/', study: active || line.side !== side ? '' : `#/learn/${lineId}`, onMove(m) {
    const want = drill.move, ply = drill.ply;
    if (m.san !== want.san && !drill.revealed && book.get(core.posKey(pos[ply].fen))?.some(x => x.san === m.san)) {
      show();
      return ui.tell('That is another of your lines', `${m.san} is fine there. Find the move for this one.`);
    }
    if (!drill.attempt(m.san)) {
      feedback('wrong');
      show();
      ui.board.wrong(m);
      return ui.tell(`Not ${m.san}. Play ${want.san}`, reason(want), 'wrong');
    }
    note = want;
    feedback('right');
    ui.board.set({ ...pos[ply + 1], flip, right: m.to });
    ui.tell(want.san, reason(want), 'right');
    hint(true);
    later(show, drill.mine || drill.done ? 900 : 0);
  } });
  const hint = off => ui.buttons({ label: 'Show me', key: 'hint', go: () => { if (!off && !drill.revealed) { drill.reveal(); show(); } } });

  function show() {
    if (drill.done) return finish();
    ui.step(drill.repeating ? 1 : drill.ply - start, drill.repeating ? 1 : line.moves.length - start);
    if (!drill.mine) {
      if (!note) { ui.board.set({ ...pos[drill.ply], flip }); ui.tell(`You are ${colour(side)}`); hint(true); }
      return later(() => { drill.advance(); feedback('move'); show(); }, 500);
    }
    const want = drill.move;
    ui.board.set({ ...pos[drill.ply], flip, movable: side, hint: drill.revealed ? pos[drill.ply + 1].last : null });
    hint();
    if (drill.revealed) return ui.tell(`Play ${want.san}`, reason(want), 'wrong');
    if (drill.repeating) return ui.tell('Try this one again', 'You missed it a moment ago.');
    ui.tell(`Move ${(drill.ply >> 1) + 1}`, note ? `${note.san}: ${reason(note)}` : `You are ${colour(side)}.`);
  }

  function finish() {
    const clean = !drill.missed.size, t = today();
    const card = progress.cards[key] = core.review(progress.cards[key] ?? (start ? undefined : core.newCard(t)), clean, t);
    progress.streak = core.bumpStreak(progress.streak, t);
    finishItem();
    save();
    ui.step(1, 1);
    ui.board.set({ ...pos.at(-1), flip });
    ui.html(`<h2 class="${clean ? 'right' : ''}">${clean ? 'Clean run' : `${plural(drill.missed.size, 'move')} to remember`}</h2>
      ${clean ? '' : `<ul class="missed">${[...drill.missed].map(p => `<li><b>${moveNo(p)}${esc(line.moves[p].san)}</b> ${esc(reason(line.moves[p]))}</li>`).join('')}</ul>`}
      ${line.plan ? `<p>${esc(line.plan)}</p>` : ''}<p class="hint">Next review ${niceDay(card.due)}.</p>`);
    const next = due().find(k => k !== key);
    ui.buttons({ label: 'Again', go: () => drillPage(key) }, nextButton(next ? { label: 'Next due line', go: `#/drill/${next}` } : { label: 'Done', go: '#/' }));
  }
  show();
}

/* ---------- puzzles ---------- */

const THEMES = ['Hanging piece', 'Fork', 'Pin', 'Skewer', 'Discovered attack', 'Mate in 1', 'Mate in 2', 'Mate in 3'];
let puzzles = null;
const uci = m => m.from + m.to + (m.promotion ?? '');

/* One puzzle. `moves` is the solution in UCI, mine first. `good(uci)` says if another first move is also right. */
function puzzleScreen({ title, detail, fen, lead, moves, good = () => false, ask, done }) {
  const chess = new Chess(fen);
  let last = null;
  const push = u => { const m = chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); last = [m.from, m.to]; return m; };
  const side = lead ? (chess.turn() === 'w' ? 'b' : 'w') : chess.turn();
  const answer = () => new Chess(chess.fen()).move({ from: moves[i].slice(0, 2), to: moves[i].slice(2, 4), promotion: moves[i][4] }).san;
  const flip = side === 'b';
  let i = 0, failed = false, revealed = false;
  const ui = trainScreen({ title, detail, back: '#/', onMove(m) {
    const mates = m.san.endsWith('#');
    if (uci(m) !== moves[i] && !mates && !(i === 0 && good(uci(m)))) {
      feedback('wrong');
      failed = revealed = true;
      show();
      ui.board.wrong(m);
      return ui.tell(`Not ${m.san}. Play ${answer()}`, '', 'wrong');
    }
    push(uci(m));
    feedback('right');
    i = mates || uci(m) !== moves[i] ? moves.length : i + 1;
    revealed = false;
    ui.board.set({ fen: chess.fen(), last, flip, right: m.to });
    ui.tell(m.san, '', 'right');
    hint(true);
    if (i >= moves.length) return later(end, 500);
    later(() => { push(moves[i++]); feedback('move'); show(); }, 600);
  } });
  const hint = off => ui.buttons({ label: 'Show me', key: 'hint', go: () => { if (!off && !revealed) { failed = revealed = true; show(); } } });
  function show() {
    const m = moves[i];
    ui.step(i, moves.length);
    ui.board.set({ fen: chess.fen(), last, flip, movable: side, hint: revealed ? [m.slice(0, 2), m.slice(2, 4)] : null });
    hint();
    if (revealed) ui.tell(`Play ${answer()}`, '', 'wrong'); else ui.tell(i ? 'Keep going' : `${colour(side)} to move`, i ? '' : ask);
  }
  function end() {
    ui.step(1, 1);
    ui.html(`<h2 class="${failed ? '' : 'right'}">${failed ? 'Seen it now' : 'Solved'}</h2>${done(!failed)}`);
    ui.buttons(null, nextButton(null) ?? { label: 'Next puzzle', go: route });
  }
  if (lead) {
    ui.board.set({ fen, flip });
    ui.tell(`${colour(side)} to move`, ask);
    hint(true);
    later(() => { push(lead); feedback('move'); show(); }, 500);
  } else show();
  return ui;
}

function mistakePage(id) {
  const m = mistakes().find(x => x.id === id) ?? Object.values(analysis.games).flatMap(g => g.mistakes.map(x => ({ ...x, game: g }))).find(x => x.id === id);
  if (!m) return notFound();
  const ui = puzzleScreen({
    title: `${niceTime(m.game.end)}, ${m.game.opponent}`, detail: `Your game, move ${(m.ply >> 1) + 1}`,
    fen: m.fen, moves: [m.accept[0]], good: u => m.accept.includes(u),
    ask: 'You went wrong here. Find a better move.',
    done(clean) {
      const t = today();
      progress.puzzles[id] = core.review(progress.puzzles[id], clean, t);
      progress.streak = core.bumpStreak(progress.streak, t);
      finishItem();
      save();
      return `<p>You played <b>${esc(m.played)}</b>. ${esc(m.why)}</p>
        <p class="hint">${TYPES[m.type]}. Next review ${niceDay(progress.puzzles[id].due)}.${m.game.url ? ` <a href="${esc(m.game.url)}" target="_blank" rel="noopener">Open the game</a>` : ''}</p>`;
    },
  });
  // Outside a session, go back to the list rather than repeat the same puzzle.
  if (!active) { const show = ui.buttons; ui.buttons = (l, r) => show(l, r && { label: 'Done', go: '#/games' }); }
}

async function warmupPage() {
  if (!puzzles) {
    page(`${h1('Loading puzzles')}<p class="lead">About 2,000 positions, kept for offline use.</p>`);
    try {
      const res = await fetch('data/puzzles.json');
      if (!res.ok) throw new Error(res.status);
      puzzles = await res.json();
    } catch {
      page(`${h1('Puzzles did not load')}<p class="lead">Connect once so they can be saved for offline use.</p><button class="button primary" id="retry">Try again</button>`);
      main.querySelector('#retry').onclick = route;
      return;
    }
    if (!/^#\/(warmup|train)/.test(location.hash)) return; // left while loading
  }
  const [id, fen, all, , theme] = plan.pickWarmup(puzzles, progress.warm);
  const [lead, ...moves] = all.split(' ');
  puzzleScreen({
    title: 'Warm-up', detail: `Level ${progress.warm.rating}`, fen, lead, moves,
    ask: theme > 4 ? 'Find the checkmate.' : 'Find the move that wins material.',
    done(clean) {
      const was = progress.warm.rating;
      progress.warm = { rating: plan.warmStep(was, clean), seen: [...progress.warm.seen, id].slice(-1800) };
      progress.streak = core.bumpStreak(progress.streak, today());
      finishItem();
      save();
      return `<p>${THEMES[theme]}. Level ${was} to ${progress.warm.rating}.</p><p class="hint"><a href="https://lichess.org/training/${id}" target="_blank" rel="noopener">See it on Lichess</a></p>`;
    },
  });
}

/* ---------- the session ---------- */

function trainPage() {
  clearTimeout(timer);
  const session = plan.sessionFor(progress.session, today());
  const [line] = due(), fresh = newLine(), [mistake] = mistakes();
  const kind = plan.nextStep(session, { lines: line || fresh, blunders: mistake });
  if (kind === 'done') return sessionDone();
  active = { kind, since: performance.now() };
  if (kind === 'lines') return line ? drillPage(line) : learnPage(fresh.id);
  if (kind === 'blunders') return mistakePage(mistake.id);
  return warmupPage();
}
function sessionDone() {
  active = null;
  document.body.classList.remove('training');
  const stop = plan.shouldStop(loadedGames(), today());
  page(`<section class="done">${h1('Session done')}
    <p>${stop ? 'You have lost two rapid games in a row today, so leave it there and play tomorrow.' : 'Now use it. Before every move, check what your opponent can take.'}</p>
    ${stop ? '' : playLink('primary wide')}<a class="button wide" href="#/">Home</a></section>`);
}

/* ---------- routing ---------- */

const notFound = () => page(`${h1('Not here any more')}<p class="lead">That line, puzzle or game was removed.</p><a class="button primary" href="#/">Home</a>`);

const routes = { '': homePage, train: trainPage, lines: linesPage, add: addPage, learn: learnPage, drill: drillPage, mistake: mistakePage, review: reviewPage, warmup: warmupPage, games: gamesPage, progress: progressPage, settings: settingsPage };
function route() {
  clearTimeout(timer);
  active = null;
  refreshPage = null;
  document.body.classList.remove('training');
  const [, name = '', ...args] = location.hash.split('/');
  (routes[name] ?? notFound)(...args.map(decodeURIComponent));
  const tab = { add: 'lines', review: 'games' }[name] ?? name;
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash === `#/${tab}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}

load();
save();
route();
sessionStorage.removeItem('refetched');
addEventListener('hashchange', () => { say(''); route(); });
addEventListener('storage', load); // another tab saved progress
navigator.storage?.persist?.();
if (Date.now() - (games?.tried ?? 0) > HOUR) syncGames(); else checkGames();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
