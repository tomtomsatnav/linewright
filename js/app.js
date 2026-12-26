import { Chess } from '../vendor/chess.js';
import { OPENINGS } from './openings.js';
import { createBoard } from './board.js';
import * as core from './core.js';
import { importGames, cachedGames } from './chesscom.js';

const { cardKey, moveNo } = core;
const main = document.querySelector('main');
const notice = document.querySelector('#notice');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const today = () => core.dayOf();
const colour = s => (s === 'w' ? 'White' : 'Black');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/* ---------- storage ---------- */

const PROGRESS = 'linewright.progress', GAMES = 'linewright.games';
let progress, games;

function say(text) {
  notice.textContent = text;
  notice.hidden = !text;
}
function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    say(key === GAMES
      ? 'Your games are loaded but too large to keep in this browser, so they will need importing again next time.'
      : 'Progress could not be saved because browser storage is full or switched off. Export a backup from the Backup tab.');
  }
}
const save = () => store(PROGRESS, progress);

function load() {
  progress = core.emptyProgress();
  games = null;
  let raw;
  try {
    raw = localStorage.getItem(PROGRESS);
    if (raw) progress = core.readProgress(JSON.parse(raw));
  } catch {
    if (raw) localStorage.setItem(PROGRESS + '.unreadable', raw); // keep the original rather than overwrite it
    say('Saved progress could not be read, so this is a fresh start.');
  }
  try { games = JSON.parse(localStorage.getItem(GAMES)); } catch { /* a damaged cache is just re-imported */ }
}

/* ---------- lookups ---------- */

