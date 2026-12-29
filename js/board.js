// Interactive board: tap, drag or keyboard. Only legal moves reach onMove.
import { Chess } from '../vendor/chess.js';

// Original piece shapes on a 40 x 40 grid. Fill and stroke come from CSS.
const BASE = '<path d="M10 35h20v-3.5q0-1.500-1.500-1.500h-17q-1.500 0-1.500 1.500z"/>';
const SHAPES = {
  p: '<path d="M15 30q3-5 2.500-10h5q-.5 5 2.500 10z"/><circle cx="20" cy="15" r="5.500"/>',
  r: '<path d="M13.500 30l1.500-14h10l1.500 14z"/><path d="M11.500 16V7.500h4V10h2.500V7.500h4V10h2.500V7.500h4V16z"/>',
  n: '<path d="M12.500 30q0-6.500 6-11-4 1.500-6.500 3.500-3-1-3-4.500 4-4 6.500-8l1-4.500 3.500 2.700Q30 10 29 30z"/><circle class="eye" cx="18" cy="13.200" r="1.200"/>',
  b: '<path d="M14.500 30q2.500-3 2.500-6h6q0 3 2.500 6z"/><path d="M20 8q7 6.500 7 11.500 0 4.500-7 4.500t-7-4.500Q13 14.500 20 8z"/><circle cx="20" cy="6.500" r="2.200"/><path class="cut" d="M20.500 18l3.200-4.500"/>',
  q: '<path d="M12.500 30L8 13l6.500 6L16 9.500l4 8.500 4-8.500 1.500 9.500 6.500-6-4.500 17z"/><circle cx="8" cy="11.500" r="2"/><circle cx="16" cy="8" r="2"/><circle cx="24" cy="8" r="2"/><circle cx="32" cy="11.500" r="2"/>',
  k: '<path d="M18.500 4h3v2.800h2.800v3h-2.800V14h-3V9.800h-2.800v-3h2.800z"/><path d="M13 30q-5.500-7-4-11.500 2-4.500 7-3.500 2.500.5 4 3 1.500-2.500 4-3 5-1 7 3.500 1.500 4.500-4 11.500z"/>',
};
const NAMES = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };
const pieceSvg = p => `<svg class="piece ${p.color}" viewBox="0 0 40 40" aria-hidden="true">${SHAPES[p.type]}${BASE}</svg>`;

