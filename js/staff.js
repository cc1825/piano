/* ============================================================
   staff.js — 오선(5선) · 높은음자리표 · 낮은음자리표 · 큰보표
   · G clef: SMuFL/유니코드 표준 외곽선 경로 (둘째 줄 G4에 나선 중심)
   · F clef: Wikimedia Commons "Clef Bass (F).svg" (CC0, pd4u) 경로
     — 큰 점이 넷째 줄 F3 중심, 윗곡선 최상단이 다섯째 줄에 닿고,
       두 점이 4·5줄 사이 칸(55)과 3·4줄 사이 칸(69) 한가운데를
       차지해 넷째 줄을 사이에 둡니다. 자리표 왼쪽 끝은 오선 세로선
       (x=16)에서 11단위(0.8칸) 띄운 x=27 — 높은음자리표와 같은 여백.
   · 큰보표(grand staff): 높은음자리표 + 낮은음자리표 2단 + 왼쪽 중괄호
   · 음표 기둥 방향: 자기 보표에서 B4(높은음자리표)/D3(낮은음자리표)
     미만은 오른쪽 위, 그 이상은 왼쪽 아래 (표준 기보법)
   · 음표 머리–기둥: 기운 타원의 최외곽 접선점에서 기둥을 붙여
     턱·각짐 없이 매끄럽게 이어집니다.
   ============================================================ */

import { audio, noteLabel, isBlackKey, octaveOf } from './audio.js';

const NS = 'http://www.w3.org/2000/svg';

/* 흰 건반(온음계)만 오선에 놓입니다. */
const WHITE_PC = [0, 2, 4, 5, 7, 9, 11];
const PC_DIAG = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };

/* 계이름(온음계) 세로 위치: C4 = 28 */
export function diagOf(midi) {
  if (midi == null) return null;
  const pc = ((midi % 12) + 12) % 12;
  const base = PC_DIAG[pc] != null ? PC_DIAG[pc] : PC_DIAG[(pc - 1 + 12) % 12];
  return octaveOf(midi) * 7 + base;
}

const CLEF_OFFSET = { treble: 28, bass: 16 }; // 이 값이면 보표 첫째 줄이 step 2
export function midiToStep(midi, clef = 'treble') {
  const d = diagOf(midi);
  if (d == null) return null;
  return d - CLEF_OFFSET[clef];
}
export function stepToMidi(step, clef = 'treble') {
  const d = step + CLEF_OFFSET[clef];
  const oct = Math.floor(d / 7);
  const idx = ((d % 7) + 7) % 7;
  return (oct + 1) * 12 + WHITE_PC[idx];
}

/* ---------- 기하 ---------- */
const LINE_GAP = 14;
const STEP_Y = LINE_GAP / 2;

/* 오선은 x=16에서 시작합니다. 자리표는 그 세로선에서 이만큼(11단위 = 0.8칸)
   띄운 x=27을 왼쪽 끝으로 삼아, 높은음자리표·낮은음자리표·큰보표가 모두
   같은 여백을 갖습니다. (예전에는 낮은음자리표 왼쪽 끝이 x=17.3이라
   오선 세로선에 닿아 답답했습니다.) */
const STAFF_X0 = 16;
const CLEF_INSET = 11;
const CLEF_LEFT = STAFF_X0 + CLEF_INSET;

/* 음표 머리: -20° 기운 타원. 기둥은 이 타원의 오른쪽(위로 향할 때)·
   왼쪽(아래로 향할 때) 최외곽 접선점에 바깥면이 딱 맞닿게 붙입니다. */
const HEAD = { rx: 7.1, ry: 5.1, deg: -20 };
const STEM_W = 1.7; // css .staff-stem stroke-width 와 같아야 합니다.

/**
 * 기운 타원의 좌우 최외곽 접선점 (중심 기준 오프셋).
 * dx: 최외곽 x, dy: 그 지점의 y (오른쪽은 음수 = 중심보다 위).
 * 왼쪽 접선점은 (-dx, -dy)입니다. 이 점에서 타원의 접선은 수직이라
 * 세로 기둥의 바깥면과 각짐 없이 매끄럽게 이어집니다.
 */