const allLines = () => [...OPENINGS.flatMap(o => o.lines), ...progress.custom];
const findLine = id => allLines().find(l => l.id === id);
const repertoire = () => [...OPENINGS.filter(o => !progress.excluded.includes(o.id)).flatMap(o => o.lines), ...progress.custom];
const due = () => core.dueKeys(progress.cards, today()).filter(k => findLine(core.parseKey(k).lineId));
const niceDay = day => new Date(day + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

function keyLabel(key) {
  const { lineId, side, start } = core.parseKey(key);
  const line = findLine(lineId);
  return { title: line.name, detail: start ? `${line.opening}, from move ${(start >> 1) + 1} as ${colour(side)}` : `${line.opening}, as ${colour(side)}` };
}

/* ---------- pages ---------- */

function page(html) {
  main.innerHTML = html;
  main.querySelector('h1')?.focus();
  scrollTo(0, 0);
}
const h1 = text => `<h1 tabindex="-1">${esc(text)}</h1>`;

function todayPage() {
  const keys = due();
  const streak = core.liveStreak(progress.streak, today());
  const fresh = repertoire().find(l => !progress.cards[cardKey(l.id, l.side)]);
  const nextDue = Object.values(progress.cards).map(c => c.due).sort()[0];
  page(`
    ${h1(keys.length ? `${plural(keys.length, 'line')} due today` : 'Nothing due today')}
    <p class="lead">${streak ? `${streak} day streak.` : 'Finish a drill to start a streak.'}
      ${!keys.length && nextDue ? `Your next review is ${niceDay(nextDue)}.` : ''}</p>
    ${keys.length ? `<a class="button primary wide" href="#/drill/${keys[0]}">Start reviewing</a>
      <ul class="rows">${keys.map(k => { const l = keyLabel(k); return `<li><a href="#/drill/${k}"><b>${esc(l.title)}</b><span>${esc(l.detail)}</span></a></li>`; }).join('')}</ul>` : ''}
    ${fresh ? `<h2>Learn something new</h2>
      <p>${esc(fresh.name)}, from the ${esc(fresh.opening)}.</p>
      <a class="button ${keys.length ? '' : 'primary'} wide" href="#/learn/${fresh.id}:${fresh.side}">Learn this line</a>` : ''}`);
}

function openingsPage() {
  const row = o => {
    const learned = o.lines.filter(l => progress.cards[cardKey(l.id, l.side)]).length;
    return `<li><a href="#/opening/${o.id}"><b>${esc(o.name)}</b><span>${esc(o.blurb)}</span><span>Play as ${colour(o.side)}. ${learned} of ${o.lines.length} lines learned.</span></a></li>`;
  };
  page(`${h1('Openings')}
    <ul class="rows">${OPENINGS.map(row).join('')}
      ${progress.custom.length ? `<li><a href="#/opening/mine"><b>My lines</b><span>${plural(progress.custom.length, 'line')} you added.</span></a></li>` : ''}</ul>
    <a class="button wide" href="#/add">Add lines from PGN</a>`);
}

const sideChoice = {};
function openingPage(id) {
  const mine = id === 'mine';
  const o = mine ? { id, name: 'My lines', blurb: 'Lines you added from PGN.', lines: progress.custom } : OPENINGS.find(x => x.id === id);
  if (!o) return notFound();
  const sideOf = l => sideChoice[id] ?? l.side;
  const status = l => {
    const card = progress.cards[cardKey(l.id, sideOf(l))];
    return !card ? 'New' : card.due <= today() ? 'Due today' : `Next review ${niceDay(card.due)}`;
  };
  page(`<a class="back" href="#/openings">Openings</a>${h1(o.name)}
    <p class="lead">${esc(o.blurb)}</p>
    ${mine ? '' : `<fieldset class="segment"><legend>Play as</legend>${['w', 'b'].map(s =>
      `<label><input type="radio" name="side" value="${s}" ${sideOf(o) === s ? 'checked' : ''}><span>${colour(s)}</span></label>`).join('')}</fieldset>`}
    <ul class="lines">${o.lines.map(l => `<li><div><b>${esc(l.name)}</b><span>${status(l)}${mine ? `, as ${colour(l.side)}` : ''}</span></div>
      <a class="button" href="#/learn/${l.id}:${sideOf(l)}" aria-label="Learn ${esc(l.name)}">Learn</a>
      <a class="button" href="#/drill/${cardKey(l.id, sideOf(l))}" aria-label="Drill ${esc(l.name)}">Drill</a>
      ${mine ? `<button class="quiet" data-delete="${l.id}" aria-label="Delete ${esc(l.name)}">Delete</button>` : ''}</li>`).join('')}</ul>
    ${mine ? '<a class="button wide" href="#/add">Add lines from PGN</a>' : `<label class="check"><input type="checkbox" id="in-rep" ${progress.excluded.includes(id) ? '' : 'checked'}>
      <span>Part of my repertoire. Untick to ignore this opening when checking my games.</span></label>`}`);
  for (const r of main.querySelectorAll('[name=side]')) r.onchange = () => {
    sideChoice[id] = r.value;
    openingPage(id);
    main.querySelector('[name=side]:checked').focus();
  };
  for (const b of main.querySelectorAll('[data-delete]')) b.onclick = () => {
    const line = findLine(b.dataset.delete);
    if (!confirm(`Delete "${line.name}" and its review history?`)) return;
    progress.custom = progress.custom.filter(l => l !== line);
    for (const k of Object.keys(progress.cards)) if (core.parseKey(k).lineId === line.id) delete progress.cards[k];
    save();
    openingPage(id);
  };
  const rep = main.querySelector('#in-rep');
  if (rep) rep.onchange = () => {
    progress.excluded = progress.excluded.filter(x => x !== id).concat(rep.checked ? [] : id);
    save();
  };
}

function addPage() {
  page(`<a class="back" href="#/openings">Openings</a>${h1('Add lines from PGN')}
    <form id="add"><label>Name<input name="name" required maxlength="80" placeholder="Scotch, main line"></label>
      <fieldset class="segment"><legend>I play</legend><label><input type="radio" name="side" value="w" checked><span>White</span></label><label><input type="radio" name="side" value="b"><span>Black</span></label></fieldset>
      <label>PGN<textarea name="pgn" rows="8" required spellcheck="false" autocapitalize="off" placeholder="1. e4 e5 2. Nf3 Nc6 3. d4 {Open the centre}"></textarea></label>
      <p class="hint">Comments become the reason shown for a move. Each variation becomes its own line.</p>
      <p class="error" role="alert"></p><button class="button primary wide">Add to my lines</button></form>`);
  const form = main.querySelector('form');
  form.onsubmit = e => {
    e.preventDefault();
    let n = 0;
    try {
      const added = core.linesFromPgn(form.pgn.value, form.elements.name.value.trim(), form.side.value, () => `my-${Date.now().toString(36)}-${n++}`);
      progress.custom.push(...added);
      save();
      location.hash = '#/opening/mine';
    } catch (err) {
      form.querySelector('.error').textContent = err.message;
    }
  };
}

/* ---------- training ---------- */

let timer;
const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };

function positions(line) {
  const chess = new Chess();
  return [{ fen: chess.fen(), last: null }, ...line.moves.map(m => {
    const { from, to } = chess.move(m.san);
    return { fen: chess.fen(), last: [from, to] };
  })];
}
const reason = m => m.why || 'No note for this move.';

