/* ============================================================
   scoreline.js — 한 줄 악보 (연습곡·건반 탐색 공용)
   · 한 가로줄(5선 하나)에 곡 전체를 마디 단위로 나눠 담습니다.
     화면이 좁으면 2마디씩, 넓으면 4마디씩 넘겨 보며,
     한 줄 높이는 일정하게 유지해 메트로놈·건반과 함께 한눈에 들어옵니다.
   · 음표는 실제 길이대로 그립니다: 온음표(비어 있음) · 2분음표(비어 있음,
     기둥) · 4분음표(검게) · 8분음표(깃) · 점음표(점).
   · 큰보표 곡(양손)은 오른손 멜로디를 한 줄 악보로 그리고,
     왼손은 악보 아래 '왼손' 줄에 마디별 음 이름으로 붙입니다.
   · 계이름은 음표 아래에 작게 붙이고, 마디 번호를 누르면 그 마디만 들려줍니다.
   ============================================================ */

import { noteLabel, isBlackKey } from './audio.js';
import { midiToStep, TREBLE_CLEF_PATH, BASS_CLEF_PATH, clefTransform, bassClefTransform } from './staff.js';

const NS = 'http://www.w3.org/2000/svg';

/* 한 줄 악보 기하 (SVG 단위) */
const GAP = 10;            // 오선 줄 간격
const STEP = GAP / 2;
const BOTTOM = 58;         // 첫째 줄(step 2) y
const TOP = BOTTOM - GAP * 4;
const H = 104;             // 아래 계이름·낮은 음 자리까지 담을 높이
const X0 = 84;             // 첫 마디 시작 x (자리표·박자표 뒤)
const END = 14;
const CLEF_LEFT = 27;
const HEAD = { rx: 6.4, ry: 4.6, deg: -20 };

function svgNode(tag, attrs = {}) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    n.setAttribute(k, String(v));
  }
  return n;
}

const yFor = (step) => BOTTOM + (2 - step) * STEP;

/** 곡의 마디 수 */
export function measureCountOf(song) {
  const meter = song.meter || 4;
  const total = Math.max(...(song.notes || []).map((n) => (n.at || 0) + (n.beats || 1)), 0);
  return Math.max(1, Math.ceil(total / meter));
}

/** 오른손 멜로디만 (왼손뿐인 곡은 전체) */
function melodyOf(song) {
  const notes = song.notes || [];
  const rh = notes.filter((n) => n.hand !== 'l');
  return rh.length ? rh.map((n) => ({ ...n, clef: song.clef === 'bass' ? 'bass' : 'treble' }))
    : notes.map((n) => ({ ...n, clef: 'bass' }));
}

/** 왼손 음들을 마디별로 묶은 이름표 */
function leftHandRows(song) {
  const meter = song.meter || 4;
  const lh = (song.notes || []).filter((n) => n.hand === 'l');
  if (!lh.length) return [];
  const rows = new Map();
  lh.forEach((n) => {
    const mi = Math.floor((n.at || 0) / meter);
    if (!rows.has(mi)) rows.set(mi, []);
    const list = rows.get(mi);
    (n.midis || [n.midi]).forEach((m) => { if (!list.includes(m)) list.push(m); });
  });
  return Array.from(rows.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([mi, midis]) => ({ measure: mi, text: midis.map((m) => noteLabel(m)).join('·') }));
}

/**
 * createScoreLine({ song, labels = true, onMeasure = null, showLeftHand = true })
 * 반환: { el, refresh, flashMidi, showMeasure, destroy, get measureIndex }
 */
