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

/* 표준 높은음자리표(G clef) — SMuFL/유니코드 표준 외곽선 경로.
   나선(아래 큰 고리)의 중심이 둘째 줄 G4에 오도록 배치합니다. */
export const TREBLE_CLEF_PATH = 'M 2002,7851 C 1941,7868 1886,7906 1835,7964 C 1784,8023 1759,8088 1759,8158 C 1759,8202 1774,8252 1803,8305 C 1832,8359 1876,8398 1933,8423 C 1952,8427 1961,8437 1961,8451 C 1961,8456 1954,8461 1937,8465 C 1846,8442 1771,8393 1713,8320 C 1655,8246 1625,8162 1623,8066 C 1626,7963 1657,7867 1716,7779 C 1776,7690 1853,7627 1947,7590 L 1878,7235 C 1724,7363 1599,7496 1502,7636 C 1405,7775 1355,7926 1351,8089 C 1353,8162 1368,8233 1396,8301 C 1424,8370 1466,8432 1522,8489 C 1635,8602 1782,8661 1961,8667 C 2022,8663 2087,8652 2157,8634 L 2002,7851 z M 2074,7841 L 2230,8610 C 2384,8548 2461,8413 2461,8207 C 2452,8138 2432,8076 2398,8021 C 2365,7965 2321,7921 2265,7889 C 2209,7857 2146,7841 2074,7841 z M 1869,6801 C 1902,6781 1940,6746 1981,6697 C 2022,6649 2062,6592 2100,6528 C 2139,6463 2170,6397 2193,6330 C 2216,6264 2227,6201 2227,6143 C 2227,6118 2225,6093 2220,6071 C 2216,6035 2205,6007 2186,5988 C 2167,5970 2143,5960 2113,5960 C 2053,5960 1999,5997 1951,6071 C 1914,6135 1883,6211 1861,6297 C 1838,6384 1825,6470 1823,6557 C 1828,6656 1844,6737 1869,6801 z M 1806,6859 C 1761,6697 1736,6532 1731,6364 C 1732,6256 1743,6155 1764,6061 C 1784,5967 1813,5886 1851,5816 C 1888,5746 1931,5693 1979,5657 C 2022,5625 2053,5608 2070,5608 C 2083,5608 2094,5613 2104,5622 C 2114,5631 2127,5646 2143,5666 C 2262,5835 2322,6039 2322,6277 C 2322,6390 2307,6500 2277,6610 C 2248,6719 2205,6823 2148,6920 C 2090,7018 2022,7103 1943,7176 L 2024,7570 C 2068,7565 2098,7561 2115,7561 C 2191,7561 2259,7577 2322,7609 C 2385,7641 2439,7684 2483,7739 C 2527,7793 2561,7855 2585,7925 C 2608,7995 2621,8068 2621,8144 C 2621,8262 2590,8370 2528,8467 C 2466,8564 2373,8635 2248,8681 C 2256,8730 2270,8801 2291,8892 C 2311,8984 2326,9057 2336,9111 C 2346,9165 2350,9217 2350,9268 C 2350,9347 2331,9417 2293,9479 C 2254,9541 2202,9589 2136,9623 C 2071,9657 1999,9674 1921,9674 C 1811,9674 1715,9643 1633,9582 C 1551,9520 1507,9437 1503,9331 C 1506,9284 1517,9240 1537,9198 C 1557,9156 1584,9122 1619,9096 C 1653,9069 1694,9055 1741,9052 C 1780,9052 1817,9063 1852,9084 C 1886,9106 1914,9135 1935,9172 C 1955,9209 1966,9250 1966,9294 C 1966,9353 1946,9403 1906,9444 C 1866,9485 1815,9506 1754,9506 L 1731,9506 C 1770,9566 1834,9597 1923,9597 C 1968,9597 2014,9587 2060,9569 C 2107,9550 2146,9525 2179,9493 C 2212,9461 2234,9427 2243,9391 C 2260,9350 2268,9293 2268,9222 C 2268,9174 2263,9126 2254,9078 C 2245,9031 2231,8968 2212,8890 C 2193,8813 2179,8753 2171,8712 C 2111,8727 2049,8735 1984,8735 C 1875,8735 1772,8713 1675,8668 C 1578,8623 1493,8561 1419,8481 C 1346,8401 1289,8311 1248,8209 C 1208,8108 1187,8002 1186,7892 C 1190,7790 1209,7692 1245,7600 C 1281,7507 1327,7419 1384,7337 C 1441,7255 1500,7180 1561,7113 C 1623,7047 1704,6962 1806,6859 z';

/* 글리프 좌표(원본)에서 오선 좌표로 옮기는 변환.
   원본(Public Domain, Wikimedia Commons)에서 오선 간격 2362, 아래 첫째 줄 8740,
   G4(둘째 줄) 8149. 우리 오선의 G4 줄에 나선 중심이 오도록 맞춥니다. */
const CLEF_SRC = { staffBottom: 8740, staffSpan: 2362, cx: (1186 + 1435 / 2) };

export function clefTransform({ x = 44, bottomY = 104, gap = 14 } = {}) {
  const s = (gap * 4) / CLEF_SRC.staffSpan;
  const tx = x - CLEF_SRC.cx * s;
  const ty = bottomY - CLEF_SRC.staffBottom * s;
  return `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(5)})`;
}

export function clefPath() {
  return TREBLE_CLEF_PATH;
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
    showClef = true,
    compact = false,
  } = opts;

  const el = document.createElement('div');
  el.className = 'staff-wrap';

  const vbY = compact ? 20 : 0;
  const vbH = compact ? 132 : VB_H;
  const svg = svgNode('svg', {
    viewBox: `0 ${vbY} ${VB_W} ${vbH}`,
    class: 'staff-svg' + (compact ? ' is-compact' : ''),
    role: 'img',
    'aria-label': ariaLabel,
  });

  const notesG = svgNode('g', { class: 'staff-notes' });
  const hintText = svgNode('text', {
    x: (STAFF_X1 + STAFF_X2) / 2, y: vbY + vbH - 12,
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
  const clef = svgNode('path', { d: clefPath(), class: 'staff-clef', transform: clefTransform({ x: 44, bottomY: BOTTOM_LINE_Y, gap: LINE_GAP }) });

  const hit = svgNode('rect', {
    x: 86, y: vbY, width: VB_W - 90, height: vbH, class: 'staff-hit',
    fill: 'transparent',
  });

  if (showClef) svg.append(lines, clef, hintText, notesG, hit);
  else svg.append(lines, hintText, notesG, hit);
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
    /* 표준 기보법: 셋째 줄(B4, step 6)보다 아래 음은 기둥이 오른쪽 위로,
       B4 이상은 왼쪽 아래로 내려갑니다. (p자가 아니라 ♩ / q 형태) */
    const up = step < 6;
    const sx = up ? x + 6.2 : x - 6.2;
    const STEM_LEN = 26;
    g.append(svgNode('line', {
      x1: sx, y1: up ? y + 1.5 : y - 1.5,
      x2: sx, y2: up ? y - STEM_LEN : y + STEM_LEN,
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
    const y = vbY + ((clientY - r.top) / r.height) * vbH;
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