function trainPage(line, side, mode, back) {
  page(`<div class="train"><header><a class="back" href="${back}">Leave</a>${h1(line.name)}<p>${esc(line.opening)}, ${mode}</p></header>
    <div id="board"></div>
    <section class="panel"><div id="say" aria-live="polite"></div><div class="actions"></div></section></div>`);
  document.body.classList.add('training');
  const talk = main.querySelector('#say'), actions = main.querySelector('.actions');
  return {
    tell(title, text = '', tone = '') { talk.innerHTML = `<h2 class="${tone}">${esc(title)}</h2><p>${esc(text)}</p>`; },
    html(html) { talk.innerHTML = html; },
    // Buttons are { label, go } where go is a link or a function.
    buttons(...list) {
      const hadFocus = actions.contains(document.activeElement) ? document.activeElement.textContent : null;
      actions.replaceChildren(...list.filter(Boolean).map(({ label, go, primary }) => {
        const b = document.createElement(typeof go === 'string' ? 'a' : 'button');
        b.className = `button${primary ? ' primary' : ''}`;
        b.textContent = label;
        if (typeof go === 'string') b.href = go; else b.onclick = go;
        return b;
      }));
      if (hadFocus) ([...actions.children].find(b => b.textContent === hadFocus) ?? actions.lastElementChild)?.focus();
    },
  };
}

const backTo = line => `#/opening/${line.id.startsWith('my-') ? 'mine' : OPENINGS.find(o => o.name === line.opening).id}`;

function learnPage(arg) {
  const [id, side] = arg.split(':');
  const line = findLine(id);
  if (!line || !/^[wb]$/.test(side)) return notFound();
  const pos = positions(line);
  const ui = trainPage(line, side, 'learn', backTo(line));
  let i = 0;
  const mine = () => (i % 2 ? 'b' : 'w') === side;
  const next = () => { i++; show(); };
  const board = createBoard(main.querySelector('#board'), m => {
    if (m.san === line.moves[i].san) return next();
    show();
    ui.tell(`This line plays ${line.moves[i].san}`, reason(line.moves[i]), 'wrong');
  });
  function show() {
    const flip = side === 'b';
    const back = i > 0 && { label: 'Back', go: () => { i--; show(); } };
    if (i === line.moves.length) {
      const key = cardKey(id, side);
      if (!progress.cards[key]) { progress.cards[key] = core.newCard(today()); save(); }
      board.set({ ...pos[i], flip });
      ui.tell('Line learned', 'It is in your review queue. Now play it from memory.');
      return ui.buttons(back, { label: 'Drill it now', go: `#/drill/${key}`, primary: true });
    }
    const m = line.moves[i];
    if (mine()) {
      const { last } = pos[i + 1];
      board.set({ ...pos[i], flip, movable: side, hint: last, prefer: m.san });
      ui.tell(`Play ${moveNo(i)} ${m.san}`, reason(m));
      ui.buttons(back, { label: 'Play it for me', go: next });
    } else {
      board.set({ ...pos[i + 1], flip });
      ui.tell(`${colour(side === 'w' ? 'b' : 'w')} plays ${moveNo(i)} ${m.san}`, reason(m));
      ui.buttons(back, { label: 'Next', go: next, primary: true });
    }
  }
  show();
}

