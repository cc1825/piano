/* ============================================================
   activities.js — 7단계 활동 렌더러
   1 소개 · 2 듣기 · 3 개념 · 4 실제 피아노 · 5 이해 확인 · 6 응용/창작 · 7 정리
   ============================================================ */

import { audio, noteLabel, fullNoteName, isBlackKey, KO_NAMES, EN_NAMES } from './audio.js';
import { createKeyboard, preferredOctaves, preferredStart, rangeForNotes, noteSpanOf } from './keyboard.js';
import { createStaff, stepToMidi, staffPreview } from './staff.js';
import { h, guardianBlock, ICON, icon, confetti } from './ui.js';
import { RHYTHM_ACTIVITIES } from './activities-week3.js';
import { EXTRA_ACTIVITIES } from './activities-extra.js';
import { extraConceptVisual } from './concept-extra.js';
import { allDays } from './curriculum/index.js';
import { createRhythmLine } from './rhythm.js';
import { repertoireForWeek } from './repertoire.js';
import { LATE_ACTIVITIES } from './activities-late.js';

const WHITE = [0, 2, 4, 5, 7, 9, 11];

/* ---------------- 공용 조각 ---------------- */

function stepCard(extraClass = '') {
  return h('div', { class: 'step-card' + (extraClass ? ' ' + extraClass : '') });
}

function progressDots(total, current) {
  const wrap = h('div', { class: 'quiz-dots' });
  for (let i = 0; i < total; i++) wrap.append(h('i', { class: i <= current ? 'on' : '' }));
  return wrap;
}


/* 단계에 필요한 음역을 알면 그 범위에 맞춰 건반을 잡습니다.
   · 넓은 화면(≥640px): 모든 화면 공통 2옥타브 C3~C5
   · 폰(<640px): 그 단계 음이 한 옥타브에 들어오면 1옥타브만 크게,
     두 옥타브에 걸치면 1옥타브 + − / + 옥타브 이동 버튼 */
function lessonKb(step) {
  const oc = preferredOctaves();
  const span = step ? noteSpanOf(step) : null;
  if (!span) return { octaves: oc, startMidi: preferredStart(oc) };
  if (oc === 1) {
    const fit = rangeForNotes(span.lo, span.hi);
    if (fit.octaves === 1) return fit;
    const start = Math.max(36, Math.min(84, 12 * Math.floor(span.lo / 12)));
    return { octaves: 1, startMidi: start, octaveShift: true };
  }
  return { octaves: 2, startMidi: 48 };
}
const pitchClass = (m) => ((m % 12) + 12) % 12;

function noteStyle(ctx) {
  return (ctx.settings && ctx.settings.noteStyle) || 'ko';
}

function lightKeyboard(kb, midi, ms = 240) {
  if (kb && kb.light) kb.light(midi, ms);
}

/* ---------------- 1. 소개 ---------------- */
function routineBlock(step, ctx) {
  const box = h('details', { class: 'routine-box' });
  box.append(h('summary', {},
    h('span', { class: 'routine-badge', text: '준비' }),
    h('span', { text: '오늘의 준비 · 자세 체크 · 지난 시간 · 이번 주 연습곡' }),
    h('span', { class: 'chev', html: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>' })
  ));
  const body = h('div', { class: 'routine-body' });
  box.append(body);

  const checks = [
    '의자와 건반 거리가 편안한가요?',
    '어깨와 손목에 힘이 들어가 있지 않나요?',
    '발이 바닥에 편안히 닿나요?',
  ];
  const checkRow = h('div', { class: 'routine-checks' });
  checks.forEach((text) => {
    const b = h('button', { class: 'routine-check', type: 'button' }, h('i'), h('span', { text }));
    b.addEventListener('click', () => b.classList.toggle('on'));
    checkRow.append(b);
  });
  body.append(h('div', { class: 'routine-label', text: '① 30초 자세와 편안함' }), checkRow);

  const days = allDays(ctx.course);
  const idx = days.findIndex((x) => x.day.id === ctx.day.id);
  const prev = idx > 0 ? days[idx - 1] : null;
  let recall = null;
  const weekNo = (ctx.week && ctx.week.number) || (ctx.course.weeks[0].number);
  if (prev) {
    const staffLs = prev.day.steps.find((s) => s.type === 'staffListen' && s.notes && s.notes.length);
    const listenLs = prev.day.steps.find((s) => s.type === 'listen' && s.items && s.items.length);
    if (staffLs && weekNo >= 3) {
      recall = { label: '지난 시간의 짧은 악보', notes: staffLs.notes.map((m) => ({ midi: m, beats: 0.9 })) };
    } else if (listenLs) {
      const inC4G4 = listenLs.items
        .filter((it) => (it.notes || []).length > 1 && it.notes.every((x) => x.midi == null || (x.midi >= 60 && x.midi <= 67)))
        .sort((a, b) => b.notes.length - a.notes.length)[0];
      const inRange = listenLs.items.find((it) => (it.notes || []).every((x) => x.midi == null || (x.midi >= 60 && x.midi <= 72)));
      const item = inC4G4 || inRange || listenLs.items[listenLs.items.length - 1];
      recall = { label: item.label, notes: item.notes };
    } else if (staffLs) {
      recall = { label: '지난 시간의 짧은 악보', notes: staffLs.notes.map((m) => ({ midi: m, beats: 0.9 })) };
    }
  }
  if (recall) {
    const row = h('div', { class: 'routine-recall' });
    const playBtn = h('button', { class: 'btn ghost btn-sm', type: 'button' }, icon('play'), '다시 들어 보기');
    playBtn.addEventListener('click', () => {
      audio.stopAll();
      audio.sequence(recall.notes, { bpm: 84 });
    });
    row.append(h('div', { class: 'rr-head' },
      h('span', { class: 'routine-label', text: '② 지난 시간 떠올리기' }),
      h('b', { text: `${prev.week.number}주차 Day ${prev.day.number} · ${recall.label}` })
    ), playBtn);
    if (weekNo >= 3) {
      const midis = recall.notes.filter((x) => x.midi != null).map((x) => x.midi);
      if (midis.length) {
        const clef = midis.every((m) => m < 60) ? 'bass' : 'treble';
        row.append(h('div', { class: 'routine-staff' }, staffPreview(midis.slice(0, 6), { clef })));
      }
    }
    if (weekNo >= 4) {
      const evs = Array.from({ length: Math.min(4, recall.notes.length) }, (_, i) => ({ at: i, beats: 1, valueId: 'quarter', midi: 60 }));
      row.append(h('div', { class: 'routine-rhythm' }, createRhythmLine({ events: evs, measures: 1, beatsPerMeasure: 4, labels: false, showMeter: '4/4' }).el));
    }
    body.append(row);
  }

  const song = repertoireForWeek(weekNo);
  const songRow = h('div', { class: 'routine-song' });
  const songBtn = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '연습곡 열기');
  songBtn.addEventListener('click', () => ctx.openSong(weekNo, {
    from: 'lesson', dayId: ctx.day && ctx.day.id, step: ctx.stepIndex,
  }));
  songRow.append(h('div', { class: 'rr-head' },
    h('span', { class: 'routine-label', text: '③ 이번 주 연습곡' }),
    h('b', { text: `${song.title} · ${song.subtitle}` })
  ), songBtn);
  body.append(songRow);
  body.append(h('p', { class: 'routine-skip', text: '바쁜 날에는 건너뛰어도 괜찮아요. 준비는 1~2분이면 충분해요.' }));
  return box;
}

function intro(step, ctx) {
  const el = stepCard();
  if (step.bullets && step.bullets.length) {
    el.append(h('div', { class: 'pill gold' }, icon('spark'), h('span', { text: '이 시간에 하는 것' })));
    const list = h('ul', { class: 'goal-list' });
    step.bullets.forEach((b, i) => {
      list.append(h('li', {}, h('span', { class: 'dot', text: String(i + 1) }), h('span', { text: b })));
    });
    el.append(list);
  }
  if (ctx && ctx.course) el.append(routineBlock(step, ctx));
  el.append(h('div', { class: 'tip-inline' },
    h('span', { class: 'ti', text: '🎹' }),
    h('span', {}, h('b', { text: '준비물 · ' }), '옆에 진짜 피아노(또는 건반)를 두고 시작해요. 이 앱은 대신 연주해 주지 않아요.')
  ));
  const g = guardianBlock(step.guardian);
  if (g) el.append(g);
  return { el, isReady: () => true };
}

/* ---------------- 2. 소리 듣기 ---------------- */
function listen(step) {
  const el = stepCard();
  const played = new Set();
  let currentCard = null;
  let ctxProgress = null;
  el.append(h('div', { class: 'pill' }, icon('speaker'), '카드를 눌러 소리를 들어 보세요'));

  const grid = h('div', { class: 'sound-grid' });
  const cards = [];

  const setPlaying = (card) => {
    cards.forEach((c) => c.classList.remove('playing'));
    if (card) card.classList.add('playing');
  };

  const play = (item, card) => {
    audio.stopAll();
    setPlaying(card);
    currentCard = card;
    played.add(item.label);
    updateHint();
    audio.sequence(item.notes, {
      bpm: item.bpm || 96,
      onEnd: () => { if (currentCard === card) card.classList.remove('playing'); },
    });
    if (ctxProgress) ctxProgress();
  };

  step.items.forEach((item) => {
    const card = h('button', { class: 'sound-card', type: 'button', dataset: { tone: item.tone || 'mid' } },
      h('div', { class: 'sc-top' },
        h('span', { class: 'sc-icon', html: ICON.play }),
        h('span', { class: 'sc-label', text: item.label })
      ),
      h('div', { class: 'sc-desc', text: item.desc || '' }),
      h('div', { class: 'sc-wave' }, [1, 2, 3, 4, 5, 6, 7].map(() => h('i')))
    );
    card.addEventListener('click', () => play(item, card));
    cards.push(card);
    grid.append(card);
  });
  el.append(grid);

  const hint = h('div', { class: 'feedback-line' });
  function updateHint() {
    if (played.size === 0) hint.textContent = '아직 들은 소리가 없어요. 카드를 눌러 보세요.';
    else if (played.size < step.items.length) hint.textContent = `좋아요. ${played.size}개 들었어요. 다른 소리도 들어 볼까요?`;
    else hint.textContent = '모든 소리를 들어 봤어요. 마음에 드는 소리를 한 번 더 들어도 좋아요.';
  }
  updateHint();
  el.append(hint);


  const allBtn = h('button', { class: 'btn ghost btn-sm mt-12', type: 'button' }, icon('play'), '모두 이어서 듣기');
  allBtn.addEventListener('click', () => {
    audio.stopAll();
    let i = 0;
    const next = () => {
      if (i >= step.items.length) { setPlaying(null); return; }
      const item = step.items[i];
      const card = cards[i];
      i++;
      setPlaying(card);
      played.add(item.label);
      updateHint();
      audio.sequence(item.notes, {
        bpm: item.bpm || 96,
        onEnd: () => setTimeout(next, 420),
      });
    };
    next();
  });
  el.append(allBtn);

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => played.size > 0,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); },
  };
}

/* ---------------- 3. 개념 ---------------- */
function miniKeyboard({ octaves = 2, showNames = false, groups = false, markDos = false }) {
  const kb = h('div', { class: 'mini-kbd' });
  const whites = octaves * 7 + 1;
  const ww = 100 / whites;
  const bw = ww * 0.62;
  for (let i = 0; i < whites; i++) {
    const pc = i % 7;
    kb.append(h('div', { class: 'mk-w', style: markDos && pc === 0 ? { color: '#B4855B', fontWeight: '800' } : null },
      showNames ? KO_NAMES[pc] : ''));
  }
  for (let o = 0; o < octaves; o++) {
    [0, 1, 3, 4, 5].forEach((j) => {
      const midi = 60 + o * 12 + WHITE[j] + 1;
      const pc = ((midi % 12) + 12) % 12;
      const is2 = pc === 1 || pc === 3;
      kb.append(h('div', {
        class: 'mk-b',
        style: {
          left: `calc(${((o * 7 + j + 1) / whites) * 100}% - ${bw / 2}%)`,
          width: `${bw}%`,
          background: groups ? (is2 ? 'linear-gradient(#3D5A63,#1D2E34)' : 'linear-gradient(#6B4F33,#3A2A1B)') : null,
        },
      }));
    });
  }
  return kb;
}