export function createScoreLine(opts = {}) {
  const {
    song,
    labels = true,
    onMeasure = null,
    showLeftHand = true,
  } = opts;

  const meter = song.meter || 4;
  const totalMeasures = measureCountOf(song);
  const melody = melodyOf(song);
  const clef = melody.length ? melody[0].clef : (song.clef === 'bass' ? 'bass' : 'treble');

  const el = document.createElement('div');
  el.className = 'scoreline';
  el.dataset.measures = String(totalMeasures);

  const holder = document.createElement('div');
  holder.className = 'scoreline-holder';
  const pager = document.createElement('div');
  pager.className = 'scoreline-pager';
  pager.hidden = true;
  el.append(holder, pager);

  let lhRow = null;
  const lhData = showLeftHand ? leftHandRows(song) : [];
  if (lhData.length) {
    lhRow = document.createElement('div');
    lhRow.className = 'scoreline-lh';
    lhRow.append(Object.assign(document.createElement('span'), { className: 'sl-lh-tag', textContent: '왼손' }));
    lhData.forEach((row) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sl-lh-item';
      b.innerHTML = `<b>${row.measure + 1}</b>${row.text}`;
      b.title = `${row.measure + 1}마디 왼손`;
      b.addEventListener('click', () => {
        showMeasure(row.measure);
        if (onMeasure) onMeasure(row.measure);
      });
      lhRow.append(b);
    });
    el.append(lhRow);
  }

  let perView = 4;
  let page = 0;
  let svg = null;

  function pickPerView(width) {
    if (!width) return 4;
    if (width < 560) return 2;
    return 4;
  }

  /* 좁은 화면에서는 한 마디 폭도 줄여 오선이 너무 작아지지 않게 합니다. */
  const measureWidth = () => (perView <= 2 ? 130 : 200);
  const labelSize = () => (perView <= 2 ? 10.2 : 8.6);

  function draw() {
    holder.innerHTML = '';
    const n = Math.min(perView, totalMeasures);
    const from = page * perView;
    const to = Math.min(totalMeasures, from + n);
    const shown = to - from;
    const Wm = measureWidth();
    const W = X0 + shown * Wm + END;

    svg = svgNode('svg', {
      viewBox: `0 0 ${W} ${H}`,
      class: 'scoreline-svg',
      role: 'img',
      'aria-label': `${song.title} 한 줄 악보 ${from + 1}~${to}마디`,
      preserveAspectRatio: 'xMidYMid meet',
    });

    const lines = svgNode('g', { class: 'sl-lines' });
    for (let i = 0; i < 5; i++) {
      const y = BOTTOM - i * GAP;
      lines.append(svgNode('line', { x1: 16, y1: y, x2: W - 12, y2: y }));
    }

    /* 자리표 */
    const clefs = svgNode('g', { class: 'sl-clefs' });
    if (clef === 'bass') {
      /* 낮은음자리표의 두 점과 고리는 넷째 줄(F3)을 사이에 둡니다.
         한 줄 악보는 BOTTOM 이 첫째 줄(아래)이므로 넷째 줄은 BOTTOM - GAP*3 입니다.
         (예전에는 BOTTOM - GAP 으로 두어 자리표가 두 줄(20단위) 아래로 처져 있었습니다.) */
      clefs.append(svgNode('path', {
        d: BASS_CLEF_PATH,
        transform: bassClefTransform({ left: CLEF_LEFT, fLineY: BOTTOM - GAP * 3, gap: GAP }),
        class: 'sl-clef',
      }));
    } else {
      clefs.append(svgNode('path', {
        d: TREBLE_CLEF_PATH,
        transform: clefTransform({ left: CLEF_LEFT, bottomY: BOTTOM, gap: GAP }),
        class: 'sl-clef',
      }));
    }

    /* 박자표 (곡 첫 줄에만) */
    const sig = svgNode('g', { class: 'sl-time' });
    [String(meter), String(4)].forEach((txt, i) => {
      const t = svgNode('text', {
        x: 68, y: i === 0 ? BOTTOM - GAP * 2 + 1 : BOTTOM - GAP * 0.2,
        'text-anchor': 'middle', class: 'sl-time-num',
      });
      t.textContent = txt;
      if (page === 0) sig.append(t);
    });

    /* 마디 구분선 + 마디 번호 */
    const bars = svgNode('g', { class: 'sl-bars' });
    const nums = svgNode('g', { class: 'sl-nums' });
    for (let i = 1; i <= shown; i++) {
      const x = X0 + i * Wm;
      const last = from + i >= totalMeasures;
      if (last) {
        bars.append(svgNode('line', { x1: x - 4, y1: TOP, x2: x - 4, y2: BOTTOM, class: 'sl-bar is-thin' }));
        bars.append(svgNode('line', { x1: x, y1: TOP, x2: x, y2: BOTTOM, class: 'sl-bar is-thick' }));
      } else {
        bars.append(svgNode('line', { x1: x, y1: TOP, x2: x, y2: BOTTOM, class: 'sl-bar' }));
      }
    }
    for (let i = 0; i < shown; i++) {
      const mi = from + i;
      const t = svgNode('text', {
        x: X0 + i * Wm + 4, y: TOP - 5,
        class: 'sl-mnum', 'data-m': mi,
      });
      t.textContent = String(mi + 1);
      nums.append(t);
    }

    const notesG = svgNode('g', { class: 'sl-notes' });

    for (let i = 0; i < shown; i++) {
      const mi = from + i;
      const measureStart = mi * meter;
      const x0 = X0 + i * Wm;
      melody
        .filter((nt) => {
          const at = nt.at || 0;
          return at >= measureStart && at < measureStart + meter;
        })
        .forEach((nt) => {
          const beat = (nt.at || 0) - measureStart;
          const x = x0 + 12 + (beat / meter) * (Wm - 24);
          const midis = (nt.midis && nt.midis.length ? nt.midis : [nt.midi]).filter((m) => m != null);
          midis.forEach((midi) => {
            notesG.append(drawNote({ ...nt, midi }, x, labels));
          });
        });
    }

    svg.append(lines, clefs, sig, bars, nums, notesG);
    holder.append(svg);

    /* 마디 번호·마디 누르면 그 마디 듣기 */
    svg.addEventListener('click', (e) => {
      const t = e.target.closest('.sl-mnum');
      if (!t || !onMeasure) return;
      const mi = Number(t.dataset.m);
      if (Number.isFinite(mi)) onMeasure(mi);
    });

    drawPager(from, to);
  }

  function drawNote(nt, x, labelsOn) {
    const step = midiToStep(nt.midi, clef);
    const g = svgNode('g', { class: 'sl-note', 'data-midi': nt.midi });
    if (step == null) return g;
    const y = yFor(step);
    const beats = nt.beats ?? 1;

    /* 덧줄 — step 0 은 보표 바로 아래 첫 덧줄 자리(높은음자리표의 가운데 도)라
       줄 하나가 있어야 합니다. */
    if (step <= 0) {
      for (let s = 0; s >= step; s -= 2) {
        g.append(svgNode('line', { x1: x - 11, y1: yFor(s), x2: x + 11, y2: yFor(s), class: 'sl-ledger' }));
      }
    } else if (step > 10) {
      for (let s = 12; s <= step; s += 2) {
        g.append(svgNode('line', { x1: x - 11, y1: yFor(s), x2: x + 11, y2: yFor(s), class: 'sl-ledger' }));
      }
    }

    if (isBlackKey(nt.midi)) {
      const t = svgNode('text', { x: x - 13, y: y + 3.5, 'text-anchor': 'middle', class: 'sl-acc' });
      t.textContent = '♯';
      g.append(t);
    }

    const empty = beats >= 2; // 온음표·2분음표는 비어 있게
    g.append(svgNode('ellipse', {
      cx: x, cy: y, rx: HEAD.rx, ry: HEAD.ry,
      transform: `rotate(${HEAD.deg} ${x} ${y})`,
      class: 'sl-head' + (empty ? ' is-open' : ''),
    }));

    if (beats < 4) {
      const up = step < 6;
      const sx = up ? x + HEAD.rx - 0.9 : x - HEAD.rx + 0.9;
      const len = 23;
      g.append(svgNode('line', {
        x1: sx, y1: up ? y - 1.2 : y + 1.2,
        x2: sx, y2: up ? y - len : y + len,
        class: 'sl-stem',
      }));
      /* 8분음표 깃 */
      if (beats <= 0.5) {
        const tipY = up ? y - len : y + len;
        const dir = up ? 1 : -1;
        g.append(svgNode('path', {
          d: `M ${sx} ${tipY} c 8 ${8 * dir} 10 ${14 * dir} 5 ${19 * dir}`,
          class: 'sl-flag',
        }));
      }
    }

    /* 점음표 */
    if (Math.abs(beats - 1.5) < 0.01 || Math.abs(beats - 3) < 0.01 || Math.abs(beats - 6) < 0.01) {
      g.append(svgNode('circle', { cx: x + HEAD.rx + 4, cy: y, r: 1.7, class: 'sl-dot' }));
    }

    if (labelsOn) {
      /* 계이름은 오선 아래 한 줄에 나란히 붙입니다. 오선 아래로 많이 내려간 음은
         (라3·솔3 처럼 두 줄 이상 아래) 음표·덧줄과 겹치지 않도록 한 줄 더 아래에 붙입니다. */
      const labelY = y > BOTTOM + 12 ? BOTTOM + 40 : BOTTOM + 22;
      const t = svgNode('text', {
        x, y: labelY, 'text-anchor': 'middle', class: 'sl-label',
        style: `font-size:${labelSize()}px`,
      });
      t.textContent = noteLabel(nt.midi);
      g.append(t);
    }
    return g;
  }

  function shownLabel(from, to) {
    if (to - from <= 1) return `${from + 1}마디 / ${totalMeasures}`;
    return `${from + 1}–${to}마디 / ${totalMeasures}`;
  }

  function drawPager(from, to) {
    if (totalMeasures <= perView) {
      pager.hidden = true;
      pager.innerHTML = '';
      return;
    }
    pager.hidden = false;
    pager.innerHTML = '';
    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'sl-page-btn';
    prev.textContent = '‹';
    prev.setAttribute('aria-label', '앞 마디');
    prev.disabled = from <= 0;
    prev.addEventListener('click', () => {
      page = Math.max(0, page - 1);
      draw();
    });
    const label = document.createElement('span');
    label.className = 'sl-page-label';
    label.textContent = shownLabel(from, to);
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'sl-page-btn';
    next.textContent = '›';
    next.setAttribute('aria-label', '뒷 마디');
    next.disabled = to >= totalMeasures;
    next.addEventListener('click', () => {
      page = Math.min(Math.ceil(totalMeasures / perView) - 1, page + 1);
      draw();
    });
    pager.append(prev, label, next);
  }

  function refresh() {
    const width = holder.clientWidth || el.clientWidth || 0;
    const next = pickPerView(width);
    const firstVisible = page * perView;
    if (next !== perView) {
      perView = next;
      page = Math.floor(firstVisible / perView);
    }
    draw();
  }

  function showMeasure(mi) {
    if (mi == null || mi < 0) return;
    const target = Math.floor(mi / perView);
    if (target !== page) {
      page = Math.min(Math.max(target, 0), Math.max(0, Math.ceil(totalMeasures / perView) - 1));
      draw();
    }
  }

  function flashMidi(midi, ms = 300) {
    if (!svg) return;
    svg.querySelectorAll(`.sl-note[data-midi="${midi}"]`).forEach((g) => {
      g.classList.add('is-on');
      clearTimeout(g._t);
      g._t = setTimeout(() => g.classList.remove('is-on'), ms);
    });
  }

  let ro = null;
  if ('ResizeObserver' in window) {
    let lastW = 0;
    ro = new ResizeObserver(() => {
      const w = holder.clientWidth;
      if (!w || Math.abs(w - lastW) < 8) return;
      lastW = w;
      refresh();
    });
    ro.observe(el);
  }

  perView = pickPerView(holder.clientWidth || 900);
  draw();
  requestAnimationFrame(() => { refresh(); });

  return {
    el,
    refresh,
    flashMidi,
    showMeasure,
    get measureIndex() { return page * perView; },
    destroy() { if (ro) ro.disconnect(); el.remove(); },
  };
}