export function ellipseTangent(rx, ry, deg) {
  const t = (deg * Math.PI) / 180;
  const dx = Math.hypot(rx * Math.cos(t), ry * Math.sin(t));
  const phi = Math.atan2(-ry * Math.sin(t), rx * Math.cos(t));
  const dy = rx * Math.cos(phi) * Math.sin(t) + ry * Math.sin(phi) * Math.cos(t);
  return { dx, dy };
}

/* 머리 외곽선에 기둥을 붙일 때 쓸 값 (위로 향하는 기둥 기준) */
const STEM_ATTACH = ellipseTangent(HEAD.rx, HEAD.ry, HEAD.deg);

const LAYOUT = {
  single: { W: 320, H: 168, clefs: [{ clef: 'treble', bottom: 104 }], y0: 0 },
  bass: { W: 320, H: 168, clefs: [{ clef: 'bass', bottom: 104 }], y0: 0 },
  grand: { W: 360, H: 250, clefs: [{ clef: 'treble', bottom: 98 }, { clef: 'bass', bottom: 212 }], y0: 0 },
};

export const yForStep = (step, bottom = 104) => bottom + (2 - step) * STEP_Y;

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

/* 낮은음자리표(F clef) — Wikimedia Commons "Clef Bass (F).svg", CC0 (pd4u).
   원본 좌표: 두 점 중심 y=261(넷째 줄, F3), 점 사이 간격 250 = 보표 한 칸. */
export const BASS_CLEF_PATH = 'M567 -386c0,29,23,52,52,52s52,-23,52,-52s-23,-52,-52,-52s-52,23,-52,52z m0,250c0,29,23,52,52,52s52,-23,52,-52s-23,-52,-52,-52s-52,23,-52,52z m-323,136 c171,0,292,-86,292,-248c0,-263,-264,-415,-517,-521c-2,-2,-5,-3,-8,-3c-6,0,-11,5,-11,11c0,3,1,6,3,8c203,118,415,265,415,494c0,121,-64,237,-174,237c-79,0,-138,-57,-164,-133 c14,8,28,13,43,13c55,0,100,-45,100,-100c0,-58,-44,-107,-100,-107c-60,0,-112,48,-112,107c0,132,103,242,233,242z';

const TREBLE_SRC = { staffBottom: 8740, staffSpan: 2362, left: 1186, cx: 1186 + 1435 / 2 };
const BASS_SRC = { fLine: 261, dotGap: 250, dotX: 619, left: 0, flip: true };

export function clefTransform({ left = CLEF_LEFT, bottomY = 104, gap = LINE_GAP } = {}) {
  const s = (gap * 4) / TREBLE_SRC.staffSpan;
  const tx = left - TREBLE_SRC.left * s;
  const ty = bottomY - TREBLE_SRC.staffBottom * s;
  return `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(5)})`;
}

export function bassClefTransform({ left = CLEF_LEFT, fLineY = 62, gap = LINE_GAP } = {}) {
  const s = gap / BASS_SRC.dotGap;
  const tx = left - BASS_SRC.left * s;
  const ty = fLineY - BASS_SRC.fLine * s;
  // 원본은 y축이 뒤집혀 있어(음수 좌표) 한 번 뒤집습니다.
  return `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(5)}) scale(1,-1)`;
}
export function clefPath(clef = 'treble') {
  return clef === 'bass' ? BASS_CLEF_PATH : TREBLE_CLEF_PATH;
}

/**
 * createStaff({
 *   notes, clef: 'treble'|'bass', grand, interactive, labels, maxNotes,
 *   timed, beatsPerMeasure, showClef, compact, lo, hi, onChange, onNote, ...
 * })
 * notes: midi 배열 또는 [{ midi, hand:'l'|'r', at, beats }]
 * grand: true면 두 단으로 나누어 그리고, hand/midi(<60)로 아래 단에 놓습니다.
 */