export function createBoard(root, onMove) {
  let chess = new Chess();
  let state = { flip: false, movable: null };
  let selected = null;
  let drag = null;
  let ignoreClick = false;
  let dropped = false; // a dragged piece is already where it belongs, so it does not slide

  root.className = 'board';
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Chess board. Arrow keys move between squares, Enter picks up and places a piece.');
  const squares = Array.from({ length: 64 }, () => {
    const b = document.createElement('button');
    b.type = 'button';
    b.tabIndex = -1;
    root.append(b);
    return b;
  });
  const el = sq => squares.find(b => b.dataset.sq === sq);
  const targets = sq => chess.moves({ square: sq, verbose: true });
  const canPick = sq => state.movable === chess.turn() && chess.get(sq)?.color === state.movable;

  function select(sq) {
    selected = sq;
    const to = sq ? targets(sq).map(m => m.to) : [];
    for (const b of squares) {
      b.classList.toggle('selected', b.dataset.sq === sq);
      b.classList.toggle('target', to.includes(b.dataset.sq));
    }
  }

  function tryMove(from, to) {
    const options = targets(from).filter(m => m.to === to);
    select(null);
    if (options.length > 1) choose(options);
    else if (options.length) onMove(options[0]);
    return options.length > 0;
  }

  // Several moves between the same squares means a promotion, so ask which piece.
  const picker = document.createElement('dialog');
  picker.setAttribute('aria-label', 'Promote to');
  root.append(picker);
  function choose(options) {
    picker.replaceChildren(...['q', 'n', 'r', 'b'].map(type => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', NAMES[type]);
      b.innerHTML = pieceSvg({ type, color: options[0].color });
      b.onclick = () => { picker.close(); onMove(options.find(m => m.promotion === type)); };
      return b;
    }));
    picker.showModal();
  }

  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const badge = ok => `<svg class="badge ${ok ? 'ok' : 'no'}" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="${ok ? 'M5.5 10.5l3 3 6-7' : 'M6.5 6.5l7 7m0-7l-7 7'}"/></svg>`;
  function mark(sq, ok) {
    el(sq).classList.add(ok ? 'right' : 'wrong');
    el(sq).insertAdjacentHTML('beforeend', badge(ok));
  }
  // The piece goes to the wrong square and comes back.
  function wrong({ from, to }) {
    mark(to, false);
    if (dropped || calm()) { dropped = false; return; }
    const a = el(from).getBoundingClientRect(), z = el(to).getBoundingClientRect();
    el(from).classList.add('moving');
    const slide = el(from).querySelector('.piece').animate([{ transform: 'none' }, { transform: `translate(${z.x - a.x}px, ${z.y - a.y}px)`, offset: 0.4 }, { transform: `translate(${z.x - a.x}px, ${z.y - a.y}px)`, offset: 0.6 }, { transform: 'none' }], { duration: 420, easing: 'ease-in-out' });
    slide.onfinish = () => el(from)?.classList.remove('moving');
  }

  function set({ fen, flip, movable = null, last = null, hint = null, right = null, tag = null }) {
    const moved = last && fen !== chess.fen();
    chess = new Chess(fen);
    state = { flip, movable };
    squares.forEach((b, i) => {
      const n = flip ? 63 - i : i;
      const file = n % 8, rank = 8 - (n >> 3);
      const sq = 'abcdefgh'[file] + rank;
      const p = chess.get(sq);
      b.dataset.sq = sq;
      b.className = `sq ${(file + rank) % 2 ? 'dark' : 'light'}`;
      if (last?.includes(sq)) b.classList.add('last');
      if (hint?.includes(sq)) b.classList.add('hint');
      b.innerHTML = (p ? pieceSvg(p) : '')
        + (i % 8 === 0 ? `<span class="rank" aria-hidden="true">${rank}</span>` : '')
        + (i >= 56 ? `<span class="file" aria-hidden="true">${sq[0]}</span>` : '');
      b.setAttribute('aria-label', p ? `${sq}, ${p.color === 'w' ? 'white' : 'black'} ${NAMES[p.type]}` : sq);
    });
    if (!squares.some(b => b.tabIndex === 0)) squares[56].tabIndex = 0;
    select(null);
    if (right) mark(right, true);
    if (tag) el(tag[0]).insertAdjacentHTML('beforeend', tag[1]);
    if (moved && !dropped && !calm()) {
      const a = el(last[0]).getBoundingClientRect(), z = el(last[1]).getBoundingClientRect();
      el(last[1]).querySelector('.piece')?.animate(
        [{ transform: `translate(${a.x - z.x}px, ${a.y - z.y}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
    }
    dropped = false;
  }

  root.addEventListener('click', e => {
    const sq = e.target.closest('.sq')?.dataset.sq;
    if (ignoreClick || !sq) return;
    if (selected && selected !== sq && tryMove(selected, sq)) return;
    select(selected !== sq && canPick(sq) ? sq : null);
  });

  root.addEventListener('pointerdown', e => {
    ignoreClick = false;
    const b = e.target.closest('.sq');
    if (b && e.isPrimary && e.button === 0 && canPick(b.dataset.sq)) drag = { b, x: e.clientX, y: e.clientY, on: false };
  });
  root.addEventListener('pointermove', e => {
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.on = true;
      root.setPointerCapture(e.pointerId);
      drag.piece = drag.b.querySelector('.piece');
      drag.piece.classList.add('lifted');
      select(drag.b.dataset.sq);
    }
    drag.piece.style.transform = `translate(${dx}px, ${dy}px) scale(1.25)`;
  });
  const drop = e => {
    if (!drag || !e.isPrimary) return;
    const { b, on, piece } = drag;
    drag = null;
    if (!on) return;
    ignoreClick = true; // the click that follows a drag is not a tap
    piece.classList.remove('lifted');
    piece.style.transform = '';
    const over = e.type === 'pointerup' && document.elementFromPoint(e.clientX, e.clientY)?.closest('.sq');
    if (over && over !== b && root.contains(over)) { dropped = true; if (!tryMove(b.dataset.sq, over.dataset.sq)) dropped = false; }
    else select(null);
  };
  root.addEventListener('pointerup', drop);
  root.addEventListener('pointercancel', drop);

  root.addEventListener('keydown', e => {
    ignoreClick = false;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key];
    const i = squares.indexOf(document.activeElement);
    if (!step || i < 0) return;
    e.preventDefault();
    const j = i + step;
    if (j < 0 || j > 63 || (Math.abs(step) === 1 && j >> 3 !== i >> 3)) return;
    squares[i].tabIndex = -1;
    squares[j].tabIndex = 0;
    squares[j].focus();
  });

  return { set, wrong, mark };
}