function drillPage(key) {
  const { lineId, side, start } = core.parseKey(key);
  const line = findLine(lineId);
  if (!line || !/^[wb]$/.test(side) || !(start >= 0 && start < line.moves.length)) return notFound();
  const pos = positions(line);
  const ui = trainPage(line, side, 'drill', due().includes(key) ? '#/' : backTo(line));
  const drill = new core.Drill(line, side, start);
  const flip = side === 'b';
  const book = core.buildBook(allLines().filter(l => l.side === side));
  let note = null;

  const board = createBoard(main.querySelector('#board'), m => {
    const want = drill.move;
    const other = book.get(core.posKey(pos[drill.ply].fen))?.some(x => x.san === m.san);
    if (m.san !== want.san && other && !drill.revealed) {
      show();
      return ui.tell('Also in your repertoire', `${m.san} belongs to another line. Find the move for ${line.name}.`);
    }
    const ply = drill.ply;
    if (!drill.attempt(m.san)) {
      show();
      return ui.tell(`Not ${m.san}. Play ${want.san}`, reason(want), 'wrong');
    }
    note = want;
    board.set({ ...pos[ply + 1], flip });
    ui.tell(`${want.san} is right`, reason(want), 'right');
    ui.buttons();
    later(show, drill.mine || drill.done ? 700 : 0);
  });

  function show() {
    if (drill.done) return finish();
    if (!drill.mine) {
      if (!note) { board.set({ ...pos[drill.ply], flip }); ui.tell('Watch the first move'); }
      return later(() => { drill.advance(); show(); }, 500);
    }
    const want = drill.move;
    board.set({ ...pos[drill.ply], flip, movable: side, prefer: want.san, hint: drill.revealed ? pos[drill.ply + 1].last : null });
    if (drill.revealed) {
      ui.tell(`Play ${want.san}`, reason(want), 'wrong');
      return ui.buttons();
    }
    ui.tell(drill.repeating ? 'Try this one again' : `Move ${(drill.ply >> 1) + 1}, your turn`,
      drill.repeating ? 'You missed it earlier. What does this line play?' : note ? `${note.san}: ${reason(note)}` : `You are ${colour(side)}.`);
    ui.buttons({ label: 'Show me', go: () => { drill.reveal(); show(); } });
  }

  function finish() {
    const clean = !drill.missed.size;
    const card = progress.cards[key] = core.review(progress.cards[key], clean, today());
    progress.streak = core.bumpStreak(progress.streak, today());
    save();
    board.set({ ...pos.at(-1), flip });
    ui.html(`<h2 class="${clean ? 'right' : ''}">${clean ? 'Clean run' : `${plural(drill.missed.size, 'move')} to remember`}</h2>
      ${clean ? '' : `<ul class="missed">${[...drill.missed].map(p => `<li><b>${moveNo(p)} ${esc(line.moves[p].san)}</b> ${esc(reason(line.moves[p]))}</li>`).join('')}</ul>`}
      <p>Next review ${niceDay(card.due)}. ${progress.streak.count} day streak.</p>`);
    const next = due().find(k => k !== key);
    ui.buttons({ label: 'Drill again', go: () => drillPage(key) },
      next ? { label: 'Next due line', go: `#/drill/${next}`, primary: true } : { label: 'Done', go: '#/', primary: true });
  }
  show();
}

/* ---------- my games ---------- */

const loadedGames = () => (games?.months ? cachedGames(games) : games?.pgn ?? []);

function gamesPage() {
  page(`${h1('My games')}
    <form id="import"><label>Chess.com username<input name="user" required autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="50" value="${esc(games?.user ?? '')}"></label>
      <button class="button primary wide">Import last 3 months</button>
      <p class="hint">Uses Chess.com's public game list. No password needed.</p></form>
    <label class="button wide file">Upload a PGN file instead<input type="file" id="pgn" accept=".pgn,.txt,application/x-chess-pgn,text/plain"></label>
    <p id="status" role="status"></p><div id="results"></div>`);
  const form = main.querySelector('form'), status = main.querySelector('#status'), button = form.querySelector('button');
  const tell = (text, bad = false) => { status.textContent = text; status.className = bad ? 'error' : ''; };

  form.onsubmit = async e => {
    e.preventDefault();
    button.disabled = true;
    try {
      const list = await importGames(form.user.value, {
        cache: games?.months ? games : null,
        save: c => { games = c; store(GAMES, c); },
        progress: text => tell(text + '...'),
      });
      tell(list.length ? `${plural(list.length, 'game')} from the last 3 months.` : 'No standard games in the last 3 months.');
      showResults(list);
    } catch (err) {
      tell(err.message, true);
    } finally {
      button.disabled = false;
    }
  };
  main.querySelector('#pgn').onchange = async e => {
    const [file] = e.target.files;
    e.target.value = '';
    const user = form.user.value.trim();
    if (!file) return;
    if (!user) { tell('Enter your username first, so we know which side you played.', true); return form.user.focus(); }
    tell('Reading file...');
    try {
      const { games: list, skipped } = core.gamesFromPgn(await file.text(), user);
      if (!list.length) return tell(`No standard games by "${user}" in that file. Check the username matches the one in the PGN.`, true);
      games = { user, pgn: list };
      store(GAMES, games);
      tell(`${plural(list.length, 'game')} read from ${file.name}.${skipped ? ` ${skipped} skipped: other players, variants or unreadable.` : ''}`);
      showResults(list);
    } catch {
      tell('That file could not be read as PGN.', true);
    }
  };
  const list = loadedGames();
  if (list.length) { tell(`${plural(list.length, 'saved game')}.`); showResults(list); }
}