export function createStaff(opts = {}) {
  const {
    notes = [],
    clef = 'treble',
    grand = false,
    interactive = false,
    labels = false,
    maxNotes = 8,
    onChange = null,
    onNote = null,
    onTapNote = null,
    ariaLabel = '오선 악보',
    emptyText = '',
    showClef = true,
    compact = false,
    timed = false,
    beatsPerMeasure = 4,
    totalBeats: totalBeatsOpt = null,
    lo = null,
    hi = null,
    maxScoreNotes = 12,
  } = opts;

  const mode = grand ? 'grand' : (clef === 'bass' ? 'bass' : 'single');
  const L = LAYOUT[mode];
  const clefs = L.clefs.map((c) => ({
    ...c,
    top: c.bottom - LINE_GAP * 4,
    offset: CLEF_OFFSET[c.clef],
  }));
  const primary = clefs[0];

  const el = document.createElement('div');
  el.className = 'staff-wrap';
  el.dataset.mode = mode;

  const vbY = compact ? 12 : 0;
  const vbH = compact ? L.H - 24 : L.H;
  const svg = svgNode('svg', {
    viewBox: `0 ${vbY} ${L.W} ${vbH}`,
    class: 'staff-svg' + (compact ? ' is-compact' : '') + (grand ? ' is-grand' : ''),
    role: 'img',
    'aria-label': ariaLabel,
  });

  const notesG = svgNode('g', { class: 'staff-notes' });
  const barlinesG = svgNode('g', { class: 'staff-barlines' });
  const hintText = svgNode('text', {
    x: grand ? 230 : (70 + L.W) / 2, y: vbY + vbH - 10,
    'text-anchor': 'middle', class: 'staff-empty', opacity: emptyText ? 0.55 : 0,
  });
  hintText.textContent = emptyText;

  const linesG = svgNode('g', { class: 'staff-lines' });
  clefs.forEach((c) => {
    for (let i = 0; i < 5; i++) {
      const y = c.bottom - i * LINE_GAP;
      linesG.append(svgNode('line', { x1: 16, y1: y, x2: L.W - 6, y2: y }));
    }
  });

  const clefG = svgNode('g', { class: 'staff-clefs' });
  clefs.forEach((c) => {
    if (!showClef) return;
    if (c.clef === 'treble') {
      clefG.append(svgNode('path', {
        d: TREBLE_CLEF_PATH,
        class: 'staff-clef staff-clef-treble',
        transform: clefTransform({ left: CLEF_LEFT, bottomY: c.bottom, gap: LINE_GAP }),
      }));
    } else {
      clefG.append(svgNode('path', {
        d: BASS_CLEF_PATH,
        class: 'staff-clef staff-clef-bass',
        transform: bassClefTransform({ left: CLEF_LEFT, fLineY: c.bottom - LINE_GAP * 3, gap: LINE_GAP }),
      }));
    }
  });

  if (grand) {
    const yTop = clefs[0].top;
    const yBottom = clefs[1].bottom;
    const mid = (yTop + yBottom) / 2;
    clefG.append(svgNode('path', {
      d: `M 12 ${yTop} C 2 ${yTop + 3}, 2 ${mid - 18}, 10 ${mid} C 2 ${mid + 18}, 2 ${yBottom - 3}, 12 ${yBottom}`,
      class: 'staff-brace', fill: 'none',
    }));
    clefG.append(svgNode('line', {
      x1: 16, y1: yTop, x2: 16, y2: yBottom, class: 'staff-bracket',
    }));
  }

  const noteX0 = grand ? 92 : 96;
  const X_END = L.W - 14;
  const hit = svgNode('rect', {
    x: 60, y: vbY, width: L.W - 64, height: vbH, class: 'staff-hit', fill: 'transparent',
  });

  svg.append(linesG, clefG, barlinesG, hintText, notesG, hit);
  el.append(svg);

  let items = normalize(notes);

  function normalize(list) {
    const flat = (list || []).flatMap((raw) => {
      if (raw != null && typeof raw === 'object' && Array.isArray(raw.midis) && raw.midis.length) {
        return raw.midis.map((m) => ({ ...raw, midi: m, midis: null }));
      }
      return [raw];
    });
    return flat
      .map((raw) => {
        const obj = (raw != null && typeof raw === 'object') ? raw : { midi: raw };
        if (obj.midi == null) return null;
        const useClef = grand ? (obj.hand === 'l' || (obj.hand !== 'r' && obj.midi < 60) ? 'bass' : 'treble') : (mode === 'bass' ? 'bass' : 'treble');
        const step = midiToStep(obj.midi, useClef);
        if (step == null) return null;
        return { ...obj, midi: obj.midi, clef: useClef, step, sharp: isBlackKey(obj.midi) };
      })
      .filter(Boolean);
  }

  const staffFor = (it) => clefs.find((c) => c.clef === it.clef) || primary;
  const cx = (i) => {
    const count = Math.max(maxNotes, items.length, 4);
    const span = X_END - 12 - noteX0;
    const gap = Math.max(timed ? 18 : 22, Math.min(34, span / count));
    return noteX0 + i * gap;
  };

  function drawNote(it, x, i) {
    const staff = staffFor(it);
    const y = yForStep(it.step, staff.bottom);
    const g = svgNode('g', { class: 'staff-note', 'data-index': i, 'data-midi': it.midi });

    /* 덧줄 — step 0 은 첫째 줄 아래 첫 덧줄 자리(높은음자리표의 가운데 도)라
       줄 하나가 있어야 합니다. */
    if (it.step <= 0) {
      for (let s = 0; s >= it.step; s -= 2) {
        g.append(svgNode('line', { x1: x - 12, y1: yForStep(s, staff.bottom), x2: x + 12, y2: yForStep(s, staff.bottom), class: 'staff-ledger' }));
      }
    } else if (it.step > 8) {
      for (let s = 10; s <= it.step; s += 2) {
        g.append(svgNode('line', { x1: x - 12, y1: yForStep(s, staff.bottom), x2: x + 12, y2: yForStep(s, staff.bottom), class: 'staff-ledger' }));
      }
    }

    if (it.sharp) {
      const t = svgNode('text', { x: x - 17, y: y + 4.5, 'text-anchor': 'middle', class: 'staff-acc' });
      t.textContent = '♯';
      g.append(t);
    }

    const head = svgNode('ellipse', {
      cx: x, cy: y, rx: HEAD.rx, ry: HEAD.ry,
      transform: `rotate(${HEAD.deg} ${x} ${y})`,
      class: 'staff-head' + (it.hand === 'l' ? ' hand-l' : ''),
    });
    g.append(head);

    /* 표준 기보법: B4(높은음자리표)/D3(낮은음자리표) = step 6.
       그보다 아래는 기둥이 오른쪽 위, step 6 이상은 왼쪽 아래.
       기둥은 타원의 최외곽 접선점(오른쪽은 중심보다 1.14단위 위,
       왼쪽은 그만큼 아래)에서 시작해 바깥면이 곡선과 정확히 접합니다. */
    const up = it.step < 6;
    const sx = up
      ? x + STEM_ATTACH.dx - STEM_W / 2
      : x - STEM_ATTACH.dx + STEM_W / 2;
    const attachY = up ? y + STEM_ATTACH.dy : y - STEM_ATTACH.dy;
    const STEM_LEN = 26;
    g.append(svgNode('line', {
      x1: sx, y1: attachY,
      x2: sx, y2: up ? y - STEM_LEN : y + STEM_LEN,
      class: 'staff-stem' + (it.hand === 'l' ? ' hand-l' : ''),
    }));

    if (labels) {
      /* 계이름은 보표 아래에 붙입니다. 보표 밖(아래)으로 내려간 음은
         음표 머리·덧줄과 글자가 겹치지 않게 그만큼 더 아래에 붙입니다. */
      const baseLy = grand
        ? (it.clef === 'bass' ? clefs[1].bottom + 22 : clefs[0].bottom + 34)
        : staff.bottom + 20;
      /* 아래로 내려갈 자리가 없으면(보표 맨 아래 음) 음표 위에 붙입니다. */
      const below = Math.max(baseLy, y + 22);
      const ly = below <= vbY + vbH - 8 ? below : y - 18;
      const t = svgNode('text', {
        x, y: ly,
        'text-anchor': 'middle', class: 'staff-label',
      });
      t.textContent = noteLabel(it.midi);
      g.append(t);
    }
    notesG.append(g);
    return g;
  }

  function render() {
    notesG.innerHTML = '';
    barlinesG.innerHTML = '';
    hintText.setAttribute('opacity', items.length ? '0' : (emptyText ? 0.55 : 0));
    const count = Math.max(maxNotes, items.length, 4);
    const span = X_END - 12 - noteX0;
    const step = span / count;
    const totalBeats = Math.max(1, totalBeatsOpt || items.reduce((m, it) => Math.max(m, (it.at || 0) + (it.beats || 1)), beatsPerMeasure));
    if (timed && totalBeats > beatsPerMeasure) {
      for (let b = beatsPerMeasure; b < totalBeats; b += beatsPerMeasure) {
        const x = noteX0 + span * (b / totalBeats);
        const y1 = grand ? clefs[0].top : primary.top;
        const y2 = grand ? clefs[1].bottom : primary.bottom;
        barlinesG.append(svgNode('line', { x1: x, y1, x2: x, y2, class: 'staff-barline' }));
      }
    }
    items.forEach((it, i) => {
      let x;
      if (timed && it.at != null) {
        x = noteX0 + (span * (it.at / totalBeats));
        x = Math.min(X_END - 16, Math.max(noteX0, x));
      } else {
        x = noteX0 + i * Math.max(18, Math.min(34, step));
      }
      drawNote(it, x, i);
    });
  }

  function emitChange() {
    if (onChange) onChange(items.map((x) => x.midi), items.slice());
  }

  function flash(index, ms = 300) {
    const g = notesG.querySelector(`.staff-note[data-index="${index}"]`);
    if (!g) return;
    g.classList.add('is-on');
    setTimeout(() => g.classList.remove('is-on'), ms);
  }

  function flashMidi(midi, ms = 300) {
    notesG.querySelectorAll(`.staff-note[data-midi="${midi}"]`).forEach((g) => {
      g.classList.add('is-on');
      setTimeout(() => g.classList.remove('is-on'), ms);
    });
  }

  function addItem(midi, extra = {}) {
    if (items.length >= maxNotes) return false;
    const add = normalize([{ midi, ...extra }]);
    if (!add.length) return false;
    items.push(add[0]);
    render();
    emitChange();
    return true;
  }

  function setNotes(midis) {
    items = normalize(midis);
    render();
    emitChange();
  }

  /* 클릭 → 가장 가까운 선/칸 (두 단이면 누른 높이에 맞는 단) */
  function pointToStep(clientX, clientY) {
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const x = ((clientX - r.left) / r.width) * L.W;
    const y = vbY + ((clientY - r.top) / r.height) * vbH;
    let staff = clefs[0];
    if (grand) {
      const mid = (clefs[0].bottom + clefs[1].top) / 2;
      staff = y < mid ? clefs[0] : clefs[1];
    }
    let step = Math.round(2 - (y - staff.bottom) / STEP_Y);
    const loS = lo != null ? lo : -8;
    const hiS = hi != null ? hi : 14;
    step = Math.max(loS, Math.min(hiS, step));
    return { step, x, y, clef: staff.clef };
  }

  if (interactive) {
    svg.classList.add('is-interactive');
    svg.addEventListener('pointerdown', (e) => {
      const info = pointToStep(e.clientX, e.clientY);
      if (!info) return;
      e.preventDefault();
      let tapped = null;
      notesG.querySelectorAll('.staff-note').forEach((g) => {
        const head = g.querySelector('.staff-head');
        const hx = Number(head.getAttribute('cx'));
        const hy = Number(head.getAttribute('cy'));
        if (Math.abs(hx - info.x) < 9 && Math.abs(hy - info.y) < 7) tapped = Number(g.dataset.index);
      });
      if (tapped != null) {
        flash(tapped, 260);
        if (onNote) onNote(items[tapped].midi, items[tapped].step, tapped);
        if (onTapNote) onTapNote(tapped);
        return;
      }
      const midi = stepToMidi(info.step, info.clef);
      if (!addItem(midi)) {
        el.classList.add('is-full');
        setTimeout(() => el.classList.remove('is-full'), 600);
        if (onNote) onNote(midi, info.step, null, { full: true });
        return;
      }
      flash(items.length - 1, 260);
      if (onNote) onNote(midi, items[items.length - 1].step, items.length - 1);
    });
  }

  render();

  return {
    el, svg,
    get steps() { return items.map((x) => x.step); },
    get midis() { return items.map((x) => x.midi); },
    get stepsValue() { return items.map((x) => x.step); },
    getMidis: () => items.map((x) => x.midi),
    setNotes,
    addStep(midi, extra) { return addItem(midi, extra); },
    addNote(midi, extra) { return addItem(midi, extra); },
    removeLast() { items.pop(); render(); emitChange(); },
    clear() { items = []; render(); emitChange(); },
    flash,
    flashMidi,
    render,
  };
}

/** 기록 화면용 정적 오선 미리보기 */
export function staffPreview(midis, { labels = false, clef = 'treble', grand = false } = {}) {
  const list = grand ? midis : midis;
  const c = createStaff({
    notes: list, interactive: false, labels, clef, grand,
    maxNotes: Math.max(4, (midis || []).length), lo: -8, hi: 14,
  });
  c.el.classList.add('staff-preview');
  return c.el;
}
