/* ============================================================
   rhythm.js — 음표·쉼표 그림과 리듬 악보(한 줄 오선)
   모든 길이는 4/4박자를 기준으로 1박 = 4분음표로 계산해요.
   ============================================================ */

const NS = 'http://www.w3.org/2000/svg';

/* 기운 타원의 최외곽 접선점(중심 기준 오프셋). staff.js와 같은 식입니다.
   기둥 바깥면을 이 점에 맞추면 음표 머리와 기둥이 각짐 없이 이어집니다. */
function ellipseTangent(rx, ry, deg) {
  const t = (deg * Math.PI) / 180;
  const dx = Math.hypot(rx * Math.cos(t), ry * Math.sin(t));
  const phi = Math.atan2(-ry * Math.sin(t), rx * Math.cos(t));
  const dy = rx * Math.cos(phi) * Math.sin(t) + ry * Math.sin(phi) * Math.cos(t);
  return { dx, dy };
}

/** 음표/쉼표 길이 사전 (1박 = 4분음표) */
export const VALUES = {
  whole: { id: 'whole', beats: 4, label: '온음표', short: '4박', kind: 'note' },
  half: { id: 'half', beats: 2, label: '2분음표', short: '2박', kind: 'note' },
  quarter: { id: 'quarter', beats: 1, label: '4분음표', short: '1박', kind: 'note' },
  eighth: { id: 'eighth', beats: 0.5, label: '8분음표', short: '반 박', kind: 'note' },
  halfRest: { id: 'halfRest', beats: 2, label: '2분쉼표', short: '2박 쉼', kind: 'rest' },
  quarterRest: { id: 'quarterRest', beats: 1, label: '4분쉼표', short: '1박 쉼', kind: 'rest' },
  eighthRest: { id: 'eighthRest', beats: 0.5, label: '8분쉼표', short: '반 박 쉼', kind: 'rest' },
};

export const valueOf = (id) => VALUES[id] || VALUES.quarter;
export const isRestValue = (id) => !!valueOf(id).kind === 'rest';

function svgNode(tag, attrs = {}) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    n.setAttribute(k, String(v));
  }
  return n;
}

/**
 * 음표 그림. viewBox 0 0 40 60, 머리 중심 y=44.
 * height 를 주면 그 높이에 맞춰 그려요.
 */
export function noteGlyph(kind, { height = 46, color = 'currentColor', cls = '' } = {}) {
  const svg = svgNode('svg', {
    viewBox: '0 0 40 60',
    width: Math.round((height * 40) / 60),
    height,
    class: 'note-glyph' + (cls ? ' ' + cls : ''),
    'aria-hidden': 'true',
  });
  const filled = kind === 'quarter' || kind === 'eighth' || kind === 'eighthRest';
  const ink = color;

  /* 머리: 18,44 중심 · rx 8.4 · ry 6 · -20° */
  const HEAD = { cx: 18, cy: 44, rx: 8.4, ry: 6, deg: -20 };
  const STEM_W = 2.4;
  const STEM_X_SRC = 25.6; // 예전 기둥 x (8분음표 깃 경로의 기준점)

  const addHead = (hollow) => {
    svg.append(svgNode('ellipse', {
      cx: HEAD.cx, cy: HEAD.cy, rx: HEAD.rx, ry: HEAD.ry,
      transform: `rotate(${HEAD.deg} ${HEAD.cx} ${HEAD.cy})`,
      fill: hollow ? 'none' : ink,
      stroke: ink, 'stroke-width': hollow ? STEM_W : 0,
    }));
  };
  /* 기둥은 머리(빈 머리는 테두리 두께만큼 커진) 외곽선의 오른쪽 접선점에
     바깥면을 맞추고, 끝은 타원 안쪽으로 살짝만 넣습니다. */
  const addStem = (topY = 12, hollow = false) => {
    const grow = hollow ? STEM_W / 2 : 0;
    const t = ellipseTangent(HEAD.rx + grow, HEAD.ry + grow, HEAD.deg);
    const x = HEAD.cx + t.dx - STEM_W / 2;
    svg.append(svgNode('line', {
      x1: x, y1: HEAD.cy + t.dy, x2: x, y2: topY,
      stroke: ink, 'stroke-width': STEM_W, 'stroke-linecap': 'round',
    }));
    return x;
  };

  if (kind === 'whole') {
    addHead(true);
  } else if (kind === 'half') {
    addHead(true); addStem(12, true);
  } else if (kind === 'quarter') {
    addHead(false); addStem();
  } else if (kind === 'eighth') {
    addHead(false);
    const sx = addStem(11);
    svg.append(svgNode('path', {
      d: 'M25.6 11 C33 16 33 25 27 30 C31 23 30 17 25.6 15 Z',
      fill: ink,
      transform: `translate(${(sx - STEM_X_SRC).toFixed(2)} 0)`,
    }));
  } else if (kind === 'quarterRest') {
    svg.append(svgNode('path', {
      d: 'M24 13 L17 26 L25 33 L16 47',
      fill: 'none', stroke: ink, 'stroke-width': 4.4,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }));
  } else if (kind === 'halfRest') {
    svg.append(svgNode('rect', { x: 12, y: 29, width: 17, height: 6.4, rx: 1.6, fill: ink }));
  } else if (kind === 'eighthRest') {
    svg.append(svgNode('circle', { cx: 20, cy: 24, r: 3.6, fill: ink }));
    svg.append(svgNode('path', {
      d: 'M23 25 C28 32 24 40 15 44',
      fill: 'none', stroke: ink, 'stroke-width': 2.6, 'stroke-linecap': 'round',
    }));
  } else {
    addHead(false); addStem();
  }
  return svg;
}