function handSvg({ interactive = false, onFinger = null, activeFinger = null } = {}) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 250 180');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '손가락 번호 그림');
  svg.classList.add('hand-fig-svg');

  const fingers = [
    { n: 2, x: 82, y: 44, w: 22, h: 56, rx: 11, tip: [93, 38] },
    { n: 3, x: 110, y: 30, w: 22, h: 70, rx: 11, tip: [121, 24] },
    { n: 4, x: 138, y: 40, w: 22, h: 60, rx: 11, tip: [149, 34] },
    { n: 5, x: 166, y: 58, w: 20, h: 42, rx: 10, tip: [176, 52] },
  ];

  const palm = document.createElementNS(NS, 'rect');
  palm.setAttribute('x', '76'); palm.setAttribute('y', '96');
  palm.setAttribute('width', '112'); palm.setAttribute('height', '62');
  palm.setAttribute('rx', '28');
  palm.setAttribute('fill', '#F3DFC6');
  palm.setAttribute('stroke', '#D2B08A');
  palm.setAttribute('stroke-width', '2');
  svg.append(palm);

  // 엄지
  const thumb = document.createElementNS(NS, 'g');
  if (interactive) thumb.dataset.finger = '1';
  const thumbRect = document.createElementNS(NS, 'rect');
  thumbRect.setAttribute('x', '48'); thumbRect.setAttribute('y', '104');
  thumbRect.setAttribute('width', '22'); thumbRect.setAttribute('height', '52');
  thumbRect.setAttribute('rx', '11');
  thumbRect.setAttribute('fill', '#F3DFC6');
  thumbRect.setAttribute('stroke', '#D2B08A');
  thumbRect.setAttribute('stroke-width', '2');
  thumbRect.setAttribute('transform', 'rotate(-30 59 130)');
  thumb.append(thumbRect);
  svg.append(thumb);

  fingers.forEach((f) => {
    const g = document.createElementNS(NS, 'g');
    if (interactive) g.dataset.finger = String(f.n);
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', f.x); r.setAttribute('y', f.y);
    r.setAttribute('width', f.w); r.setAttribute('height', f.h);
    r.setAttribute('rx', f.rx);
    r.setAttribute('fill', '#F3DFC6');
    r.setAttribute('stroke', '#D2B08A');
    r.setAttribute('stroke-width', '2');
    g.append(r);
    svg.append(g);
  });

  const badges = [
    { n: 1, x: 44, y: 96 },
    { n: 2, x: 93, y: 26 },
    { n: 3, x: 121, y: 12 },
    { n: 4, x: 149, y: 22 },
    { n: 5, x: 176, y: 40 },
  ];
  badges.forEach((b) => {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', b.x); c.setAttribute('cy', b.y); c.setAttribute('r', '13');
    c.setAttribute('fill', activeFinger === b.n ? '#B4855B' : '#FFFDF8');
    c.setAttribute('stroke', '#B4855B');
    c.setAttribute('stroke-width', '1.6');
    c.dataset.badge = String(b.n);
    svg.append(c);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', b.x); t.setAttribute('y', b.y + 4.5);
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('font-size', '13');
    t.setAttribute('font-weight', '800');
    t.setAttribute('fill', activeFinger === b.n ? '#FFF8EE' : '#8B5F3B');
    t.textContent = String(b.n);
    t.dataset.badge = String(b.n);
    svg.append(t);
  });

  if (interactive) {
    svg.style.cursor = 'pointer';
    svg.querySelectorAll('[data-finger]').forEach((g) => {
      g.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (onFinger) onFinger(Number(g.dataset.finger));
      });
    });
  }
  return svg;
}

