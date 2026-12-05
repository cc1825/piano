/* ============================================================
   staff.js — 오선(5선) · 높은음자리표 · 음표 컴포넌트
   가운데 도(C4, 덧줄) ~ 위 칸까지 음악 이론에 맞는 위치로 그립니다.
   터치/클릭으로 선·칸에 음표를 놓으면 Web Audio로 소리가 나고
   건반(onNote)과 연결됩니다.
   ============================================================ */

import { audio, noteLabel } from './audio.js';

const NS = 'http://www.w3.org/2000/svg';

/* 흰 건반(온음계)만 오선에 놓입니다. C4 = step 0 */
const WHITE_PC = [0, 2, 4, 5, 7, 9, 11];

export function midiToStep(midi) {
  if (midi == null) return null;
  const pc = ((midi % 12) + 12) % 12;
  const idx = WHITE_PC.indexOf(pc);
  if (idx < 0) return null;
  const oct = Math.floor(midi / 12) - 1;
  return (oct - 4) * 7 + idx;
}

export function stepToMidi(step) {
  const oct = 4 + Math.floor(step / 7);
  const idx = ((step % 7) + 7) % 7;
  return (oct + 1) * 12 + WHITE_PC[idx];
}

/* ---------- 기하 ---------- */
const VB_W = 320;
const VB_H = 168;
const LINE_GAP = 14;
const BOTTOM_LINE_Y = 104;     // 첫째 줄(가장 아래) = E4 = step 2
const STEP_Y = LINE_GAP / 2;   // 한 칸(계이름 한 단계) = 7
const STAFF_X1 = 16;
const STAFF_X2 = 314;
const NOTE_X0 = 98;

export const yForStep = (step) => BOTTOM_LINE_Y + (2 - step) * STEP_Y;

function svgNode(tag, attrs = {}) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    n.setAttribute(k, String(v));
  }
  return n;
}

/* 높은음자리표 — 세로획 + 위 고리 + 가온 음자리(솔)를 감는 나선 + 아래 갈고리 */
function clefPath() {
  const cx = 33, cy = 90, r0 = 12.6, turns = 1.45;
  const start = -1.7;
  const seg = 52;
  let d = '';
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const a = start + t * turns * Math.PI * 2;
    const r = r0 * (1 - 0.78 * t);
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2);
  }
  d += ' M34 30 C43.6 32.4 46.4 44 42.6 55 C39.6 63.8 33.6 68.5 33.2 78.5 L33 106 C32.9 115.5 23.4 117.4 22.4 109.2';
  return d;
}

/**
 * createStaff({ notes, lo, hi, interactive, labels, maxNotes, onChange, onNote, ariaLabel })
 * notes: midi 배열 (또는 step 배열을 stepMode:true 로)
 * 반환: { el, getSteps, getMidis, setNotes, addNote, removeLast, clear, flash, render }
 */