/** 음표/쉼표 이름과 박을 담은 작은 카드 (버튼으로 쓰기 좋아요) */
export function valueCard(id, { onClick = null, compact = false } = {}) {
  const v = valueOf(id);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'value-card' + (compact ? ' compact' : '') + (v.kind === 'rest' ? ' is-rest' : '');
  btn.dataset.value = id;
  btn.setAttribute('aria-label', `${v.label} ${v.short}`);
  const fig = document.createElement('span');
  fig.className = 'vc-fig';
  fig.append(noteGlyph(v.id, { height: compact ? 34 : 44 }));
  const txt = document.createElement('span');
  txt.className = 'vc-txt';
  txt.innerHTML = `<b>${v.label}</b><span>${v.short}</span>`;
  btn.append(fig, txt);
  if (onClick) btn.addEventListener('click', () => onClick(id));
  return btn;
}

/**
 * 리듬 악보(한 줄). events: [{ at(절대 박), beats, valueId, rest, midi }]
 * measures 수만큼 마디를 나누고, 마디마다 박자 합계를 표시해요.
 */
export function createRhythmLine({
  events = [], measures = 1, beatsPerMeasure = 4,
  labels = true, showBeats = true, showMeter = '4/4', emptyText = '',
} = {}) {
  const el = document.createElement('div');
  el.className = 'rhythm-strip';

  function render() {
    el.innerHTML = '';
    if (showMeter) {
      const m = document.createElement('div');
      m.className = 'rs-meter';
      m.innerHTML = `<b>${showMeter}</b>`;
      el.append(m);
    }
    const body = document.createElement('div');
    body.className = 'rs-body';

    for (let mi = 0; mi < measures; mi++) {
      const measure = document.createElement('div');
      measure.className = 'rs-measure';
      measure.dataset.measure = String(mi);

      const notes = document.createElement('div');
      notes.className = 'rs-notes';
      const startBeat = mi * beatsPerMeasure;
      const endBeat = startBeat + beatsPerMeasure;
      const inMeasure = events
        .map((ev, i) => ({ ev, i }))
        .filter(({ ev }) => ev.at >= startBeat && ev.at < endBeat - 0.001);
      let used = 0;
      inMeasure.forEach(({ ev, i }) => {
        const v = valueOf(ev.valueId || 'quarter');
        const b = ev.beats ?? v.beats;
        used += b;
        const cell = document.createElement('div');
        cell.className = 'rs-note' + (v.kind === 'rest' ? ' is-rest' : '');
        cell.dataset.index = String(i);
        cell.style.flexGrow = String(b);
        cell.style.flexBasis = '0';
        cell.append(noteGlyph(v.id, { height: 44 }));
        if (labels) {
          const lab = document.createElement('span');
          lab.className = 'rs-lb';
          lab.textContent = v.kind === 'rest' ? v.short : v.short;
          cell.append(lab);
        }
        notes.append(cell);
      });
      const rest = Math.max(0, beatsPerMeasure - used);
      if (rest > 0.001) {
        const gap = document.createElement('div');
        gap.className = 'rs-gap';
        gap.style.flexGrow = String(rest);
        gap.style.flexBasis = '0';
        if (!inMeasure.length && emptyText && mi === 0) gap.textContent = emptyText;
        notes.append(gap);
      }
      measure.append(notes);

      if (showBeats) {
        const beats = document.createElement('div');
        beats.className = 'rs-beats';
        for (let b = 0; b < beatsPerMeasure; b++) {
          const s = document.createElement('span');
          s.textContent = String(b + 1);
          s.className = b === 0 ? 'strong' : '';
          s.style.flexGrow = '1';
          beats.append(s);
        }
        measure.append(beats);
      }
      body.append(measure);
    }
    el.append(body);
  }

  render();

  return {
    el,
    render,
    setOn(index) {
      el.querySelectorAll('.rs-note').forEach((n) => n.classList.toggle('is-on', Number(n.dataset.index) === index));
    },
    clearOn() { el.querySelectorAll('.rs-note.is-on').forEach((n) => n.classList.remove('is-on')); },
    setMeasureOn(mi) {
      el.querySelectorAll('.rs-measure').forEach((m, i) => m.classList.toggle('is-on', i === mi));
    },
    clearMeasure() { el.querySelectorAll('.rs-measure.is-on').forEach((m) => m.classList.remove('is-on')); },
    pulse(index) {
      const cell = el.querySelector(`.rs-note[data-index="${index}"]`);
      if (!cell) return;
      cell.classList.add('is-pulse');
      setTimeout(() => cell.classList.remove('is-pulse'), 260);
    },
  };
}

/** events 배열을 절대 박 위치와 함께 만들어요. values: ['quarter','eighth',...] */
export function patternToEvents(values, { startAt = 0 } = {}) {
  let at = startAt;
  return values.map((id) => {
    const v = valueOf(id);
    const ev = { at, beats: v.beats, valueId: v.id, rest: v.kind === 'rest', midi: 60 };
    at += v.beats;
    return ev;
  });
}

/** 한 마디(또는 여러 마디)의 박 합계 */
export function sumBeats(values) {
  return values.reduce((s, id) => s + valueOf(id).beats, 0);
}