function conceptVisual(kind) {
  const wrap = h('div', { class: 'concept-visual' });
  if (kind === 'updown') {
    wrap.append(miniKeyboard({ octaves: 2 }));
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '왼쪽 · 낮아요' }),
      h('span', { class: 'grad' }),
      h('span', { text: '높아요 · 오른쪽' })
    ));
  } else if (kind === 'pattern') {
    wrap.append(miniKeyboard({ octaves: 2, groups: true }));
    wrap.append(h('div', { class: 'group-legend on', style: { display: 'flex' } },
      h('span', {}, h('i', { class: 'sw-2' }), '검은 건반 2개 그룹'),
      h('span', {}, h('i', { class: 'sw-3' }), '검은 건반 3개 그룹'),
      h('span', { class: 'tiny muted' }, '2 → 3 → 2 → 3 반복')
    ));
  } else if (kind === 'names') {
    wrap.append(miniKeyboard({ octaves: 2, showNames: true, markDos: true }));
    wrap.append(h('div', { class: 'arrow-strip' }, h('span', { text: '도레미파솔라시 · 시 다음엔 다시 도' })));
  } else if (kind === 'rhythm') {
    const grid = h('div', { class: 'seq-grid' });
    [['길게', 'long'], ['짧게', ''], ['쉼', 'rest'], ['길게', 'long']].forEach(([txt, cls]) => {
      grid.append(h('div', { class: 'seq-slot ' + cls },
        h('span', { class: 'sn', text: cls === 'rest' ? '쉼' : '1' }),
        h('span', { class: 'sd', text: txt })
      ));
    });
    wrap.append(grid);
    wrap.append(h('div', { class: 'arrow-strip' }, h('span', { text: '박자 위에 소리의 길이를 놓아요' })));
  } else if (kind === 'melody') {
    const pts = [0, 1, 2, 3, 4, 3, 2, 1, 0];
    const W = 300, H = 86;
    const stepX = W / (pts.length - 1);
    const yFor = (p) => H - 14 - (p / 4) * (H - 28);
    const poly = pts.map((p, i) => `${(i * stepX).toFixed(1)},${yFor(p).toFixed(1)}`).join(' ');
    wrap.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="86" aria-label="올라갔다 내려오는 멜로디">
      <polyline points="${poly}" fill="none" stroke="#B4855B" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      ${pts.map((p, i) => `<circle cx="${(i * stepX).toFixed(1)}" cy="${yFor(p).toFixed(1)}" r="5" fill="#FFFDF8" stroke="#B4855B" stroke-width="2"/>`).join('')}
    </svg>`;
    wrap.append(h('div', { class: 'arrow-strip' }, h('span', { text: '올라가면 밝게 · 내려오면 포근하게' })));
  } else if (kind === 'compose') {
    const steps = ['음 3~5개 고르기', '순서 정하기', '리듬 정하기', '반복하고 제목 붙이기'];
    const grid = h('div', { class: 'concept-points' });
    steps.forEach((s, i) => {
      grid.append(h('div', { class: 'concept-point' },
        h('span', { class: 'cp-ic', text: String(i + 1) }),
        h('span', { text: s })
      ));
    });
    wrap.append(grid);
  } else if (kind === 'hand') {
    const fig = h('div', { class: 'hand-fig' }, handSvg());
    wrap.append(fig);
    wrap.append(h('div', { class: 'arrow-strip' }, h('span', { text: '1 엄지 · 2 집게 · 3 가운데 · 4 약지 · 5 새끼' })));
  } else if (kind === 'findC') {
    wrap.append(miniKeyboard({ octaves: 2, showNames: true, markDos: true }));
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '검은 건반 2개 왼쪽 = 도' }),
      h('span', { class: 'grad' }),
      h('span', { text: '도는 여러 개' })
    ));
  } else if (kind === 'stairs') {
    const names = ['도', '레', '미', '파', '솔'];
    const stair = h('div', { class: 'stair-row' });
    names.forEach((nm, i) => {
      stair.append(h('div', { class: 'stair' + (i === names.length - 1 ? ' top' : '') },
        h('i', { style: { height: (26 + i * 16) + 'px' } }),
        h('span', { text: nm })
      ));
    });
    wrap.append(stair);
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '← 내려가면 낮아요' }),
      h('span', { text: '올라가면 높아요 →' })
    ));
  } else if (kind === 'sameDiff') {
    const row = h('div', { class: 'sd-row' });
    const pair = (a, b, label, cls) => h('div', { class: 'sd-pair ' + cls },
      h('div', { class: 'sd-notes' }, h('span', { text: a }), h('span', { class: 'sd-dash', text: '·' }), h('span', { text: b })),
      h('div', { class: 'sd-label', text: label })
    );
    row.append(pair('도', '도', '같아요 · 반복', 'same'), pair('도', '솔', '달라요 · 변화', 'diff'));
    wrap.append(row);
  } else if (kind === 'interval') {
    const mkRow = (names, label, cls) => {
      const row = h('div', { class: 'iv-row ' + cls });
      row.append(h('div', { class: 'iv-label', text: label }));
      const chips = h('div', { class: 'iv-chips' });
      names.forEach((nm, i) => {
        chips.append(h('span', { class: 'iv-chip', text: nm }));
        if (i < names.length - 1) chips.append(h('span', { class: 'iv-gap', text: cls === 'seq' ? '–' : '↗' }));
      });
      row.append(chips);
      return row;
    };
    wrap.append(mkRow(['도', '레', '미'], '한 칸씩 (순차)', 'seq'));
    wrap.append(mkRow(['도', '미', '솔'], '건너뛰기 (도약)', 'leap'));
  } else if (kind === 'staff') {
    const staff = createStaff({ notes: [60, 62, 64, 65, 67], labels: true, interactive: false, maxNotes: 5, ariaLabel: '도레미파솔이 그려진 오선' });
    wrap.append(staff.el);
    wrap.append(h('div', { class: 'arrow-strip' }, h('span', { text: '위에 있을수록 높은 소리 · 맨 앞 고리는 높은음자리표' })));
  } else if (kind === 'staffKey') {
    const pair = h('div', { class: 'sk-pair' });
    const staff = createStaff({ notes: [64], labels: true, interactive: false, compact: true, maxNotes: 4, ariaLabel: '미 음표 하나가 그려진 오선' });
    const kbdBox = h('div', { class: 'sk-kbd' });
    const kbd = createKeyboard({ labels: true, ariaLabel: '가운데 도부터 한 옥타브 건반' });
    kbdBox.append(kbd.el, h('div', { class: 'tiny muted center', text: '미 건반이 빛나요' }));
    requestAnimationFrame(() => kbd.setHint(64));
    pair.append(h('div', { class: 'sk-col' }, h('div', { class: 'sk-cap', text: '악보' }), staff.el),
      h('div', { class: 'sk-arrow', text: '↔' }),
      h('div', { class: 'sk-col' }, h('div', { class: 'sk-cap', text: '건반' }), kbdBox));
    wrap.append(pair);
  } else if (kind === 'composeStaff') {
    const staff = createStaff({
      notes: [60, 62, 64, 67, 60], labels: false, interactive: false,
      maxNotes: 5, ariaLabel: '순서와 간격을 보여 주는 예시 오선',
    });
    wrap.append(staff.el);
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '올라가고 · 건너뛰고 · 돌아오기' }),
      h('span', { text: '순서와 간격을 정해요' })
    ));
  } else {
    const extra = extraConceptVisual(kind);
    if (extra) wrap.append(extra);
  }
  return wrap;
}

function concept(step) {
  const el = stepCard();
  (step.paragraphs || []).forEach((p) => el.append(h('p', { class: 'step-p', text: p })));
  if (step.visual) el.append(conceptVisual(step.visual));
  if (step.points && step.points.length) {
    const list = h('div', { class: 'concept-points' });
    step.points.forEach((p, i) => {
      list.append(h('div', { class: 'concept-point' },
        h('span', { class: 'cp-ic', text: String(i + 1) }),
        h('span', { text: p })
      ));
    });
    el.append(list);
  }
  const g = guardianBlock(step.guardian);
  if (g) el.append(g);
  return { el, isReady: () => true };
}

/* ---------------- 4. 실제 피아노 ---------------- */
function practice(step, ctx) {
  const el = stepCard('practice-card');
  const already = !!ctx.store.practiceFor(ctx.day.id, step.id);
  let done = already;

  el.append(h('p', { class: 'practice-task', style: { fontSize: '17px', fontWeight: '800', lineHeight: '1.5', letterSpacing: '-.025em' }, text: step.task }));
  const list = h('ol', { class: 'practice-list' });
  (step.steps || []).forEach((s) => list.append(h('li', {}, h('span', { text: s }))));
  el.append(list);
  if (step.note) {
    el.append(h('div', { class: 'tip-inline' }, h('span', { class: 'ti', text: '💡' }), h('span', { text: step.note })));
  }

  const row = h('div', { class: 'practice-done' });
  const msg = h('p', { text: done ? '이미 해 본 활동으로 기록되어 있어요.' : '진짜 피아노에서 해 봤다면 아래 버튼을 눌러 주세요.' });
  const btn = h('button', { class: 'btn primary btn-sm', type: 'button' }, done ? '해봤어요 ✓' : '해봤어요');
  if (done) { btn.disabled = true; }
  btn.addEventListener('click', () => {
    done = true;
    ctx.store.addPractice(ctx.day.id, step.id, step.task);
    msg.textContent = '진짜 피아노에서 해 본 활동으로 기록했어요.';
    btn.textContent = '해봤어요 ✓';
    btn.disabled = true;
    if (ctx.onProgress) ctx.onProgress();
  });
  row.append(msg, btn);
  el.append(row);

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return { el, isReady: () => done };
}

/* ---------------- 5-1. 퀴즈 ---------------- */
function quiz(step) {
  const el = stepCard();
  const qs = step.questions;
  let qi = 0;
  const answered = new Set();
  const wrong = {};
  let done = false;
  let ctxProgress = () => {};

  if (step.intro) el.append(h('p', { class: 'step-p', style: { marginTop: '0', marginBottom: '10px' }, text: step.intro }));
  const head = h('div', { class: 'quiz-head' });
  const body = h('div');
  el.append(head, body);

  function playSound(q) {
    audio.stopAll();
    if (q.kind === 'audioCompare' || q.kind === 'compareSame') {
      const seqA = (q.a || {}).notes || [];
      const seqB = (q.b || {}).notes || [];
      const durA = seqA.reduce((s, n) => s + (n.beats || 1), 0) * (60 / 96);
      audio.sequence(seqA, { bpm: 96, onEnd: () => setTimeout(() => audio.sequence(seqB, { bpm: 96 }), 260) });
      return durA;
    }
    if (q.kind === 'soundChoice') {
      audio.sequence(q.sound.notes, { bpm: q.sound.bpm || 88 });
    }
    return 0;
  }

  function render() {
    head.innerHTML = '';
    head.append(progressDots(qs.length, qi));
    body.innerHTML = '';
    const q = qs[qi];
    const answeredThis = answered.has(qi);

    body.append(h('p', { class: 'quiz-q', text: q.prompt }));
    if (q.kind === 'audioCompare') {
      body.append(h('p', { class: 'quiz-sub', text: '소리 A와 소리 B를 차례로 들려줘요.' }));
      const listenBtn = h('button', { class: 'btn btn-sm mt-12', type: 'button' }, icon('speaker'), '다시 듣기');
      listenBtn.addEventListener('click', () => playSound(q));
      body.append(listenBtn);
    } else if (q.kind === 'compareSame') {
      const listenBtn = h('button', { class: 'btn btn-sm mt-12', type: 'button' }, icon('speaker'), '두 소리 다시 듣기');
      listenBtn.addEventListener('click', () => playSound(q));
      body.append(listenBtn);
    } else if (q.kind === 'soundChoice') {
      const listenBtn = h('button', { class: 'btn btn-sm mt-12', type: 'button' }, icon('speaker'), '다시 듣기');
      listenBtn.addEventListener('click', () => playSound(q));
      body.append(listenBtn);
    }

    const optsWrap = h('div', { class: 'quiz-options' });
    const options = q.kind === 'audioCompare'
      ? ['소리 A', '소리 B']
      : (q.options || (q.kind === 'compareSame' ? ['같아요', '달라요'] : []));
    const keys = ['A', 'B', 'C', 'D'];
    options.forEach((label, idx) => {
      const btn = h('button', { class: 'opt', type: 'button' },
        h('span', { class: 'opt-key', text: keys[idx] }),
        h('span', { text: label })
      );
      if (q.kind === 'audioCompare') {
        btn.append(h('span', { class: 'opt-note', text: '들려줘요' }));
        // 선택 전 미리 듣기용 작은 스피커
        btn.addEventListener('click', () => choose(idx, btn));
      } else {
        btn.addEventListener('click', () => choose(idx, btn));
      }
      optsWrap.append(btn);
    });
    body.append(optsWrap);

    const fb = h('div');
    body.append(fb);

    if (answeredThis) {
      optsWrap.querySelectorAll('.opt').forEach((b, i) => {
        b.classList.add('is-right');
        if (i !== q.answer) b.style.opacity = '.55';
      });
      fb.append(h('div', { class: 'quiz-feedback' }, h('span', { class: 'qf-ic', text: '✓' }), h('span', { text: q.explain })));
      const nextBtn = h('button', { class: 'btn primary btn-sm mt-12', type: 'button' },
        qi < qs.length - 1 ? '다음 문제' : '확인 끝');
      nextBtn.addEventListener('click', () => {
        if (qi < qs.length - 1) { qi++; render(); }
        else { finish(); }
      });
      fb.append(nextBtn);
    }

    function choose(idx, btn) {
      if (answered.has(qi)) return;
      if (q.kind === 'audioCompare' && !answered.has(qi)) {
        // 고르기 전에 그 소리만 살짝 들려주기
        audio.stopAll();
        audio.sequence((idx === 0 ? q.a : q.b).notes, { bpm: 96 });
      }
      if (idx === q.answer) {
        answered.add(qi);
        if (ctxProgress) ctxProgress();
        audio.stopAll();
        audio.sequence([{ midi: 72, beats: 0.4 }, { midi: 76, beats: 0.4 }, { midi: 79, beats: 0.8 }], { bpm: 120 });
        render();
      } else {
        wrong[qi] = (wrong[qi] || 0) + 1;
        btn.classList.add('is-wrong');
        setTimeout(() => btn.classList.remove('is-wrong'), 900);
        fb.innerHTML = '';
        fb.append(h('div', { class: 'quiz-feedback retry' },
          h('span', { class: 'qf-ic', text: '↺' }),
          h('span', { text: wrong[qi] >= 2 ? `정답은 "${options[q.answer]}"이에요. 다시 들어 보고 골라 볼까요?` : '조금 달라요. 다시 들어 보고 골라 볼까요?' })
        ));
        if (wrong[qi] >= 2) {
          const correct = optsWrap.querySelectorAll('.opt')[q.answer];
          if (correct) correct.classList.add('is-right');
        }
      }
    }
  }

  function finish() {
    done = true;
    body.innerHTML = '';
    head.innerHTML = '';
    head.append(progressDots(qs.length, qs.length));
    body.append(h('div', { class: 'quiz-feedback' },
      h('span', { class: 'qf-ic', text: '✓' }),
      h('span', { text: '모두 확인했어요. 다음 단계로 넘어가도 좋아요.' })
    ));
    if (ctxProgress) ctxProgress();
  }

  render();

  if (qs[0] && (qs[0].kind === 'audioCompare' || qs[0].kind === 'compareSame' || qs[0].kind === 'soundChoice')) {
    setTimeout(() => { if (audio.running) playSound(qs[0]); }, 420);
  }

  return {
    el,
    isReady: () => done || answered.size === qs.length,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); },
  };
}

/* ---------------- 5-2. 건반 찾기 ---------------- */
function findKey(step, ctx) {
  const el = stepCard();
  const targets = step.targets.slice();
  let idx = 0;
  let tries = 0;
  let done = false;
  let ctxProgress = () => {};

  const missionBox = h('div', { class: 'mission' });
  const missionText = h('div', { class: 'm-text' });
  const missionCount = h('span', { class: 'm-count' });
  missionBox.append(h('span', { class: 'm-ic', text: '🔎' }),
    h('div', { style: { flex: '1', minWidth: '0' } }, h('div', { class: 'm-label', text: '찾아 주세요' }), missionText),
    missionCount);
  el.append(missionBox);
  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const kb = createKeyboard({
    ...lessonKb(step), noteStyle: noteStyle(ctx),
    onKey: (midi) => {
      if (done) return;
      audio.play(midi, { dur: 1.0, vel: 0.85 });
      const target = targets[idx];
      if (pitchClass(midi) === pitchClass(target) && target != null) {
        tries = 0;
        kb.clearHint();
        feedback.innerHTML = '';
        feedback.append(h('span', { text: `${noteLabel(midi, noteStyle(ctx))}, 맞아요!` }));
        idx++;
        if (idx >= targets.length) {
          done = true;
          missionBox.innerHTML = '';
          missionBox.append(h('span', { class: 'm-ic', text: '🎉' }),
            h('div', {}, h('div', { class: 'm-label', text: '모두 찾았어요' }), h('div', { class: 'm-text', text: '건반 탐정 성공!' })));
          el.append(h('div', { class: 'mission-ok' }, h('span', { html: ICON.check }), '다섯 음을 모두 찾았어요.'));
          if (ctxProgress) ctxProgress();
        } else {
          renderMission();
        }
      } else {
        tries++;
        feedback.innerHTML = '';
        feedback.append(h('span', { text: `${noteLabel(midi, noteStyle(ctx))}였어요. ${noteLabel(target, noteStyle(ctx))}를 찾아볼까요?` }));
        if (tries >= 2) kb.setHint(target);
      }
    },
  });
  el.append(h('div', { class: 'keyboard-wrap' }, kb.el));

  const feedback = h('div', { class: 'feedback-line' });
  el.append(feedback);

  function renderMission() {
    const t = targets[idx];
    missionText.innerHTML = '';
    missionText.append(h('b', { text: noteLabel(t, noteStyle(ctx)) }));
    missionCount.textContent = `${idx + 1} / ${targets.length}`;
  }
  renderMission();

  return {
    el,
    isReady: () => done,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { kb.destroy(); audio.stopAll(); },
  };
}

/* ---------------- 5-3. 그룹 찾기 ---------------- */
function findGroup(step, ctx) {
  const el = stepCard();
  const missions = step.missions;
  let idx = 0;
  let tries = 0;
  let done = false;
  let ctxProgress = () => {};

  const missionBox = h('div', { class: 'mission' });
  const missionText = h('div', { class: 'm-text' });
  const missionCount = h('span', { class: 'm-count' });
  missionBox.append(h('span', { class: 'm-ic', text: '🔍' }),
    h('div', { style: { flex: '1', minWidth: '0' } }, h('div', { class: 'm-label', text: '찾아 주세요' }), missionText),
    missionCount);
  el.append(missionBox);
  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const groupOf = (midi) => {
    const pc = ((midi % 12) + 12) % 12;
    if (pc === 1 || pc === 3) return 2;
    if (pc === 6 || pc === 8 || pc === 10) return 3;
    return 0;
  };

  const kb = createKeyboard({
    ...lessonKb(step), noteStyle: noteStyle(ctx), showGroups: true,
    onKey: (midi) => {
      if (done) return;
      audio.play(midi, { dur: 0.9, vel: 0.8 });
      const m = missions[idx];
      if (!isBlackKey(midi)) {
        feedback.innerHTML = '';
        feedback.append(h('span', { text: '흰 건반이에요. 검은 건반을 눌러 볼까요?' }));
        return;
      }
      const g = groupOf(midi);
      if (g === m.group) {
        tries = 0;
        kb.clearHint();
        feedback.innerHTML = '';
        feedback.append(h('span', { text: `맞아요! ${m.group}개 그룹이에요.` }));
        idx++;
        if (idx >= missions.length) {
          done = true;
          missionBox.innerHTML = '';
          missionBox.append(h('span', { class: 'm-ic', text: '🎉' }),
            h('div', {}, h('div', { class: 'm-label', text: '모두 찾았어요' }), h('div', { class: 'm-text', text: '건반 탐정 성공!' })));
          el.append(h('div', { class: 'mission-ok' }, h('span', { html: ICON.check }), '2개 그룹과 3개 그룹을 모두 찾았어요.'));
          if (ctxProgress) ctxProgress();
        } else renderMission();
      } else {
        tries++;
        feedback.innerHTML = '';
        feedback.append(h('span', { text: `여기는 ${g}개 그룹이에요. ${m.group}개 그룹을 찾아볼까요?` }));
        if (tries >= 2) {
          const any = Array.from(kb.keys.keys()).find((midi2) => isBlackKey(midi2) && groupOf(midi2) === m.group);
          if (any != null) kb.setHint(any);
        }
      }
    },
  });
  el.append(h('div', { class: 'keyboard-wrap' }, kb.el));

  const legend = h('div', { class: 'group-legend on', style: { display: 'flex' } },
    h('span', {}, h('i', { class: 'sw-2' }), '2개 그룹'),
    h('span', {}, h('i', { class: 'sw-3' }), '3개 그룹')
  );
  el.append(legend);

  const feedback = h('div', { class: 'feedback-line' });
  el.append(feedback);

  function renderMission() {
    const m = missions[idx];
    missionText.innerHTML = '';
    missionText.append(h('b', { text: m.text }));
    missionCount.textContent = `${idx + 1} / ${missions.length}`;
  }
  renderMission();

  return {
    el,
    isReady: () => done,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { kb.destroy(); audio.stopAll(); },
  };
}

/* ---------------- 6-1. 좋아하는 소리 고르기 ---------------- */
function freePick(step, ctx) {
  const el = stepCard();
  const picked = [];
  const count = step.count || 3;
  let saved = null;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));
  if (step.hint) el.append(h('div', { class: 'tip-inline' }, h('span', { class: 'ti', text: '🎧' }), h('span', { text: step.hint })));

  const slots = h('div', { class: 'pick-slots', style: { display: 'flex', gap: '9px', marginTop: '14px', flexWrap: 'wrap' } });
  const kb = createKeyboard({
    ...lessonKb(step), noteStyle: noteStyle(ctx),
    onKey: (midi) => {
      if (!kb || kb.pressedMidis().length <= 1) audio.stopAll();
      audio.play(midi, { dur: 1.0, vel: 0.85 });
      if (picked.length < count) {
        picked.push(midi);
        renderSlots();
      } else {
        note.textContent = `${count}개를 다 골랐어요. "다시 고르기"를 눌러 새로 고를 수 있어요.`;
      }
    },
  });
  el.append(h('div', { class: 'keyboard-wrap' }, kb.el));

  const note = h('div', { class: 'feedback-line' });
  el.append(slots);

  const actions = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '12px' } });
  const playBtn = h('button', { class: 'btn btn-sm', type: 'button' }, icon('play'), '고른 소리 듣기');
  const resetBtn = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '다시 고르기');
  const saveBtn = h('button', { class: 'btn primary btn-sm', type: 'button' }, '이 소리로 정하기');
  actions.append(playBtn, resetBtn, saveBtn);
  el.append(actions, note);

  playBtn.addEventListener('click', () => {
    if (!picked.length) return;
    audio.stopAll();
    audio.sequence(picked.map((m) => ({ midi: m, beats: 0.85 })), { bpm: 72 });
  });
  resetBtn.addEventListener('click', () => {
    picked.length = 0;
    saved = null;
    saveBtn.disabled = false;
    saveBtn.textContent = '이 소리로 정하기';
    note.textContent = '';
    renderSlots();
    if (ctxProgress) ctxProgress();
  });
  saveBtn.addEventListener('click', () => {
    if (picked.length < count) return;
    const comp = ctx.store.upsertComposition({
      dayId: ctx.day.id, source: 'freeplay',
      title: step.title2 || '나의 세 가지 소리',
      notes: picked.map((m) => ({ midi: m, beats: 0.85 })),
    });
    saved = comp;
    saveBtn.disabled = true;
    saveBtn.textContent = '저장했어요 ✓';
    note.innerHTML = '';
    note.append(h('span', { html: ICON.check }), h('span', { text: '학습 기록에 저장했어요. 학습 기록 탭에서 다시 들을 수 있어요.' }));
    const again = h('button', { class: 'btn ghost btn-sm', type: 'button', style: { marginLeft: '8px' } }, icon('play'), '다시 듣기');
    again.addEventListener('click', () => {
      audio.stopAll();
      audio.sequence(comp.notes.map((n) => ({ midi: n.midi, beats: n.beats })), { bpm: 72 });
    });
    note.append(again);
    if (ctxProgress) ctxProgress();
  });

  function renderSlots() {
    slots.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const m = picked[i];
      slots.append(h('div', {
        class: 'pick-slot',
        style: {
          width: '66px', height: '66px', borderRadius: '18px', display: 'grid', placeItems: 'center',
          background: m != null ? 'var(--accent-soft)' : 'var(--cream)',
          border: m != null ? '1.5px solid var(--wood-soft)' : '1.5px dashed var(--line)',
          fontWeight: '800', fontSize: m != null ? '19px' : '13px',
          color: m != null ? 'var(--wood-dark)' : 'var(--ink-faint)',
          letterSpacing: '-.03em',
        },
        text: m != null ? noteLabel(m, noteStyle(ctx)) : String(i + 1),
      }));
    }
    if (picked.length === count) {
      note.textContent = '세 소리를 모두 골랐어요. 한 번에 들어 볼까요?';
      saveBtn.disabled = false;
    } else {
      saveBtn.disabled = true;
    }
  }
  renderSlots();

  return {
    el,
    isReady: () => !!saved,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { kb.destroy(); audio.stopAll(); },
  };
}

/* ---------------- 6-2. 그룹 패턴 놀이 ---------------- */
function patternPlay(step, ctx) {
  const el = stepCard();
  const goalTwo = step.goalTwo || 5;
  const goalThree = step.goalThree || 5;
  let two = 0, three = 0, done = false;
  const taps = [];
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const bars = h('div', { style: { display: 'grid', gap: '9px', marginTop: '14px' } });
  const barTwo = h('div', { class: 'pbar' });
  const barThree = h('div', { class: 'pbar' });
  const makeBar = (label, color) => {
    const row = h('div', { class: 'pbar', style: { display: 'flex', alignItems: 'center', gap: '10px' } });
    const track = h('div', { style: { flex: '1', height: '12px', borderRadius: '999px', background: 'var(--cream-3)', overflow: 'hidden' } });
    const fill = h('i', { style: { display: 'block', height: '100%', width: '0%', background: color, transition: 'width .25s ease', borderRadius: '999px' } });
    track.append(fill);
    const cnt = h('span', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)', minWidth: '42px', textAlign: 'right' } });
    row.append(h('span', { class: 'tiny', style: { fontWeight: '800', minWidth: '72px', color: 'var(--ink-soft)' }, text: label }), track, cnt);
    return { row, fill, cnt };
  };
  const b2 = makeBar('2개 그룹', '#3D5A63');
  const b3 = makeBar('3개 그룹', '#8B5F3B');
  bars.append(b2.row, b3.row);
  el.append(bars);

  const groupOf = (midi) => {
    const pc = ((midi % 12) + 12) % 12;
    if (pc === 1 || pc === 3) return 2;
    if (pc === 6 || pc === 8 || pc === 10) return 3;
    return 0;
  };

  const kb = createKeyboard({
    ...lessonKb(step), noteStyle: noteStyle(ctx), showGroups: true,
    onKey: (midi) => {
      audio.play(midi, { dur: 0.8, vel: 0.8 });
      const g = groupOf(midi);
      if (!g) return;
      taps.push({ midi, g });
      if (taps.length > 14) taps.shift();
      if (g === 2) two = Math.min(goalTwo, two + 1);
      else three = Math.min(goalThree, three + 1);
      renderBars();
      if (two >= goalTwo && three >= goalThree && !done) finish();
    },
  });
  el.append(h('div', { class: 'keyboard-wrap' }, kb.el));

  const legend = h('div', { class: 'group-legend on', style: { display: 'flex' } },
    h('span', {}, h('i', { class: 'sw-2' }), '2개 그룹'),
    h('span', {}, h('i', { class: 'sw-3' }), '3개 그룹')
  );
  el.append(legend);

  const feedback = h('div', { class: 'feedback-line' });
  el.append(feedback);

  const reset = h('button', { class: 'btn ghost btn-sm mt-12', type: 'button' }, '처음부터 다시');
  reset.addEventListener('click', () => {
    two = 0; three = 0; done = false; taps.length = 0;
    renderBars();
    feedback.textContent = '';
    reset.style.display = 'none';
    if (ctxProgress) ctxProgress();
  });
  el.append(reset);
  reset.style.display = 'none';

  function renderBars() {
    b2.fill.style.width = Math.round((two / goalTwo) * 100) + '%';
    b3.fill.style.width = Math.round((three / goalThree) * 100) + '%';
    b2.cnt.textContent = `${two} / ${goalTwo}`;
    b3.cnt.textContent = `${three} / ${goalThree}`;
  }
  renderBars();

  function finish() {
    done = true;
    feedback.innerHTML = '';
    feedback.append(h('span', { html: ICON.check }), h('span', { text: '신호 완성! 내가 누른 순서를 그대로 들려줄게요.' }));
    reset.style.display = '';
    const steps = taps.map((t) => ({ midi: t.midi, beats: 0.62 }));
    setTimeout(() => { audio.stopAll(); audio.sequence(steps, { bpm: 120 }); }, 400);
    confetti(el, 16);
    if (ctxProgress) ctxProgress();
  }

  return {
    el,
    isReady: () => done,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { kb.destroy(); audio.stopAll(); },
  };
}

/* ---------------- 6-3. 멜로디 따라 치기 ---------------- */
function guidedMelody(step, ctx) {
  const el = stepCard();
  const seq = step.sequence.slice();
  const tempos = step.tempos && step.tempos.length ? step.tempos : [{ label: '보통', bpm: 84 }];
  let tempoIdx = 0;
  let pos = 0;
  const doneTempos = new Set();
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const tempoRow = h('div', { class: 'kbd-toolbar' });
  let tempoSeg = null;
  if (tempos.length > 1) {
    tempoSeg = h('div', { class: 'seg' });
    tempos.forEach((t, i) => {
      const b = h('button', { type: 'button', class: i === 0 ? 'on' : '', text: t.label });
      b.addEventListener('click', () => { tempoIdx = i; pos = 0; renderChips(); updateTempoSeg(); });
      tempoSeg.append(b);
    });
    tempoRow.append(tempoSeg);
  }
  const listenBtn = h('button', { class: 'btn btn-sm', type: 'button' }, icon('play'), step.listenLabel || '먼저 들어 보기');
  listenBtn.addEventListener('click', () => {
    audio.stopAll();
    audio.sequence(seq.map((m) => ({ midi: m, beats: 1 })), {
      bpm: tempos[tempoIdx].bpm,
      onStep: (i) => kb.light(seq[i], 260),
    });
  });
  tempoRow.append(listenBtn);
  const restartBtn = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '처음부터');
  restartBtn.addEventListener('click', () => { pos = 0; renderChips(); });
  tempoRow.append(restartBtn);
  el.append(tempoRow);

  const chipsRow = h('div', { class: 'melody-chips', style: { display: 'flex', gap: '7px', flexWrap: 'wrap', marginTop: '14px' } });
  el.append(chipsRow);

  const status = h('div', { class: 'feedback-line' });
  el.append(status);

  const kb = createKeyboard({
    ...lessonKb(step), noteStyle: noteStyle(ctx),
    onKey: (midi) => {
      if (!kb || kb.pressedMidis().length <= 1) audio.stopAll();
      audio.play(midi, { dur: 0.95, vel: 0.85 });
      if (doneTempos.size >= tempos.length) return;
      if (pitchClass(midi) === pitchClass(seq[pos])) {
        pos++;
        if (pos >= seq.length) {
          const t = tempos[tempoIdx];
          doneTempos.add(tempoIdx);
          status.innerHTML = '';
          status.append(h('span', { html: ICON.check }), h('span', { text: step.successText || '끝까지 이어졌어요!' }));
          if (doneTempos.size >= tempos.length) {
            kb.clearHint();
            el.append(h('div', { class: 'mission-ok', style: { marginTop: '10px' } },
              h('span', { html: ICON.check }),
              h('span', { text: tempos.length > 1 ? '느리게도, 빠르게도 모두 해냈어요!' : '멜로디를 끝까지 연주했어요!' })));
            confetti(el, 18);
            if (ctxProgress) ctxProgress();
          } else {
            const nextIdx = tempos.findIndex((_, i) => !doneTempos.has(i));
            setTimeout(() => {
              tempoIdx = nextIdx >= 0 ? nextIdx : 0;
              pos = 0;
              updateTempoSeg();
              renderChips();
              status.textContent = `이번엔 ${tempos[tempoIdx].label}로 해 볼까요?`;
            }, 1200);
          }
        } else {
          status.innerHTML = '';
          status.append(h('span', { text: `좋아요. 다음은 ${noteLabel(seq[pos], noteStyle(ctx))}${fingerHintText(pos)}.` }));
          if (pos === 0) kb.clearHint();
        }
        renderChips();
      } else {
        status.innerHTML = '';
        status.append(h('span', { text: `지금은 ${noteLabel(seq[pos], noteStyle(ctx))} 차례예요.` }));
        kb.setHint(seq[pos]);
      }
    },
  });
  el.append(h('div', { class: 'keyboard-wrap' }, kb.el));

  function fingerHintText(i) {
    if (!step.fingerHints) return '';
    return ` (${step.fingerHints[i]}번 손가락)`;
  }

  function updateTempoSeg() {
    if (!tempoSeg) return;
    Array.from(tempoSeg.children).forEach((b, i) => b.classList.toggle('on', i === tempoIdx));
  }

  function renderChips() {
    chipsRow.innerHTML = '';
    seq.forEach((m, i) => {
      const done = i < pos || doneTempos.size >= tempos.length;
      const now = i === pos && doneTempos.size < tempos.length;
      chipsRow.append(h('div', {
        class: 'melody-chip',
        style: {
          padding: '7px 10px', borderRadius: '11px', minWidth: '40px', textAlign: 'center',
          background: done ? '#EDF3EA' : now ? 'var(--accent-soft)' : 'var(--cream)',
          border: now ? '1.5px solid var(--wood)' : '1px solid var(--line)',
          color: now ? 'var(--wood-dark)' : 'var(--slate)',
          fontWeight: '800', fontSize: '14px',
          position: 'relative',
        },
      },
        noteLabel(m, noteStyle(ctx)),
        step.fingerHints ? h('span', { style: { display: 'block', fontSize: '9.5px', opacity: '.65', fontWeight: '700' }, text: `${step.fingerHints[i]}번` }) : null
      ));
    });
    if (pos < seq.length && doneTempos.size < tempos.length) {
      status.innerHTML = '';
      status.append(h('span', { text: `다음은 ${noteLabel(seq[pos], noteStyle(ctx))}${fingerHintText(pos)}.` }));
      kb.setHint(seq[pos]);
    } else if (doneTempos.size >= tempos.length) {
      kb.clearHint();
    }
  }
  renderChips();

  return {
    el,
    isReady: () => doneTempos.size >= tempos.length,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { kb.destroy(); audio.stopAll(); },
  };
}

/* ---------------- 2(변형). 박자 듣기 ---------------- */
function beatListen(step, ctx) {
  const el = stepCard();
  const beats = step.beats || 4;
  let bpm = step.bpm || 72;
  let stopFn = null;
  let running = false;
  let clapOn = false;
  let started = false;
  let ctxProgress = () => {};

  const panel = h('div', { class: 'beat-panel' });
  const beatNum = h('div', { class: 'beat-number idle', text: '1' });
  const dots = h('div', { class: 'beat-dots' });
  const dotEls = [];
  for (let i = 0; i < beats; i++) {
    const d = h('i');
    dotEls.push(d);
    dots.append(d);
  }
  panel.append(h('div', { class: 'beat-center' }, beatNum, dots));
  el.append(panel);

  const controls = h('div', { class: 'row wrap', style: { marginTop: '12px', gap: '8px' } });
  const startBtn = h('button', { class: 'btn primary btn-sm', type: 'button' }, icon('play'), '박자 시작');
  controls.append(startBtn);

  const clapBtn = h('button', { class: 'toggle', type: 'button', 'aria-pressed': 'false' },
    h('span', { class: 'tsw' }), '손뼉 소리');
  clapBtn.addEventListener('click', () => {
    clapOn = !clapOn;
    clapBtn.setAttribute('aria-pressed', clapOn ? 'true' : 'false');
    if (running) restart();
  });
  controls.append(clapBtn);
  el.append(controls);

  const tempoRow = h('div', { class: 'kbd-toolbar', style: { marginTop: '9px' } });
  const seg = h('div', { class: 'seg' });
  [60, 72, 84].forEach((v) => {
    const b = h('button', { type: 'button', class: v === bpm ? 'on' : '', text: `${v}` });
    b.addEventListener('click', () => {
      bpm = v;
      Array.from(seg.children).forEach((c) => c.classList.toggle('on', c === b));
      if (running) restart();
    });
    seg.append(b);
  });
  tempoRow.append(h('span', { class: 'tiny', style: { color: 'var(--ink-faint)' }, text: '빠르기' }), seg);
  el.append(tempoRow);

  el.append(h('p', { class: 'step-p', style: { marginTop: '14px' }, text: '소리의 길이도 비교해 보세요.' }));
  const grid = h('div', { class: 'sound-grid' });
  (step.examples || []).forEach((ex) => {
    const card = h('button', { class: 'sound-card', type: 'button' },
      h('div', { class: 'sc-top' }, h('span', { class: 'sc-icon', html: ICON.play }), h('span', { class: 'sc-label', text: ex.label })),
      h('div', { class: 'sc-desc', text: ex.desc || '' })
    );
    card.addEventListener('click', () => {
      audio.stopAll();
      card.classList.add('playing');
      setTimeout(() => card.classList.remove('playing'), 1600);
      if (ex.pattern) audio.sequence(ex.pattern, { bpm: 84 });
      else audio.play(ex.midi, { dur: ex.dur, vel: 0.85 });
      if (!started) { started = true; if (ctxProgress) ctxProgress(); }
    });
    grid.append(card);
  });
  el.append(grid);

  startBtn.addEventListener('click', () => {
    if (running) { stop(); return; }
    start();
  });

  function start() {
    audio.unlock();
    running = true;
    started = true;
    startBtn.innerHTML = '';
    startBtn.append(h('span', { html: ICON.stop }), h('span', { text: '박자 멈춤' }));
    stopFn = audio.startMetronome({
      bpm, beats, clapOn,
      onBeat: (i, strong) => {
        beatNum.classList.remove('idle');
        beatNum.textContent = String(i + 1);
        dotEls.forEach((d, k) => d.classList.toggle('on', k === i));
        if (strong) {
          beatNum.style.transform = 'scale(1.12)';
          setTimeout(() => { beatNum.style.transform = ''; }, 120);
        }
      },
    });
    if (ctxProgress) ctxProgress();
  }

  function stop() {
    running = false;
    if (stopFn) stopFn();
    stopFn = null;
    startBtn.innerHTML = '';
    startBtn.append(h('span', { html: ICON.play }), h('span', { text: '박자 시작' }));
    beatNum.textContent = '1';
    beatNum.classList.add('idle');
    dotEls.forEach((d) => d.classList.remove('on'));
  }

  function restart() {
    if (stopFn) stopFn();
    stopFn = audio.startMetronome({ bpm, beats, clapOn, onBeat: (i, strong) => {
      beatNum.textContent = String(i + 1);
      dotEls.forEach((d, k) => d.classList.toggle('on', k === i));
    } });
  }

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => started,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { if (stopFn) stopFn(); audio.stopAll(); },
  };
}

/* ---------------- 2(변형). 손가락 지도 ---------------- */
function handMap(step, ctx) {
  const el = stepCard();
  const tapped = new Set();
  let ctxProgress = () => {};

  const detail = h('div', {
    class: 'hand-detail',
    style: {
      marginTop: '10px', padding: '13px 15px', borderRadius: '16px', background: 'var(--cream)',
      border: '1px solid var(--line-soft)', minHeight: '62px', display: 'flex', alignItems: 'center', gap: '12px',
    },
  });
  const detailNum = h('span', {
    style: {
      width: '40px', height: '40px', borderRadius: '13px', background: 'var(--accent-soft)',
      color: 'var(--wood-dark)', display: 'grid', placeItems: 'center', fontWeight: '800', fontSize: '19px', flex: 'none',
    },
    text: '?',
  });
  const detailText = h('div', {},
    h('div', { style: { fontWeight: '800', fontSize: '15px' }, text: '손가락을 눌러 보세요' }),
    h('div', { class: 'tiny muted', text: '번호와 이름, 그리고 그 손가락으로 누르는 건반을 알려줘요.' }));
  detail.append(detailNum, detailText);
  el.append(detail);

  function selectFinger(n) {
    const item = step.map.find((m) => m.finger === n);
    if (!item) return;
    audio.stopAll();
    audio.play(item.midi, { dur: 1.0, vel: 0.85 });
    tapped.add(n);
    detailNum.textContent = String(n);
    detailText.innerHTML = '';
    detailText.append(
      h('div', { style: { fontWeight: '800', fontSize: '15px' }, text: `${n}번 · ${item.name} 손가락` }),
      h('div', { class: 'tiny muted', text: `이 손가락으로 ${noteLabel(item.midi, noteStyle(ctx))}를 눌러요. 소리를 들어 보세요.` })
    );
    renderChecks();
    if (tapped.size === step.map.length && !el.querySelector('.mission-ok')) {
      el.append(h('div', { class: 'mission-ok', style: { marginTop: '10px' } },
        h('span', { html: ICON.check }), h('span', { text: '다섯 손가락을 모두 만났어요!' })));
      if (ctxProgress) ctxProgress();
    }
  }

  const figWrap = h('div', { style: { marginTop: '6px' } });
  const svg = handSvg({ interactive: true, onFinger: selectFinger });
  figWrap.append(svg);
  el.append(figWrap);

  const checks = h('div', { class: 'row wrap', style: { gap: '7px', marginTop: '10px' } });
  el.append(checks);

  function renderChecks() {
    checks.innerHTML = '';
    step.map.forEach((m) => {
      const on = tapped.has(m.finger);
      const b = h('button', {
        class: 'pill' + (on ? ' sage' : ''),
        type: 'button',
        style: { opacity: on ? '1' : '.75', border: '1px solid ' + (on ? '#BFD4BC' : 'var(--line)'), background: on ? '' : 'var(--paper)', minHeight: '40px', padding: '7px 12px', cursor: 'pointer' },
        text: `${m.finger} ${m.name}`,
      });
      b.addEventListener('click', () => selectFinger(m.finger));
      checks.append(b);
    });
  }
  renderChecks();

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return { el, isReady: () => tapped.size === step.map.length, setProgress(fn) { ctxProgress = fn; }, destroy() { audio.stopAll(); } };
}

/* ---------------- 6-4. 리듬 만들기 ---------------- */
const LENGTHS = {
  short: { label: '짧게', beats: 0.5, cls: '' },
  long: { label: '길게', beats: 1.5, cls: 'long' },
  rest: { label: '쉼', beats: 1, cls: 'rest' },
};
const CYCLE = ['short', 'long', 'rest'];

function rhythmMaker(step, ctx) {
  const el = stepCard();
  const count = step.beats || 4;
  const midi = step.fixedMidi || 60;
  const slots = ['short', 'short', 'long', 'rest'].slice(0, count);
  while (slots.length < count) slots.push('short');
  let played = false;
  let savedId = null;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));
  const board = h('div', { class: 'seq-board' });
  const grid = h('div', { class: 'seq-grid' });
  board.append(grid);
  el.append(board);

  const hint = h('div', { class: 'feedback-line' });
  el.append(h('p', { class: 'tiny muted', style: { marginTop: '8px' }, text: '칸을 누를 때마다 짧게 → 길게 → 쉼 순서로 바뀌어요.' }));
  el.append(hint);

  const actions = h('div', { class: 'composer-foot' });
  const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '들어 보기');
  const saveBtn = h('button', { class: 'btn ghost', type: 'button' }, '저장하기');
  actions.append(playBtn, saveBtn);
  el.append(actions);
  const savedFlag = h('div');
  el.append(savedFlag);

  function render() {
    grid.innerHTML = '';
    slots.forEach((k, i) => {
      const L = LENGTHS[k];
      const b = h('button', { class: 'seq-slot ' + L.cls, type: 'button', dataset: { i },
        style: { flex: '1 1 0', maxWidth: '110px', minWidth: '58px' } },
        h('span', { class: 'sn', text: k === 'rest' ? '쉼' : noteLabel(midi, noteStyle(ctx)) }),
        h('span', { class: 'sd', text: k === 'rest' ? '1박' : L.label })
      );
      b.addEventListener('click', () => {
        const cur = CYCLE.indexOf(slots[i]);
        slots[i] = CYCLE[(cur + 1) % CYCLE.length];
        savedId = null;
        savedFlag.innerHTML = '';
        render();
      });
      grid.append(b);
    });
  }
  render();

  playBtn.addEventListener('click', () => {
    audio.stopAll();
    const steps = slots.map((k) => k === 'rest' ? { rest: true, beats: LENGTHS[k].beats } : { midi, beats: LENGTHS[k].beats });
    audio.sequence(steps, {
      bpm: 90,
      onStep: (i) => {
        Array.from(grid.children).forEach((c, k) => c.classList.toggle('now', k === i));
      },
      onEnd: () => { Array.from(grid.children).forEach((c) => c.classList.remove('now')); },
    });
    if (!played) { played = true; if (ctxProgress) ctxProgress(); }
    hint.innerHTML = '';
    hint.append(h('span', { text: '내 리듬이에요. 마음에 들면 저장해 두세요.' }));
  });

  saveBtn.addEventListener('click', () => {
    const notes = slots.map((k) => k === 'rest' ? { rest: true, beats: LENGTHS[k].beats } : { midi, beats: LENGTHS[k].beats });
    const comp = ctx.store.upsertComposition({
      id: savedId, dayId: ctx.day.id, source: 'rhythm',
      title: step.title2 || '나의 리듬',
      notes,
    });
    savedId = comp.id;
    savedFlag.innerHTML = '';
    savedFlag.append(h('div', { class: 'saved-flag' }, h('span', { html: ICON.check }), '학습 기록에 저장했어요.'));
    if (ctxProgress) ctxProgress();
  });

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => played,
    beforeNext() {
      if (played && !savedId) {
        const notes = slots.map((k) => k === 'rest' ? { rest: true, beats: LENGTHS[k].beats } : { midi, beats: LENGTHS[k].beats });
        ctx.store.upsertComposition({ dayId: ctx.day.id, source: 'rhythm', title: step.title2 || '나의 리듬', notes });
      }
    },
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); },
  };
}

/* ---------------- 6-5. 작곡 ---------------- */
function composer(step, ctx) {
  const el = stepCard();
  const palette = [0, 2, 4, 5, 7, 9, 11].map((s) => 60 + s);
  let seqNotes = [];
  let len = 'short';
  let savedId = null;
  let titleTouched = false;
  let ctxProgress = () => {};
  const MAX = 12;

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const composer = h('div', { class: 'composer' });

  const label1 = h('div', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)', marginTop: '14px' }, text: '① 음을 눌러 넣어요' });
  const noteRow = h('div', { class: 'chip-row' });
  palette.forEach((m) => {
    const b = h('button', { class: 'note-chip', type: 'button' }, noteLabel(m, noteStyle(ctx)));
    b.addEventListener('click', () => {
      audio.stopAll();
      audio.play(m, { dur: len === 'long' ? 1.8 : 0.8, vel: 0.85 });
      addNote(m);
    });
    noteRow.append(b);
  });
  const secNotes = h('div', { class: 'c-sec' }, label1, noteRow);

  const label2 = h('div', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)', marginTop: '16px' }, text: '② 길이를 정해요' });
  const lenRow = h('div', { class: 'len-row' });
  const lenBtns = {};
  ['short', 'long'].forEach((k) => {
    const b = h('button', { class: 'len-chip ' + k + (k === len ? ' on' : ''), type: 'button' },
      LENGTHS[k].label, h('span', { class: 'len-vis' }));
    b.addEventListener('click', () => {
      len = k;
      Object.entries(lenBtns).forEach(([kk, bb]) => bb.classList.toggle('on', kk === k));
    });
    lenBtns[k] = b;
    lenRow.append(b);
  });
  const restBtn = h('button', { class: 'len-chip rest', type: 'button' }, '쉼 넣기', h('span', { class: 'len-vis' }));
  restBtn.addEventListener('click', () => addRest());
  lenRow.append(restBtn);
  const secLen = h('div', { class: 'c-sec' }, label2, lenRow);
  composer.append(h('div', { class: 'c-top' }, secNotes, secLen));

  const board = h('div', { class: 'seq-board' });
  const rest = h('div', { class: 'c-rest' });
  rest.append(board);

  const controlRow = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '10px' } });
  const undoBtn = h('button', { class: 'btn ghost btn-sm', type: 'button', style: { flex: '1' } }, '마지막 칸 지우기');
  const clearBtn = h('button', { class: 'btn ghost btn-sm', type: 'button', style: { flex: '1' } }, '모두 지우기');
  controlRow.append(undoBtn, clearBtn);
  rest.append(controlRow);

  const titleInput = h('input', {
    class: 'title-input', type: 'text', maxlength: '24',
    placeholder: '곡 제목을 붙여 주세요 (예: 구름 산책)',
    value: step.defaultTitle || '',
  });
  titleInput.addEventListener('input', () => {
    titleTouched = true;
    if (savedId) {
      ctx.store.updateComposition(savedId, { title: titleInput.value });
    }
  });
  rest.append(titleInput);

  const repeatRow = h('label', { class: 'repeat-row' });
  const repeatChk = h('input', { type: 'checkbox' });
  repeatRow.append(repeatChk, h('span', { text: '처음으로 돌아가 두 번 들려주기 (반복)' }));
  rest.append(repeatRow);

  const foot = h('div', { class: 'composer-foot' });
  const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '들어 보기');
  const saveBtn = h('button', { class: 'btn ghost', type: 'button' }, '저장하기');
  foot.append(playBtn, saveBtn);
  rest.append(foot);

  const savedFlag = h('div');
  rest.append(savedFlag);

  const hint = h('div', { class: 'feedback-line' });
  rest.append(hint);

  composer.append(rest);
  el.append(composer);

  function renderBoard() {
    board.innerHTML = '';
    if (!seqNotes.length) {
      board.append(h('div', { class: 'seq-empty' }, '아직 비어 있어요.', h('br'), '위에서 음을 눌러 첫 소리를 넣어 보세요.'));
      updateReady();
      return;
    }
    const grid = h('div', { class: 'seq-grid' });
    seqNotes.forEach((n, i) => {
      const isRest = !!n.rest;
      const L = isRest ? LENGTHS.rest : (n.beats >= 1 ? LENGTHS.long : LENGTHS.short);
      const slot = h('div', { class: 'seq-slot ' + L.cls },
        h('span', { class: 'sn', text: isRest ? '쉼' : noteLabel(n.midi, noteStyle(ctx)) }),
        h('span', { class: 'sd', text: L.label }),
        h('button', {
          class: 'del', type: 'button', 'aria-label': '이 칸 지우기', text: '×',
          onclick: (e) => { e.stopPropagation(); seqNotes.splice(i, 1); savedId = null; savedFlag.innerHTML = ''; renderBoard(); },
        })
      );
      grid.append(slot);
    });
    board.append(grid);
    updateReady();
  }

  function updateReady() {
    hint.innerHTML = '';
    if (seqNotes.length === 0) hint.append(h('span', { text: '음 3개부터 곡이 돼요. 지금은 ' + seqNotes.length + '개.' }));
    else if (seqNotes.length < 3) hint.append(h('span', { text: `좋아요, ${seqNotes.length}개 넣었어요. 3개부터 곡이 돼요.` }));
    else hint.append(h('span', { text: `${seqNotes.length}개 음으로 곡을 만들었어요. 들어 보고 저장해 보세요.` }));
    if (ctxProgress) ctxProgress();
  }

  function addNote(m) {
    if (seqNotes.length >= MAX) {
      hint.textContent = `칸이 ${MAX}개까지예요. 하나를 지우고 넣어 주세요.`;
      return;
    }
    seqNotes.push({ midi: m, beats: len === 'long' ? 1.5 : 0.5, rest: false });
    savedId = null;
    savedFlag.innerHTML = '';
    renderBoard();
  }

  function addRest() {
    if (seqNotes.length >= MAX) return;
    seqNotes.push({ midi: null, beats: 1, rest: true });
    savedId = null;
    savedFlag.innerHTML = '';
    renderBoard();
  }

  undoBtn.addEventListener('click', () => {
    seqNotes.pop();
    savedId = null;
    savedFlag.innerHTML = '';
    renderBoard();
  });
  clearBtn.addEventListener('click', () => {
    seqNotes = [];
    savedId = null;
    savedFlag.innerHTML = '';
    renderBoard();
  });

  playBtn.addEventListener('click', () => {
    if (!seqNotes.length) { hint.textContent = '먼저 음을 넣어 주세요.'; return; }
    audio.stopAll();
    const once = seqNotes.map((n) => ({ midi: n.rest ? null : n.midi, beats: n.beats, rest: n.rest }));
    const steps = repeatChk.checked ? once.concat(once) : once;
    audio.sequence(steps, {
      bpm: 92,
      onStep: (i) => {
        const slot = board.querySelectorAll('.seq-slot')[i % seqNotes.length];
        if (slot) {
          slot.classList.add('now');
          setTimeout(() => slot.classList.remove('now'), 260);
        }
      },
    });
    hint.textContent = '내 곡이에요. 어때요?';
  });

  function currentTitle() {
    const t = (titleInput.value || '').trim();
    return t || '나의 첫 곡';
  }

  function doSave() {
    if (!seqNotes.length) return null;
    const notes = seqNotes.map((n) => ({ midi: n.rest ? null : n.midi, beats: n.beats, rest: n.rest }));
    const comp = ctx.store.upsertComposition({
      id: savedId, dayId: ctx.day.id, source: 'composer',
      title: currentTitle(), notes,
    });
    savedId = comp.id;
    savedFlag.innerHTML = '';
    savedFlag.append(h('div', { class: 'saved-flag' },
      h('span', { html: ICON.check }),
      h('span', { text: `"${comp.title}" 저장했어요. 학습 기록에서 다시 들을 수 있어요.` })
    ));
    saveBtn.textContent = '저장했어요 ✓';
    saveBtn.disabled = true;
    if (ctxProgress) ctxProgress();
    return comp;
  }

  saveBtn.addEventListener('click', () => doSave());
  titleInput.addEventListener('change', () => {
    if (savedId) ctx.store.updateComposition(savedId, { title: currentTitle() });
  });

  renderBoard();
  updateReady();

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => seqNotes.length >= 3,
    setProgress(fn) { ctxProgress = fn; },
    beforeNext() {
      if (seqNotes.length >= 3 && !savedId) doSave();
    },
    setProgress(fn) { ctxProgress = fn; },
    destroy() {
      audio.stopAll();
      if (seqNotes.length >= 3 && !savedId) {
        const notes = seqNotes.map((n) => ({ midi: n.rest ? null : n.midi, beats: n.beats, rest: n.rest }));
        ctx.store.upsertComposition({ dayId: ctx.day.id, source: 'composer', title: currentTitle(), notes });
      }
    },
  };
}

/* ---------------- 7. 정리 ---------------- */
function wrap(step, ctx) {
  const el = stepCard();
  const summary = h('div', { class: 'concept-points' });
  (step.summary || []).forEach((s, i) => {
    summary.append(h('div', { class: 'concept-point' },
      h('span', { class: 'cp-ic', text: '✓' }),
      h('span', { text: s })
    ));
  });
  el.append(h('div', { class: 'pill sage' }, '오늘의 정리'), summary);

  const prev = ctx.store.reflectionFor(ctx.day.id);
  el.append(h('p', { class: 'step-q', style: { marginTop: '18px', fontWeight: '800', fontSize: '15.5px', lineHeight: '1.5' }, text: step.question }));
  const ta = h('textarea', {
    class: 'reflect-input',
    rows: '3',
    placeholder: step.placeholder || '자유롭게 적어 보세요',
    style: {
      width: '100%', marginTop: '8px', padding: '12px 14px', borderRadius: '14px',
      border: '1.5px solid var(--line)', background: 'var(--paper)', resize: 'vertical',
      lineHeight: '1.6', fontSize: '14.5px', minHeight: '88px',
    },
  });
  if (prev) ta.value = prev.answer;
  const savedLine = h('div', { class: 'tiny muted', style: { marginTop: '6px' }, text: prev ? '학습 기록에 저장된 소감이에요. 고치면 자동으로 저장돼요.' : '적은 소감은 학습 기록에 저장돼요.' });
  let saveTimer = null;
  const initial = prev ? prev.answer : '';
  const persist = () => {
    if ((ta.value || '').trim() === initial.trim()) return;
    ctx.store.saveReflection(ctx.day.id, step.question, ta.value);
  };
  ta.addEventListener('input', () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 600);
  });
  el.append(ta, savedLine);

  if (step.next) {
    el.append(h('div', { class: 'next-card', style: { marginTop: '16px' } },
      h('div', { class: 'tiny', style: { fontWeight: '800', color: '#4F6653' }, text: '다음 시간' }),
      h('h3', { style: { marginTop: '3px' }, text: step.next })
    ));
  }

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return { el, isReady: () => true, destroy() { if (saveTimer) clearTimeout(saveTimer); persist(); } };
}

/* ============================================================
   2주차 — 멜로디 만들기 (건반으로 음을 넣고 저장)
   ============================================================ */
function melodyMaker(step, ctx) {
  const el = stepCard();
  const maxNotes = step.maxNotes || 6;
  const lo = step.lo != null ? step.lo : 60;
  const hi = step.hi != null ? step.hi : 72;
  const allowedPc = step.allowed
    ? new Set(step.allowed.map((m) => ((m % 12) + 12) % 12))
    : null;
  const allowedNames = step.allowed
    ? Array.from(new Set(step.allowed.map((m) => noteLabel(m, noteStyle(ctx))))).join('·')
    : '';
  let notes = [];
  let savedId = null;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));
  if (step.hint) {
    el.append(h('div', { class: 'tip-inline' },
      h('span', { class: 'ti', text: '🎧' }), h('span', { text: step.hint })));
  }

  const slots = h('div', { class: 'mm-slots' });
  el.append(slots);

  const feedback = h('div', { class: 'feedback-line' });

  const kb = createKeyboard({
    ...lessonKb(step), noteStyle: noteStyle(ctx),
    onKey: (midi) => {
      if (!kb || kb.pressedMidis().length <= 1) audio.stopAll();
      audio.play(midi, { dur: 1.0, vel: 0.85 });
      if (allowedPc && !allowedPc.has(((midi % 12) + 12) % 12)) {
        feedback.textContent = `이번엔 ${allowedNames}만 써 볼까요?`;
        return;
      }
      if (midi < lo || midi > hi) {
        feedback.textContent = '이번엔 가운데쯤 건반에서 골라 볼까요?';
        return;
      }
      if (notes.length >= maxNotes) {
        feedback.textContent = `칸이 ${maxNotes}개까지예요. "마지막 지우기"를 눌러 새로 넣어 보세요.`;
        return;
      }
      notes.push(midi);
      renderSlots();
    },
  });
  el.append(h('div', { class: 'keyboard-wrap' }, kb.el));
  el.append(feedback);

  const actions = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '10px' } });
  const playBtn = h('button', { class: 'btn btn-sm', type: 'button' }, icon('play'), '들어 보기');
  const undoBtn = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '마지막 지우기');
  const saveBtn = h('button', { class: 'btn primary btn-sm', type: 'button' }, '저장하기');
  actions.append(playBtn, undoBtn, saveBtn);
  el.append(actions);

  const savedFlag = h('div');
  el.append(savedFlag);

  function play() {
    if (!notes.length) { feedback.textContent = '먼저 건반을 눌러 소리를 넣어 주세요.'; return; }
    audio.stopAll();
    audio.sequence(notes.map((m) => ({ midi: m, beats: 0.85 })), {
      bpm: 84,
      onStep: (i) => {
        const s = slots.children[i];
        if (s) { s.classList.add('now'); setTimeout(() => s.classList.remove('now'), 280); }
        kb.light(notes[i], 240);
      },
    });
    feedback.textContent = '내가 만든 소리예요. 어때요?';
  }

  function doSave() {
    if (notes.length < 3) return null;
    const comp = ctx.store.upsertComposition({
      id: savedId, dayId: ctx.day.id, source: step.source || 'week2',
      title: step.title2 || '나의 소리',
      notes: notes.map((m) => ({ midi: m, beats: 0.85 })),
    });
    savedId = comp.id;
    savedFlag.innerHTML = '';
    savedFlag.append(h('div', { class: 'saved-flag' },
      h('span', { html: ICON.check }),
      h('span', { text: '학습 기록에 저장했어요. 학습 기록 탭에서 다시 들을 수 있어요.' })
    ));
    saveBtn.textContent = '저장했어요 ✓';
    if (ctxProgress) ctxProgress();
    return comp;
  }

  playBtn.addEventListener('click', play);
  undoBtn.addEventListener('click', () => {
    notes.pop();
    savedId = null;
    savedFlag.innerHTML = '';
    saveBtn.textContent = '저장하기';
    renderSlots();
  });
  saveBtn.addEventListener('click', () => {
    if (notes.length < 3) { feedback.textContent = '음 3개부터 저장할 수 있어요.'; return; }
    doSave();
  });

  function renderSlots() {
    slots.innerHTML = '';
    for (let i = 0; i < maxNotes; i++) {
      const m = notes[i];
      slots.append(h('div', {
        class: 'mm-slot' + (m != null ? ' on' : '') + (i === notes.length - 1 ? ' last' : ''),
        text: m != null ? noteLabel(m, noteStyle(ctx)) : String(i + 1),
      }));
    }
    if (notes.length >= maxNotes) feedback.textContent = '칸을 다 채웠어요. 들어 보고 저장해 보세요.';
    else if (notes.length) feedback.textContent = `${notes.length}개 넣었어요. 계속 넣어도 좋아요.`;
    if (ctxProgress) ctxProgress();
  }
  renderSlots();

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => notes.length >= 3,
    setProgress(fn) { ctxProgress = fn; },
    beforeNext() { if (notes.length >= 3 && !savedId) doSave(); },
    destroy() {
      audio.stopAll();
      if (notes.length >= 3 && !savedId) {
        ctx.store.upsertComposition({
          dayId: ctx.day.id, source: step.source || 'week2',
          title: step.title2 || '나의 소리',
          notes: notes.map((m) => ({ midi: m, beats: 0.85 })),
        });
      }
    },
  };
}

/* ============================================================
   2주차 — 오선 악보 듣기 (음표가 하나씩 빛나며 재생)
   ============================================================ */
function staffListen(step, ctx) {
  const el = stepCard();
  const notes = step.notes.slice();
  let played = false;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const grid = h('div', { class: 'w2-grid' });
  const side = h('div', { class: 'w2-side' });
  const main = h('div', { class: 'w2-main' });
  grid.append(side, main);
  el.append(grid);

  const staff = createStaff({
    notes, labels: step.labels !== false, interactive: false, compact: true,
    maxNotes: notes.length, ariaLabel: '음표가 그려진 오선',
  });
  main.append(staff.el);

  let kb = null;
  if (step.showKeyboard) {
    kb = createKeyboard({ labels: true, ariaLabel: '오선과 연결된 건반' });
    main.append(h('div', { class: 'w2-linkkbd' }, kb.el));
  }

  const playBtn = h('button', { class: 'btn primary btn-sm', type: 'button' },
    icon('play'), step.listenLabel || '음표 소리 듣기');
  side.append(playBtn);
  const noteList = h('div', { class: 'staff-note-list' });
  notes.forEach((m, i) => noteList.append(h('span', { class: 'staff-note-chip', dataset: { i: String(i) }, text: noteLabel(m, noteStyle(ctx)) })));
  side.append(noteList);
  const feedback = h('div', { class: 'feedback-line' });
  side.append(feedback);

  playBtn.addEventListener('click', () => {
    audio.stopAll();
    audio.sequence(notes.map((m) => ({ midi: m, beats: 1 })), {
      bpm: step.bpm || 84,
      onStep: (i) => {
        staff.flash(i, 340);
        if (kb) kb.light(notes[i], 340);
        Array.from(noteList.children).forEach((c, k) => c.classList.toggle('now', k === i));
      },
      onEnd: () => {
        Array.from(noteList.children).forEach((c) => c.classList.remove('now'));
        feedback.textContent = '음표가 위로 갈수록 높은 소리였죠?';
      },
    });
    feedback.textContent = '음표가 빛나는 곳을 눈으로 따라가 보세요.';
    if (!played) { played = true; if (ctxProgress) ctxProgress(); }
  });

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => played,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); if (kb) kb.destroy(); },
  };
}

/* ============================================================
   2주차 — 오선 위 선·칸 자유 탐색
   ============================================================ */
function staffExplore(step, ctx) {
  const el = stepCard();
  const lo = step.lo != null ? step.lo : 0;
  const hi = step.hi != null ? step.hi : 4;
  const minTaps = step.minTaps || 3;
  let taps = 0;
  let prev = null;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));
  if (step.hint) {
    el.append(h('div', { class: 'tip-inline' }, h('span', { class: 'ti', text: '👆' }), h('span', { text: step.hint })));
  }

  const grid = h('div', { class: 'w2-grid' });
  const side = h('div', { class: 'w2-side' });
  const main = h('div', { class: 'w2-main' });
  grid.append(side, main);
  el.append(grid);

  const feedback = h('div', { class: 'feedback-line' });
  const countLine = h('div', { class: 'tiny muted', text: `0 / ${minTaps}번 눌렀어요` });
  side.append(feedback, countLine);

  const kb = createKeyboard({ labels: true, ariaLabel: '오선과 연결된 건반' });

  const staff = createStaff({
    notes: [], interactive: true, compact: true, lo, hi, maxNotes: 1,
    emptyText: '선이나 칸을 눌러 보세요', ariaLabel: '눌러서 음표를 놓는 오선',
    onNote: (midi, s) => {
      audio.stopAll();
      audio.play(midi, { dur: 1.1, vel: 0.85 });
      kb.light(midi, 420);
      staff.setNotes([midi]);
      taps++;
      if (prev == null) feedback.textContent = '좋아요! 이제 다른 곳도 눌러 보세요.';
      else if (midi > prev) feedback.textContent = '아까보다 높은 소리예요. 위로 올라갔네요.';
      else if (midi < prev) feedback.textContent = '아까보다 낮은 소리예요. 아래로 내려갔네요.';
      else feedback.textContent = '아까와 같은 자리예요. 같은 소리가 나요.';
      prev = midi;
      countLine.textContent = `${Math.min(taps, minTaps)} / ${minTaps}번 눌렀어요`;
      if (ctxProgress) ctxProgress();
    },
  });

  main.append(staff.el, h('div', { class: 'w2-linkkbd' }, kb.el));

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => taps >= minTaps,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); kb.destroy(); },
  };
}

/* ============================================================
   2주차 — 악보의 음표를 보고 건반에서 찾기
   ============================================================ */
function staffKeyMatch(step, ctx) {
  const el = stepCard();
  const missions = (step.missions || [0, 1, 2]).slice();
  let idx = 0;
  let tries = 0;
  let done = false;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const missionBox = h('div', { class: 'mission' });
  const missionText = h('div', { class: 'm-text' });
  const missionCount = h('span', { class: 'm-count' });
  missionBox.append(h('span', { class: 'm-ic', text: '🎼' }),
    h('div', { style: { flex: '1', minWidth: '0' } },
      h('div', { class: 'm-label', text: '이 음표를 찾아 주세요' }), missionText),
    missionCount);

  const staff = createStaff({
    notes: [stepToMidi(missions[0])], interactive: false, labels: false, compact: true,
    maxNotes: 4, ariaLabel: '찾아야 할 음표',
  });
  const staffBox = h('div', { class: 'w2-mission-staff' }, staff.el);

  const kb = createKeyboard({
    noteStyle: noteStyle(ctx),
    onKey: (midi) => {
      if (done) return;
      if (!kb || kb.pressedMidis().length <= 1) audio.stopAll();
      audio.play(midi, { dur: 1.0, vel: 0.85 });
      const target = stepToMidi(missions[idx]);
      if (pitchClass(midi) === pitchClass(target)) {
        tries = 0;
        kb.clearHint();
        feedback.innerHTML = '';
        feedback.append(h('span', { text: `${noteLabel(midi, noteStyle(ctx))}, 맞아요!` }));
        idx++;
        if (idx >= missions.length) {
          done = true;
          missionBox.innerHTML = '';
          missionBox.append(h('span', { class: 'm-ic', text: '🎉' }),
            h('div', {}, h('div', { class: 'm-label', text: '모두 찾았어요' }),
              h('div', { class: 'm-text', text: '음표와 건반이 연결됐어요!' })));
          el.append(h('div', { class: 'mission-ok' },
            h('span', { html: ICON.check }), '세 음표를 모두 건반에서 찾았어요.'));
          confetti(el, 16);
          if (ctxProgress) ctxProgress();
        } else {
          renderMission();
        }
      } else {
        tries++;
        feedback.innerHTML = '';
        feedback.append(h('span', { text: `${noteLabel(midi, noteStyle(ctx))}였어요. 음표 위치를 다시 보고, 그 소리와 같은 건반을 찾아볼까요?` }));
        if (tries >= 2) kb.setHint(target);
      }
    },
  });

  const feedback = h('div', { class: 'feedback-line' });

  const skGrid = h('div', { class: 'sk-grid' });
  const skLeft = h('div', { class: 'sk-left' }, missionBox, staffBox);
  const skRight = h('div', { class: 'sk-right' },
    h('div', { class: 'keyboard-wrap' }, kb.el), feedback);
  skGrid.append(skLeft, skRight);
  el.append(skGrid);

  function renderMission() {
    const target = stepToMidi(missions[idx]);
    missionText.innerHTML = '';
    missionText.append(h('b', { text: `음표 ${idx + 1}` }));
    missionCount.textContent = `${idx + 1} / ${missions.length}`;
    staff.setNotes([target]);
  }
  renderMission();

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => done,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { kb.destroy(); audio.stopAll(); },
  };
}

/* ============================================================
   2주차 — 오선에 음표를 놓아 악보 만들기
   ============================================================ */
function staffComposer(step, ctx) {
  const el = stepCard();
  const maxNotes = step.maxNotes || 6;
  const lo = step.lo != null ? step.lo : 0;
  const hi = step.hi != null ? step.hi : 4;
  let savedId = null;
  let titleTouched = false;
  let touched = false;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const grid = h('div', { class: 'w2-grid' });
  const side = h('div', { class: 'w2-side' });
  const main = h('div', { class: 'w2-main' });
  grid.append(side, main);
  el.append(grid);

  const kb = createKeyboard({ labels: true, ariaLabel: '오선과 연결된 건반' });

  const staff = createStaff({
    notes: step.initial || [], interactive: true, compact: true, lo, hi, maxNotes,
    labels: step.showNames !== false,
    emptyText: '여기를 눌러 음표를 놓아 보세요',
    ariaLabel: '음표를 놓는 오선 악보',
    onNote: (midi, s, i, meta) => {
      audio.stopAll();
      audio.play(midi, { dur: 1.1, vel: 0.85 });
      kb.light(midi, 420);
      if (meta && meta.full) {
        feedback.textContent = `음표가 ${maxNotes}개까지예요. 하나를 지우고 놓아 보세요.`;
        return;
      }
      touched = true;
      savedId = null;
      savedFlag.innerHTML = '';
      saveBtn.textContent = '저장하기';
      updateCount();
      feedback.textContent = `${staff.steps.length}번째 음표를 놓았어요. 눌러서 소리를 확인해 보세요.`;
    },
  });

  main.append(staff.el, h('div', { class: 'w2-linkkbd' }, kb.el));

  if (step.hint) {
    side.append(h('div', { class: 'tip-inline', style: { marginTop: '0' } },
      h('span', { class: 'ti', text: '👆' }), h('span', { text: step.hint })));
  }

  const count = h('div', { class: 'staff-count' });
  side.append(count);

  const titleInput = h('input', {
    class: 'title-input', type: 'text', maxlength: '24',
    placeholder: '악보 제목 (예: 별빛 계단)',
    value: step.defaultTitle || '',
  });
  titleInput.addEventListener('input', () => {
    titleTouched = true;
    if (savedId) ctx.store.updateComposition(savedId, { title: titleInput.value });
  });
  side.append(titleInput);

  let repeatChk = null;
  if (step.repeat) {
    const repeatRow = h('label', { class: 'repeat-row' });
    repeatChk = h('input', { type: 'checkbox' });
    repeatRow.append(repeatChk, h('span', { text: '처음으로 돌아가 두 번 들려주기 (반복)' }));
    side.append(repeatRow);
  }

  const actions = h('div', { class: 'composer-foot' });
  const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '들어 보기');
  const saveBtn = h('button', { class: 'btn ghost', type: 'button' }, '저장하기');
  actions.append(playBtn, saveBtn);
  side.append(actions);

  const editRow = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '8px' } });
  const undoBtn = h('button', { class: 'btn ghost btn-sm', type: 'button', style: { flex: '1' } }, '마지막 음 지우기');
  const clearBtn = h('button', { class: 'btn ghost btn-sm', type: 'button', style: { flex: '1' } }, '모두 지우기');
  editRow.append(undoBtn, clearBtn);
  side.append(editRow);

  const savedFlag = h('div');
  const feedback = h('div', { class: 'feedback-line' });
  side.append(savedFlag, feedback);

  function updateCount() {
    count.textContent = `음표 ${staff.steps.length} / ${maxNotes}`;
    if (ctxProgress) ctxProgress();
  }
  updateCount();

  function play() {
    const midis = staff.getMidis();
    if (!midis.length) { feedback.textContent = '먼저 오선에 음표를 놓아 주세요.'; return; }
    audio.stopAll();
    const once = midis.map((m) => ({ midi: m, beats: 1 }));
    const steps = repeatChk && repeatChk.checked ? once.concat(once) : once;
    audio.sequence(steps, {
      bpm: 88,
      onStep: (i) => {
        const k = i % midis.length;
        staff.flash(k, 300);
        kb.light(midis[k], 300);
      },
    });
    feedback.textContent = '내 악보의 소리예요. 어때요?';
  }

  function currentTitle() {
    const t = (titleInput.value || '').trim();
    return t || step.defaultTitle || '나의 악보';
  }

  function doSave() {
    const midis = staff.getMidis();
    if (midis.length < 3) return null;
    const comp = ctx.store.upsertComposition({
      id: savedId, dayId: ctx.day.id, source: step.source || 'staff',
      title: currentTitle(), notes: midis.map((m) => ({ midi: m, beats: 1 })),
    });
    savedId = comp.id;
    savedFlag.innerHTML = '';
    savedFlag.append(h('div', { class: 'saved-flag' },
      h('span', { html: ICON.check }),
      h('span', { text: `"${comp.title}" 악보를 저장했어요. 학습 기록에서 다시 볼 수 있어요.` })
    ));
    saveBtn.textContent = '저장했어요 ✓';
    if (ctxProgress) ctxProgress();
    return comp;
  }

  playBtn.addEventListener('click', play);
  saveBtn.addEventListener('click', () => {
    if (staff.steps.length < 3) { feedback.textContent = '음표 3개부터 저장할 수 있어요.'; return; }
    doSave();
  });
  undoBtn.addEventListener('click', () => {
    staff.removeLast();
    touched = true;
    savedId = null;
    savedFlag.innerHTML = '';
    saveBtn.textContent = '저장하기';
    updateCount();
  });
  clearBtn.addEventListener('click', () => {
    staff.clear();
    touched = true;
    savedId = null;
    savedFlag.innerHTML = '';
    saveBtn.textContent = '저장하기';
    updateCount();
  });

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => staff.steps.length >= 3,
    setProgress(fn) { ctxProgress = fn; },
    beforeNext() {
      if (touched && staff.steps.length >= 3 && !savedId) doSave();
    },
    destroy() {
      audio.stopAll();
      kb.destroy();
      if (touched && staff.steps.length >= 3 && !savedId) doSave();
    },
  };
}

/* ---------------- 라우터 ---------------- */
const MAP = {
  intro, listen, concept, practice, quiz, findKey, findGroup, freePick, patternPlay, guidedMelody,
  beatListen, handMap, rhythmMaker, composer, wrap, melodyMaker, staffListen, staffExplore,
  staffKeyMatch, staffComposer,
  ...RHYTHM_ACTIVITIES,
  ...EXTRA_ACTIVITIES,
  ...LATE_ACTIVITIES,
};

export function mountStep(step, ctx) {
  const fn = MAP[step.type];
  if (!fn) {
    return { el: h('div', { class: 'step-card' }, h('p', { class: 'step-p', text: '이 활동을 준비하고 있어요.' })), isReady: () => true };
  }
  return fn(step, ctx);
}