export function createStaff(opts = {}) {
  const {
    lo = 0, hi = 4,
    interactive = false,
    labels = false,
    maxNotes = 8,
    onChange = null,
    onNote = null,     // (midi, step, index|null) => void  : 소리·건반 연결
    onTapNote = null,  // (index) => void
    ariaLabel = '오선 악보',
    emptyText = '',
  } = opts;

  const el = document.createElement('div');
  el.className = 'staff-wrap';

  const svg = svgNode('svg', {
    viewBox: `0 0 ${VB_W} ${VB_H}`,
    class: 'staff-svg',
    role: 'img',
    'aria-label': ariaLabel,
  });

  const notesG = svgNode('g', { class: 'staff-notes' });
  const hintText = svgNode('text', {
    x: (STAFF_X1 + STAFF_X2) / 2, y: 152,
    'text-anchor': 'middle', class: 'staff-empty', opacity: emptyText ? 0.55 : 0,
  });
  hintText.textContent = emptyText;

  /* 오선 다섯 줄 */
  const lines = svgNode('g', { class: 'staff-lines' });
  for (let i = 0; i < 5; i++) {
    const y = BOTTOM_LINE_Y - i * LINE_GAP;
    lines.append(svgNode('line', { x1: STAFF_X1, y1: y, x2: STAFF_X2, y2: y }));
  }

  /* 높은음자리표 */
  const clef = svgNode('path', { d: clefPath(), class: 'staff-clef' });

  const hit = svgNode('rect', {
    x: 86, y: 0, width: VB_W - 90, height: VB_H, class: 'staff-hit',
    fill: 'transparent',
  });

  svg.append(lines, clef, hintText, notesG, hit);
  el.append(svg);

  let steps = (opts.notes || []).map((m) => midiToStep(m)).filter((s) => s != null);

  const noteX = (i) => {
    const count = Math.max(maxNotes, steps.length, 4);
    const span = STAFF_X2 - 12 - NOTE_X0;
    const gap = Math.max(22, Math.min(34, span / count));
    return NOTE_X0 + i * gap;
  };

  function drawNote(step, x, i, { ledger = true } = {}) {
    const y = yForStep(step);
    const g = svgNode('g', { class: 'staff-note', 'data-index': i });
    if (ledger) {
      for (let s = 0; s >= step; s -= 2) {
        if (s < 0) break;
        g.append(svgNode('line', {
          x1: x - 13, y1: yForStep(s), x2: x + 13, y2: yForStep(s), class: 'staff-ledger',
        }));
      }
      for (let s = 12; s <= step; s += 2) {
        g.append(svgNode('line', {
          x1: x - 13, y1: yForStep(s), x2: x + 13, y2: yForStep(s), class: 'staff-ledger',
        }));
      }
    }
    const head = svgNode('ellipse', {
      cx: x, cy: y, rx: 7.2, ry: 5.2,
      transform: `rotate(-20 ${x} ${y})`,
      class: 'staff-head',
    });
    g.append(head);
    const up = step <= 4;
    const sx = up ? x + 6.2 : x - 6.2;
    g.append(svgNode('line', {
      x1: sx, y1: y - (up ? 1 : 26), x2: sx, y2: y + (up ? 26 : 1),
      class: 'staff-stem',
    }));
    if (labels) {
      const t = svgNode('text', {
        x, y: yForStep(lo) + 22, 'text-anchor': 'middle', class: 'staff-label',
      });
      t.textContent = noteLabel(stepToMidi(step));
      g.append(t);
    }
    notesG.append(g);
    return g;
  }

  function render() {
    notesG.innerHTML = '';
    hintText.setAttribute('opacity', steps.length ? '0' : (emptyText ? 0.55 : 0));
    steps.forEach((s, i) => drawNote(s, noteX(i), i));
  }

  function emitChange() {
    if (onChange) onChange(steps.map(stepToMidi), steps.slice());
  }

  function flash(index, ms = 300) {
    const g = notesG.querySelector(`.staff-note[data-index="${index}"]`);
    if (!g) return;
    g.classList.add('is-on');
    setTimeout(() => g.classList.remove('is-on'), ms);
  }

  function addStep(step) {
    if (steps.length >= maxNotes) return false;
    steps.push(step);
    render();
    emitChange();
    return true;
  }

  function setNotes(midis) {
    steps = (midis || []).map((m) => midiToStep(m)).filter((s) => s != null);
    render();
    emitChange();
  }

  /* 클릭 → 가장 가까운 선/칸 */
  function pointToStep(clientX, clientY) {
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const x = ((clientX - r.left) / r.width) * VB_W;
    const y = ((clientY - r.top) / r.height) * VB_H;
    let step = Math.round(2 - (y - BOTTOM_LINE_Y) / STEP_Y);
    step = Math.max(lo, Math.min(hi, step));
    return { step, x, y };
  }

  if (interactive) {
    svg.classList.add('is-interactive');
    svg.addEventListener('pointerdown', (e) => {
      const info = pointToStep(e.clientX, e.clientY);
      if (!info) return;
      e.preventDefault();
      // 이미 놓인 음표를 누르면 그 음을 다시 들려줘요
      let tapped = null;
      notesG.querySelectorAll('.staff-note').forEach((g) => {
        const head = g.querySelector('.staff-head');
        const cx = Number(head.getAttribute('cx'));
        const cy = Number(head.getAttribute('cy'));
        if (Math.abs(cx - info.x) < 9 && Math.abs(cy - info.y) < 7) tapped = Number(g.dataset.index);
      });
      if (tapped != null) {
        flash(tapped, 260);
        if (onNote) onNote(stepToMidi(steps[tapped]), steps[tapped], tapped);
        if (onTapNote) onTapNote(tapped);
        return;
      }
      if (!addStep(info.step)) {
        el.classList.add('is-full');
        setTimeout(() => el.classList.remove('is-full'), 600);
        if (onNote) onNote(stepToMidi(info.step), info.step, null, { full: true });
        return;
      }
      flash(steps.length - 1, 260);
      if (onNote) onNote(stepToMidi(info.step), info.step, steps.length - 1);
    });
  }

  render();

  return {
    el, svg,
    get steps() { return steps.slice(); },
    getMidis: () => steps.map(stepToMidi),
    setNotes,
    addStep,
    removeLast() { steps.pop(); render(); emitChange(); },
    clear() { steps = []; render(); emitChange(); },
    flash,
    render,
  };
}

/** 기록 화면용 정적 오선 미리보기 */
export function staffPreview(midis, { labels = false } = {}) {
  const c = createStaff({
    notes: midis, interactive: false, labels,
    maxNotes: Math.max(4, (midis || []).length), lo: 0, hi: 12,
  });
  c.el.classList.add('staff-preview');
  return c.el;
}