function showResults(list) {
  const box = main.querySelector('#results');
  if (!box) return; // the user moved to another page while the import ran
  const { checked, slips } = core.analyse(list, repertoire());
  const rates = core.winRates(list);
  const left = by => checked.filter(c => c.dev.by === by).length;
  const table = side => {
    const rows = rates.filter(r => r.side === side);
    return rows.length ? `<table><caption>As ${colour(side)}</caption><thead><tr><th scope="col">Opening</th><th scope="col">Games</th><th scope="col">W / D / L</th><th scope="col">Win rate</th></tr></thead>
      <tbody>${rows.map(r => `<tr><th scope="row">${esc(r.opening)}</th><td>${r.games}</td><td>${r.win} / ${r.draw} / ${r.loss}</td><td><b>${r.rate}%</b></td></tr>`).join('')}</tbody></table>` : '';
  };
  const outcome = d => d.by === 'you' ? `You left at ${moveNo(d.ply)} ${d.played} (your line: ${d.expected.join(' or ')})`
    : d.by === 'opponent' ? `Opponent left at ${moveNo(d.ply)} ${d.played}` : 'Stayed in your repertoire';
  const SHOW = 100;
  box.innerHTML = !list.length ? '' : `
    <h2>Where you left your repertoire</h2>
    <p>You left first in ${left('you')} of ${plural(checked.length, 'game')}. Your opponent left first in ${left('opponent')}.</p>
    ${slips.length ? `<ul class="lines">${slips.slice(0, 20).map(s => `<li><div><b>Move ${(s.ply >> 1) + 1} as ${colour(s.side)}: ${esc(s.expected.join(' or '))}</b>
      <span>You played ${esc([...s.played].join(', '))}. ${plural(s.count, 'game')}. ${esc(findLine(s.lineId).name)}.</span></div>
      <a class="button" href="#/drill/${s.key}" aria-label="Drill move ${(s.ply >> 1) + 1}, ${esc(findLine(s.lineId).name)}">Drill</a></li>`).join('')}</ul>
      ${slips.length > 20 ? `<p class="hint">Showing the 20 most common of ${slips.length} positions.</p>` : ''}` : ''}
    <p class="hint">Do not play one of these openings? Open it under Openings and untick "Part of my repertoire".</p>
    <h2>Win rate by opening</h2>${table('w')}${table('b')}
    <details><summary>Every game</summary>${checked.length > SHOW ? `<p class="hint">Showing the first ${SHOW} of ${checked.length}.</p>` : ''}
      <ul class="rows">${checked.slice(0, SHOW).map(({ game: g, dev }) => `<li><div><b>${g.url ? `<a href="${esc(g.url)}" target="_blank" rel="noopener">vs ${esc(g.opponent)}</a>` : `vs ${esc(g.opponent)}`}, ${g.result}</b>
        <span>${esc(g.date)}, ${colour(g.side)}, ${esc(g.opening)}</span><span>${esc(outcome(dev))}</span></div></li>`).join('')}</ul></details>`;
}

/* ---------- backup ---------- */

function backupPage() {
  page(`${h1('Backup')}
    <p class="lead">Progress lives only in this browser. Export a copy now and then, or to move to another device.</p>
    <button class="button primary wide" id="export">Export progress</button>
    <label class="button wide file">Import progress<input type="file" id="import" accept=".json,application/json"></label>
    <p id="status" role="status"></p>
    <h2>Put it on your home screen</h2>
    <p>iPhone: tap Share in Safari, then Add to Home Screen. Android: open the Chrome menu, then Install app. It works offline after the first visit.</p>`);
  main.querySelector('#export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' }));
    a.download = `linewright-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };
  main.querySelector('#import').onchange = async e => {
    const [file] = e.target.files;
    e.target.value = '';
    if (!file) return;
    const status = main.querySelector('#status');
    status.className = '';
    try {
      const next = core.readProgress(JSON.parse(await file.text()));
      if (!confirm('Replace the progress in this browser with the backup?')) return;
      progress = next;
      save();
      status.textContent = `Restored ${plural(Object.keys(next.cards).length, 'review card')} and ${plural(next.custom.length, 'added line')}.`;
    } catch {
      status.className = 'error';
      status.textContent = 'That is not a Linewright backup file. Nothing was changed.';
    }
  };
}

/* ---------- routing ---------- */

const notFound = () => page(`${h1('Nothing here')}<p class="lead">That line may have been deleted.</p><a class="button primary" href="#/">Go to Today</a>`);

const routes = { '': todayPage, openings: openingsPage, opening: openingPage, add: addPage, learn: learnPage, drill: drillPage, games: gamesPage, backup: backupPage };
function route() {
  clearTimeout(timer);
  document.body.classList.remove('training');
  const [, name = '', arg = ''] = location.hash.split('/');
  (routes[name] ?? notFound)(decodeURIComponent(arg));
  const tab = { opening: 'openings', add: 'openings', learn: 'openings', drill: '' }[name] ?? name;
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash === `#/${tab}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}

load();
route();
addEventListener('hashchange', () => { say(''); route(); });
addEventListener('storage', load); // another tab saved progress
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
