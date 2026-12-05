/* ============================================================
   activities-week3.js — 3주차(Day 15~21) 활동
   소리의 길이 · 음표 · 8분음표 · 쉼표 · 박자 · 리듬 읽기 · 리듬곡
   ============================================================ */

import { audio, noteLabel } from './audio.js';
import { createKeyboard, preferredOctaves, preferredStart } from './keyboard.js';
import { h, guardianBlock, ICON, icon, confetti } from './ui.js';
import {
  VALUES, valueOf, noteGlyph, valueCard, createRhythmLine, patternToEvents, sumBeats,
} from './rhythm.js';

/* ---------------- 공용 조각 ---------------- */
function stepCard(extra = '') {
  return h('div', { class: 'step-card' + (extra ? ' ' + extra : '') });
}
function lessonKb() {
  const oc = preferredOctaves();
  return { octaves: oc, startMidi: preferredStart(oc) };
}
const noteStyle = (ctx) => (ctx.settings && ctx.settings.noteStyle) || 'ko';
const pitchClass = (m) => ((m % 12) + 12) % 12;

function goalChip(text, on) {
  return h('span', { class: 'goal-chip' + (on ? ' on' : '') }, on ? '✓ ' : '○ ', text);
}

function tempoSeg(values, current, onPick, label = '빠르기') {
  const row = h('div', { class: 'kbd-toolbar', style: { marginTop: '9px' } });
  const seg = h('div', { class: 'seg' });
  values.forEach((v) => {
    const b = h('button', { type: 'button', class: v.value === current ? 'on' : '', text: v.label });
    b.addEventListener('click', () => {
      Array.from(seg.children).forEach((c) => c.classList.toggle('on', c === b));
      onPick(v.value);
    });
    b.dataset.value = String(v.value);
    seg.append(b);
  });
  row.append(h('span', { class: 'tiny', style: { color: 'var(--ink-faint)' }, text: label }), seg);
  return row;
}

/* ============================================================
   Day 15 — 건반을 누르고 있는 시간 (소리의 유지)
   ============================================================ */
function sustainLab(step, ctx) {
  const el = stepCard('sustain-lab');
  let ctxProgress = () => {};
  const holds = [];
  let longDone = false;
  let shortDone = false;
  let active = null;

  el.append(h('p', { class: 'step-p', text: step.prompt }));
  el.append(h('div', { class: 'tip-inline' },
    h('span', { class: 'ti', text: '🎹' }),
    h('span', { text: '건반을 누르고 있는 동안 소리가 이어져요. 떼면 댐퍼가 내려앉아 소리가 짧게 사라져요. 오래 눌러도 소리가 점점 커지지는 않아요.' })
  ));

  const beatsRow = h('div', { class: 'hold-ruler', 'aria-hidden': 'true' });
  ['1박', '2박', '3박', '4박'].forEach((t, i) => {
    beatsRow.append(h('span', { style: { left: `${(i / 4) * 100}%` }, text: t }));
  });
  const barRow = h('div', { class: 'hold-bars' });
  const live = h('div', { class: 'hold-live' });
  el.append(h('div', { class: 'hold-strip' }, beatsRow, barRow, live));

  const goals = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '10px' } });
  const shortChip = goalChip('짧은 소리 (0.5초 안에 떼기)', false);
  const longChip = goalChip('긴 소리 (2박 넘게 누르기)', false);
  goals.append(shortChip, longChip);
  el.append(goals);

  const feedback = h('div', { class: 'feedback-line' });
  el.append(feedback);

  const kb = createKeyboard({
    ...lessonKb(), noteStyle: noteStyle(ctx), poly: true,
    labels: true,
    onPress: (midi, target) => {
      audio.stopAll();
      active = { midi, start: performance.now(), handle: audio.hold(midi, { vel: 0.85 }), el: target || null };
      if (target) target.classList.add('is-active');
    },
    onRelease: (midi) => {
      if (active && active.el) active.el.classList.remove('is-active');
      if (!active || active.midi !== midi) return;
      const sec = (performance.now() - active.start) / 1000;
      atRelease(sec);
      active = null;
    },
    ariaLabel: '누르고 있는 시간을 재는 건반',
  });
  el.append(h('div', { class: 'keyboard-wrap' }, kb.el));
  kb.setHints([60, 64, 67]);

  let tickTimer = null;
  function startTick() {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = setInterval(() => {
      if (!active) { live.innerHTML = ''; return; }
      const sec = (performance.now() - active.start) / 1000;
      const beats = sec / 0.75; // 80bpm 기준 1박 = 0.75초
      live.innerHTML = '';
      live.append(h('span', { class: 'hl-note', text: noteLabel(active.midi, noteStyle(ctx)) }),
        h('span', { class: 'hl-bar' }, h('i', { style: { width: Math.min(100, (sec / 3) * 100) + '%' } })),
        h('span', { class: 'hl-time', text: `${beats.toFixed(1)}박` }));
    }, 90);
  }
  startTick();

  function atRelease(sec) {
    const beats = sec / 0.75;
    const midi = active.midi;
    holds.push({ midi, sec, beats });
    if (holds.length > 4) holds.shift();
    renderBars();
    if (sec <= 0.5) shortDone = true;
    if (beats >= 2) longDone = true;
    shortChip.textContent = shortDone ? '✓ 짧은 소리 (0.5초 안에 떼기)' : '○ 짧은 소리 (0.5초 안에 떼기)';
    shortChip.classList.toggle('on', shortDone);
    longChip.textContent = longDone ? '✓ 긴 소리 (2박 넘게 누르기)' : '○ 긴 소리 (2박 넘게 누르기)';
    longChip.classList.toggle('on', longDone);
    feedback.innerHTML = '';
    feedback.append(h('span', {
      text: beats >= 2
        ? `${noteLabel(midi, noteStyle(ctx))}를 ${beats.toFixed(1)}박이나 이어서 눌렀어요. 댐퍼가 안 닿아서 소리가 계속 울렸어요.`
        : `${noteLabel(midi, noteStyle(ctx))}, ${beats.toFixed(1)}박이었어요. 조금 더 오래 눌러 볼까요?`,
    }));
    if (ctxProgress) ctxProgress();
  }

  function renderBars() {
    barRow.innerHTML = '';
    holds.forEach((hd) => {
      const row = h('div', { class: 'hb-row' },
        h('span', { class: 'hb-name', text: noteLabel(hd.midi, noteStyle(ctx)) }),
        h('span', { class: 'hb-track' },
          h('i', { style: { width: Math.min(100, (hd.sec / 3) * 100) + '%' }, class: hd.beats >= 2 ? 'long' : '' })
        ),
        h('span', { class: 'hb-v', text: `${hd.beats.toFixed(1)}박` })
      );
      barRow.append(row);
    });
  }

  el.append(h('p', { class: 'tiny muted', style: { marginTop: '8px' }, text: '짧게 한 번, 길게 한 번만 해도 오늘의 목표는 충분해요.' }));

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => shortDone && longDone,
    setProgress(fn) { ctxProgress = fn; },
    destroy() {
      if (tickTimer) clearInterval(tickTimer);
      if (active && active.handle) { try { active.handle.release(0.12); } catch (e) {} }
      active = null;
      kb.destroy();
      audio.stopAll();
    },
  };
}

/* ============================================================
   Day 15 창작 — 두 음으로 짧은 소리·긴 소리 패턴
   ============================================================ */
function lengthPattern(step, ctx) {
  const el = stepCard('length-pattern');
  const choices = [60, 64, 67];
  let picked = [60, 64];
  const slots = [
    { midi: 60, long: false }, { midi: 64, long: true }, { midi: 60, long: false }, { midi: 64, long: false },
  ];
  let played = false;
  let savedId = null;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const pickRow = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '12px' } });
  const pickBtns = {};
  choices.forEach((m) => {
    const b = h('button', { class: 'note-chip' + (picked.includes(m) ? ' on' : ''), type: 'button' },
      noteLabel(m, noteStyle(ctx)));
    b.addEventListener('click', () => {
      if (picked.includes(m)) {
        if (picked.length <= 2) return;
        picked = picked.filter((x) => x !== m);
      } else {
        picked.push(m);
        if (picked.length > 2) picked = picked.slice(-2);
      }
      renderPicked();
      renderSlots();
    });
    pickBtns[m] = b;
    pickRow.append(b);
  });
  el.append(h('div', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)', marginTop: '12px' }, text: '① 두 음을 골라요' }), pickRow);

  function renderPicked() {
    Object.entries(pickBtns).forEach(([m, b]) => b.classList.toggle('on', picked.includes(Number(m))));
  }

  el.append(h('div', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)', marginTop: '14px' }, text: '② 소리마다 길이를 정해요' }));
  const board = h('div', { class: 'lp-board' });
  el.append(board);

  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);

  const actions = h('div', { class: 'composer-foot' });
  const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '들어 보기');
  const saveBtn = h('button', { class: 'btn ghost', type: 'button' }, '저장하기');
  actions.append(playBtn, saveBtn);
  el.append(actions);
  const savedFlag = h('div');
  el.append(savedFlag);
  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  function renderSlots() {
    board.innerHTML = '';
    slots.forEach((s, i) => {
      if (!picked.includes(s.midi)) s.midi = picked[i % picked.length] || picked[0];
      const card = h('div', { class: 'lp-slot' + (s.long ? ' long' : '') },
        h('button', { class: 'lp-note', type: 'button', text: noteLabel(s.midi, noteStyle(ctx)), 'aria-label': '음을 바꾸기' }),
        h('button', { class: 'lp-len', type: 'button', text: s.long ? '길게 (2박)' : '짧게 (반 박)' }),
        h('span', { class: 'lp-bar' }, h('i', { style: { width: s.long ? '88%' : '24%' } }))
      );
      card.querySelector('.lp-note').addEventListener('click', () => {
        const idx = picked.indexOf(s.midi);
        s.midi = picked[(idx + 1) % picked.length];
        savedId = null; savedFlag.innerHTML = '';
        renderSlots();
      });
      card.querySelector('.lp-len').addEventListener('click', () => {
        s.long = !s.long;
        savedId = null; savedFlag.innerHTML = '';
        renderSlots();
      });
      board.append(card);
    });
    updateHint();
  }

  function notes() {
    return slots.map((s) => ({ midi: s.midi, beats: s.long ? 2 : 0.5, rest: false }));
  }

  function updateHint() {
    const longs = slots.filter((s) => s.long).length;
    const shorts = slots.length - longs;
    hint.innerHTML = '';
    hint.append(h('span', {
      text: shorts && longs
        ? '짧은 소리와 긴 소리가 섞였어요. 들어 보고 마음에 들면 저장해요.'
        : '짧은 소리와 긴 소리를 하나씩은 넣어 볼까요?',
    }));
    if (ctxProgress) ctxProgress();
  }

  playBtn.addEventListener('click', () => {
    audio.stopAll();
    audio.playRhythm({
      events: patternToEvents([]).concat(notes().map((n, i) => ({
        at: notes().slice(0, i).reduce((s, x) => s + x.beats, 0), beats: n.beats, midi: n.midi,
        valueId: n.beats >= 2 ? 'half' : 'eighth',
      }))),
      measures: 3, beatsPerMeasure: 4, bpm: 84,
      onEvent: (ev, i) => {
        const cell = board.children[i];
        if (cell) { cell.classList.add('now'); setTimeout(() => cell.classList.remove('now'), 260); }
      },
    });
    hint.textContent = '내가 만든 소리예요. 길이 차이가 들리나요?';
    played = true;
    if (ctxProgress) ctxProgress();
  });

  function doSave() {
    const comp = ctx.store.upsertComposition({
      id: savedId, dayId: ctx.day.id, source: 'length',
      title: step.title2 || '짧은 소리·긴 소리', notes: notes(),
    });
    savedId = comp.id;
    savedFlag.innerHTML = '';
    savedFlag.append(h('div', { class: 'saved-flag' },
      h('span', { html: ICON.check }), h('span', { text: '학습 기록에 저장했어요.' })));
    if (ctxProgress) ctxProgress();
    return comp;
  }
  saveBtn.addEventListener('click', doSave);

  renderPicked();
  renderSlots();

  return {
    el,
    isReady: () => slots.some((s) => s.long) && slots.some((s) => !s.long),
    setProgress(fn) { ctxProgress = fn; },
    beforeNext() { if (!savedId) doSave(); },
    destroy() { audio.stopAll(); },
  };
}

/* ============================================================
   Day 16 — 음표의 길이 (온음표·2분음표·4분음표)
   ============================================================ */
function noteValueLab(step, ctx) {
  const el = stepCard('note-value-lab');
  let ctxProgress = () => {};
  const played = new Set();
  const matched = new Set();
  let tries = 0;
  let dragCard = null;
  let selected = null;

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const beatPanel = h('div', { class: 'nv-beats' });
  const dots = h('div', { class: 'nv-dots' });
  const beatText = h('div', { class: 'nv-btext', text: '음표를 눌러 길이를 들어 보세요' });
  beatPanel.append(dots, beatText);
  for (let i = 0; i < 4; i++) dots.append(h('i'));

  const row = h('div', { class: 'nv-row' });
  ['whole', 'half', 'quarter'].forEach((id) => {
    const v = VALUES[id];
    const card = h('button', { class: 'nv-card', type: 'button' },
      h('span', { class: 'nv-fig' }, noteGlyph(id, { height: 52 })),
      h('span', { class: 'nv-name', text: v.label }),
      h('span', { class: 'nv-len', text: `${v.beats}박` })
    );
    card.dataset.value = id;
    card.addEventListener('click', () => {
      audio.stopAll();
      const spb = 60 / 80;
      audio.play(60, { dur: v.beats * spb * 0.96, vel: 0.85 });
      played.add(id);
      let n = 0;
      Array.from(dots.children).forEach((d) => d.classList.remove('on'));
      beatText.innerHTML = '';
      beatText.append(h('b', { text: `${v.label} = ${v.beats}박` }),
        h('span', { class: 'tiny muted', text: ' · 박자를 세어 보세요' }));
      const iv = setInterval(() => {
        if (n >= v.beats) { clearInterval(iv); return; }
        dots.children[n].classList.add('on');
        n++;
      }, spb * 1000);
      setTimeout(() => { if (ctxProgress) ctxProgress(); }, 200);
    });
    row.append(card);
  });
  el.append(row, beatPanel);

  el.append(h('div', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)', marginTop: '18px' }, text: '음표와 길이를 짝지어 보세요' }));
  const matchWrap = h('div', { class: 'nv-match' });
  const left = h('div', { class: 'nv-col' });
  const right = h('div', { class: 'nv-col' });
  const noteOrder = ['quarter', 'whole', 'half'];
  const lenOrder = ['half', 'quarter', 'whole'];
  const noteCards = {};
  noteOrder.forEach((id) => {
    const v = VALUES[id];
    const c = h('button', { class: 'nv-drag', type: 'button', dataset: { value: id } },
      h('span', { class: 'nv-fig' }, noteGlyph(id, { height: 40 })),
      h('span', { class: 'nv-name', text: v.label })
    );
    c.addEventListener('pointerdown', (e) => {
      if (matched.has(id)) return;
      startDrag(e, id);
    });
    c.addEventListener('click', () => {
      if (matched.has(id)) return;
      selected = selected === id ? null : id;
      paintSelected();
      hint.textContent = selected ? '이제 오른쪽에서 맞는 박을 눌러 보세요.' : '';
    });
    noteCards[id] = c;
    left.append(c);
  });
  lenOrder.forEach((id) => {
    const v = VALUES[id];
    const slot = h('button', { class: 'nv-slot', type: 'button', dataset: { value: id } },
      h('b', { text: `${v.beats}박` }),
      h('span', { class: 'tiny muted', text: v.beats === 4 ? '가장 길어요' : v.beats === 2 ? '중간이에요' : '한 박이에요' })
    );
    slot.addEventListener('click', () => {
      const src = selected || (dragCard && dragCard.id);
      if (!src) { hint.textContent = '먼저 왼쪽 음표를 골라 주세요.'; return; }
      tryMatch(src, id);
    });
    right.append(slot);
  });
  matchWrap.append(left, right);
  el.append(matchWrap);

  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);
  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  function paintSelected() {
    Object.entries(noteCards).forEach(([id, c]) => c.classList.toggle('sel', selected === id));
  }

  let ghost = null;
  function startDrag(e, id) {
    e.preventDefault();
    dragCard = { id, startX: e.clientX, startY: e.clientY };
    ghost = h('div', { class: 'nv-ghost' }, h('span', { class: 'nv-fig' }, noteGlyph(id, { height: 40 })));
    document.body.append(ghost);
    moveGhost(e.clientX, e.clientY);
    const move = (ev) => moveGhost(ev.clientX, ev.clientY);
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      if (ghost) { ghost.remove(); ghost = null; }
      const node = document.elementFromPoint(ev.clientX, ev.clientY);
      const slot = node && node.closest && node.closest('.nv-slot');
      if (slot) tryMatch(id, slot.dataset.value);
      dragCard = null;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }
  function moveGhost(x, y) {
    if (!ghost) return;
    ghost.style.left = x + 'px';
    ghost.style.top = y + 'px';
  }

  function tryMatch(noteId, lenId) {
    if (matched.has(noteId)) return;
    if (noteId === lenId) {
      matched.add(noteId);
      const c = noteCards[noteId];
      c.classList.remove('sel');
      c.classList.add('done');
      const slot = right.querySelector(`.nv-slot[data-value="${lenId}"]`);
      if (slot) { slot.classList.add('done'); slot.append(h('span', { class: 'nv-check', text: '✓' })); }
      hint.innerHTML = '';
      hint.append(h('span', { text: `${VALUES[noteId].label}는 ${VALUES[noteId].beats}박이에요. 맞아요!` }));
      if (matched.size === 3) confetti(el, 14);
      if (ctxProgress) ctxProgress();
    } else {
      tries++;
      hint.textContent = tries >= 2
        ? '음표를 다시 눌러 길이를 들어 보고, 박 수를 세어 봐요.'
        : '조금 달라요. 음표를 다시 눌러 들어 볼까요?';
      const c = noteCards[noteId];
      c.classList.add('shake');
      setTimeout(() => c.classList.remove('shake'), 500);
    }
    selected = null;
    paintSelected();
  }

  return {
    el,
    isReady: () => played.size === 3 && matched.size === 3,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); },
  };
}

/* ============================================================
   Day 16~21 — 마디 리듬 만들기 (박자 합계 자동 계산)
   ============================================================ */
function measureEditor(step, ctx) {
  const el = stepCard('measure-editor');
  const cfg = {
    measures: step.measures || 1,
    beats: step.beatsPerMeasure || 4,
    palette: step.palette || ['quarter', 'half', 'eighth', 'quarterRest', 'halfRest'],
    meterChoices: step.meterChoices || null,
    save: !!step.save,
    titleField: step.titleField !== false && !!step.save,
    tempo: step.tempo || 76,
    initial: step.initial || null,
    showMeter: step.showMeter || null,
  };
  let beats = cfg.beats;
  let measures = [];
  let active = 0;
  let savedId = null;
  let ctxProgress = () => {};
  let playing = false;

  function fresh() {
    if (cfg.initial && cfg.initial.length) {
      measures = cfg.initial.map((m) => m.slice());
      return;
    }
    measures = Array.from({ length: cfg.measures }, () => []);
  }
  fresh();

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const top = h('div', { class: 'me-top' });
  if (cfg.meterChoices) {
    const seg = h('div', { class: 'seg' });
    cfg.meterChoices.forEach((b) => {
      const btn = h('button', { type: 'button', class: b === beats ? 'on' : '', text: `${b}/4` });
      btn.addEventListener('click', () => {
        Array.from(seg.children).forEach((c) => c.classList.toggle('on', c === btn));
        beats = b;
        render();
      });
      seg.append(btn);
    });
    top.append(h('span', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)' }, text: '박자' }), seg);
  } else {
    top.append(h('span', { class: 'pill slate', text: `${beats}/4박자` }));
  }
  top.append(h('span', { class: 'tiny muted', style: { marginLeft: 'auto' }, text: '마디를 눌러 고른 뒤 아래에서 음표를 넣어요' }));
  el.append(top);
  const titleHost = h('div', { class: 'me-title-host' });
  if (cfg.save && cfg.titleField) el.append(titleHost);

  const board = h('div', { class: 'me-board' });
  el.append(board);

  const palette = h('div', { class: 'me-palette' });
  cfg.palette.forEach((id) => {
    const card = valueCard(id, {
      onClick: () => {
        const m = measures[active];
        const sum = m.reduce((s, x) => s + valueOf(x).beats, 0);
        m.push(id);
        savedId = null;
        flag.innerHTML = '';
        hint.innerHTML = '';
        if (sum + valueOf(id).beats > beats) {
          hint.append(h('span', { text: `${active + 1}마디가 ${(sum + valueOf(id).beats) - beats}박 넘었어요. 음표를 지우거나 바꿔 볼까요?` }));
        }
        render();
      },
    });
    palette.append(card);
  });
  el.append(palette);

  const sumRow = h('div', { class: 'me-sums' });
  el.append(sumRow);

  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);

  const actions = h('div', { class: 'composer-foot' });
  const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '들어 보기');
  const clearBtn = h('button', { class: 'btn ghost', type: 'button' }, '전부 지우기');
  actions.append(playBtn, clearBtn);
  el.append(actions);

  let titleInput = null;
  if (cfg.save && cfg.titleField) {
    titleInput = h('input', {
      class: 'title-input', type: 'text', maxlength: '24',
      placeholder: '리듬곡 제목 (예: 비 오는 날)',
      value: step.defaultTitle || '',
    });
    titleInput.addEventListener('input', () => {
      if (savedId) ctx.store.updateComposition(savedId, { title: titleInput.value });
    });
    titleHost.append(titleInput);
  }
  const saveBtn = cfg.save ? h('button', { class: 'btn ghost', type: 'button', style: { width: '100%', marginTop: '10px' } }, '리듬곡 저장하기') : null;
  if (saveBtn) el.append(saveBtn);
  const flag = h('div');
  el.append(flag);

  const scoreBox = h('details', { class: 'me-score-box' },
    h('summary', { text: '악보로 보기' }),
    h('div', { class: 'me-score' })
  );
  el.append(scoreBox);

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  function allEvents() {
    const out = [];
    measures.forEach((m, mi) => {
      let at = mi * beats;
      m.forEach((id) => {
        const v = valueOf(id);
        out.push({ at, beats: v.beats, valueId: id, rest: v.kind === 'rest', midi: 60 });
        at += v.beats;
      });
    });
    return out;
  }

  function measureSum(mi) {
    return measures[mi].reduce((s, id) => s + valueOf(id).beats, 0);
  }

  function renderScore() {
    const host = el.querySelector('.me-score');
    if (!host) return;
    host.innerHTML = '';
    const line = createRhythmLine({
      events: allEvents(), measures: cfg.measures, beatsPerMeasure: beats,
      labels: true, showBeats: true, showMeter: `${beats}/4`,
      emptyText: '여기를 눌러 음표를 넣어요',
    });
    host.append(line.el);
  }

  function render() {
    board.innerHTML = '';
    measures.forEach((m, mi) => {
      const sum = measureSum(mi);
      const status = !m.length ? 'empty' : (Math.abs(sum - beats) < 0.001 ? 'ok' : (sum < beats ? 'short' : 'over'));
      const box = h('div', {
        class: 'me-measure ' + status + (mi === active ? ' active' : ''),
        dataset: { measure: String(mi) },
      });
      const head = h('div', { class: 'me-mhead' },
        h('span', { class: 'me-mnum', text: `${mi + 1}마디` }),
        h('span', { class: 'me-msum', text: `${sum} / ${beats}박` })
      );
      if (status === 'short' || status === 'over') {
        head.append(h('span', {
          class: 'me-warn',
          text: status === 'short' ? `${+(beats - sum).toFixed(2)}박 부족` : `${+(sum - beats).toFixed(2)}박 넘음`,
        }));
      }
      const notes = h('div', { class: 'me-mnotes' });
      if (!m.length) notes.append(h('span', { class: 'me-empty', text: '음표를 넣어 보세요' }));
      m.forEach((id, i) => {
        const v = valueOf(id);
        const chip = h('button', {
          class: 'me-note' + (v.kind === 'rest' ? ' rest' : ''), type: 'button',
          title: '눌러서 지우기',
        },
          h('span', { class: 'me-note-fig' }, noteGlyph(v.id, { height: 30 })),
          h('span', { class: 'me-note-lb', text: v.short })
        );
        chip.addEventListener('click', (e) => {
          e.stopPropagation();
          m.splice(i, 1);
          savedId = null;
          flag.innerHTML = '';
          render();
        });
        notes.append(chip);
      });
      box.append(head, notes);
      box.addEventListener('click', () => {
        if (active !== mi) { active = mi; render(); }
      });
      board.append(box);
    });

    const total = measures.reduce((s, m) => s + m.reduce((a, id) => a + valueOf(id).beats, 0), 0);
    sumRow.innerHTML = '';
    sumRow.append(h('span', { class: 'tiny muted', text: `전체 ${total}박 · 8분음표 2개 = 1박, 쉼표도 박에 포함해요` }));
    const allOk = measures.every((m, mi) => Math.abs(measureSum(mi) - beats) < 0.001) && measures.some((m) => m.length);
    if (allOk) sumRow.append(h('span', { class: 'pill sage', text: '박자가 모두 맞았어요' }));
    renderScore();
    if (ctxProgress) ctxProgress();
  }

  playBtn.addEventListener('click', () => {
    if (playing) { audio.stopAll(); playing = false; return; }
    const evs = allEvents();
    if (!evs.length) { hint.textContent = '먼저 음표를 넣어 주세요.'; return; }
    audio.stopAll();
    playing = true;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.stop }), h('span', { text: '멈춤' }));
    const lineHost = el.querySelector('.me-score');
    const subs = cfg.palette.includes('eighth') ? 2 : 1;
    const totalBeats = cfg.measures * beats;
    audio.playRhythm({
      events: evs,
      measures: cfg.measures, beatsPerMeasure: beats, bpm: cfg.tempo, subdivision: subs,
      countIn: 0,
      onBeat: (b, inM, strong) => {
        const box = board.children[Math.floor(b / beats)];
        Array.from(board.children).forEach((x) => x.classList.remove('now'));
        if (box) box.classList.add('now');
        hint.innerHTML = '';
        hint.append(h('span', { class: 'beat-pill' + (strong ? ' strong' : ''),
          text: b < 0 ? '준비' : `${Math.floor(b / beats) + 1}마디 · ${inM + 1}박` }));
      },
      onEvent: (ev, i) => {
        const host = el.querySelector('.me-score');
        if (!host || !lineHost) return;
        const cells = host.querySelectorAll('.rs-note');
        cells.forEach((c) => c.classList.toggle('is-on', Number(c.dataset.index) === i));
      },
      onEnd: () => {
        playing = false;
        playBtn.innerHTML = '';
        playBtn.append(h('span', { html: ICON.play }), h('span', { text: '들어 보기' }));
        Array.from(board.children).forEach((x) => x.classList.remove('now'));
        const host = el.querySelector('.me-score');
        if (host) host.querySelectorAll('.rs-note.is-on').forEach((c) => c.classList.remove('is-on'));
        hint.innerHTML = '';
        hint.append(h('span', { text: '내 리듬이에요. 어디가 길고 어디가 짧은지 들리나요?' }));
      },
    });
    if (ctxProgress) ctxProgress();
  });

  clearBtn.addEventListener('click', () => {
    audio.stopAll();
    measures = Array.from({ length: cfg.measures }, () => []);
    savedId = null;
    flag.innerHTML = '';
    render();
  });

  function titleValue() {
    return (titleInput && titleInput.value.trim()) || step.defaultTitle || '나의 리듬곡';
  }

  function doSave() {
    const evs = allEvents();
    if (!evs.length) return null;
    const comp = ctx.store.upsertComposition({
      id: savedId, dayId: ctx.day.id, source: step.source || 'rhythm4',
      title: titleValue(), bpm: cfg.tempo, meter: `${beats}/4`,
      notes: evs.map((e) => ({ midi: e.rest ? null : 60, beats: e.beats, rest: e.rest })),
    });
    savedId = comp.id;
    flag.innerHTML = '';
    flag.append(h('div', { class: 'saved-flag' },
      h('span', { html: ICON.check }),
      h('span', { text: `"${comp.title}" 리듬곡을 저장했어요. 학습 기록에서 다시 들을 수 있어요.` })));
    if (ctxProgress) ctxProgress();
    return comp;
  }

  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      if (!isReady()) { hint.textContent = '모든 마디를 박자에 맞게 채우면 저장할 수 있어요.'; return; }
      doSave();
    });
  }

  function isReady() {
    return measures.length === cfg.measures
      && measures.every((m, mi) => Math.abs(measureSum(mi) - beats) < 0.001)
      && measures.reduce((s, m) => s + m.length, 0) >= 2;
  }

  render();

  return {
    el,
    isReady,
    setProgress(fn) { ctxProgress = fn; },
    beforeNext() {
      if (cfg.save && isReady() && !savedId) doSave();
    },
    destroy() {
      audio.stopAll();
      if (cfg.save && isReady() && !savedId) doSave();
    },
  };
}

/* ============================================================
   Day 17 — 1박을 두 칸으로 (8분음표)
   ============================================================ */
function eighthLab(step, ctx) {
  const el = stepCard('eighth-lab');
  const cells = [true, false, true, false, true, false, true, false];
  let bpm = 66;
  let played = false;
  let playing = false;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));
  el.append(h('div', { class: 'tip-inline' },
    h('span', { class: 'ti', text: '👀' }),
    h('span', { text: '한 칸 = 8분음표(반 박), 두 칸 = 1박이에요. 칸을 두 개 채우면 한 박이 완성돼요.' })
  ));

  const board = h('div', { class: 'eighth-board' });
  el.append(board);
  const beatRow = h('div', { class: 'eighth-beats' });
  el.append(beatRow);

  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);

  const actions = h('div', { class: 'composer-foot' });
  const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '느린 템포로 들어 보기');
  actions.append(playBtn);
  el.append(actions);
  el.append(tempoSeg([{ value: 56, label: '아주 느리게' }, { value: 66, label: '느리게' }, { value: 80, label: '조금 빠르게' }], bpm, (v) => {
    bpm = v;
    if (playing) { audio.stopAll(); playing = false; playBtn.innerHTML = ''; playBtn.append(h('span', { html: ICON.play }), h('span', { text: '느린 템포로 들어 보기' })); }
  }));

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  function render() {
    board.innerHTML = '';
    beatRow.innerHTML = '';
    for (let b = 0; b < 4; b++) {
      const pair = h('div', { class: 'eighth-pair', dataset: { beat: String(b) } });
      for (let k = 0; k < 2; k++) {
        const i = b * 2 + k;
        const cell = h('button', { class: 'eighth-cell' + (cells[i] ? ' on' : ''), type: 'button', dataset: { i: String(i) } },
          h('span', { class: 'ec-glyph' }, noteGlyph('eighth', { height: 34 })),
          h('span', { class: 'ec-lb', text: cells[i] ? '8분음표' : '쉼' })
        );
        cell.addEventListener('click', () => {
          cells[i] = !cells[i];
          render();
        });
        pair.append(cell);
      }
      board.append(pair);
      beatRow.append(h('span', { class: 'eb', text: `${b + 1}박` }));
    }
    const on = cells.filter(Boolean).length;
    hint.innerHTML = '';
    hint.append(h('span', { text: `8분음표 ${on}개 · ${on / 2}박` }));
    if (ctxProgress) ctxProgress();
  }
  render();

  function events() {
    const out = [];
    cells.forEach((on, i) => {
      if (!on) return;
      out.push({ at: i * 0.5, beats: 0.5, valueId: 'eighth', midi: 60 });
    });
    return out;
  }

  playBtn.addEventListener('click', () => {
    if (playing) { audio.stopAll(); playing = false; return; }
    const evs = events();
    if (!evs.length) { hint.textContent = '칸을 하나 이상 채워 주세요.'; return; }
    audio.stopAll();
    playing = true;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.stop }), h('span', { text: '멈춤' }));
    audio.playRhythm({
      events: evs, measures: 1, beatsPerMeasure: 4, bpm, subdivision: 2, countIn: 4,
      onBeat: (b, inM, strong) => {
        Array.from(board.children).forEach((p, i) => p.classList.toggle('now', b >= 0 && Math.floor(b) === i));
        if (b < 0) hint.textContent = '하나, 둘, 셋, 넷 — 이제 시작해요!';
      },
      onEvent: (ev, i) => {
        const cell = board.querySelector(`.eighth-cell[data-i="${Math.round(ev.at / 0.5)}"]`);
        if (cell) { cell.classList.add('hit'); setTimeout(() => cell.classList.remove('hit'), 160); }
      },
      onEnd: () => {
        playing = false;
        playBtn.innerHTML = '';
        playBtn.append(h('span', { html: ICON.play }), h('span', { text: '느린 템포로 들어 보기' }));
        Array.from(board.children).forEach((p) => p.classList.remove('now'));
        hint.textContent = '한 박 안에서 두 번 움직이는 소리, 들리나요?';
      },
    });
    played = true;
    if (ctxProgress) ctxProgress();
  });

  return {
    el,
    isReady: () => played && cells.filter(Boolean).length >= 2,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); },
  };
}

/* ============================================================
   Day 18 — 쉼표 (박자는 멈추지 않아요)
   ============================================================ */
function restFollow(step, ctx) {
  const el = stepCard('rest-follow');
  const patterns = step.patterns || [
    ['quarter', 'quarterRest', 'quarter', 'quarter'],
    ['quarter', 'halfRest', 'quarter', 'quarter'],
    ['eighth', 'eighth', 'quarterRest', 'quarter', 'quarter'],
  ];
  let pi = 0;
  let playing = false;
  let plays = 0;
  let taps = 0;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));
  el.append(h('div', { class: 'tip-inline' },
    h('span', { class: 'ti', text: '🥁' }),
    h('span', { text: '쉼표에서는 소리를 내지 않지만 박자는 계속 흘러요. 화면의 박자 표시가 멈추지 않는지 봐요.' })
  ));

  const chips = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '12px' } });
  patterns.forEach((p, i) => {
    const b = h('button', { class: 'pill' + (i === pi ? ' gold' : ''), type: 'button', style: { minHeight: '40px', padding: '8px 13px' }, text: `${i + 1}번 리듬` });
    b.addEventListener('click', () => {
      pi = i;
      audio.stopAll();
      Array.from(chips.children).forEach((c) => c.classList.toggle('gold', c === b));
      renderLine();
    });
    chips.append(b);
  });
  el.append(chips);

  const beatPanel = h('div', { class: 'rf-panel' });
  const beatNum = h('div', { class: 'beat-number idle', text: '1' });
  const beatDots = h('div', { class: 'beat-dots' });
  for (let i = 0; i < 4; i++) beatDots.append(h('i'));
  beatPanel.append(beatNum, beatDots);
  el.append(beatPanel);

  const scoreHost = h('div', { class: 'rf-score' });
  el.append(scoreHost);

  const cue = h('div', { class: 'rf-cue' });
  el.append(cue);

  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);

  const actions = h('div', { class: 'composer-foot' });
  const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '박자 시작');
  const tapBtn = h('button', { class: 'btn ghost', type: 'button' }, '따라 치기 (톡)');
  actions.append(playBtn, tapBtn);
  el.append(actions);

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  let line = null;
  function renderLine() {
    const evs = patternToEvents(patterns[pi]);
    scoreHost.innerHTML = '';
    line = createRhythmLine({ events: evs, measures: 1, beatsPerMeasure: 4, labels: true, showMeter: '4/4' });
    scoreHost.append(line.el);
    cue.innerHTML = '';
    cue.append(h('span', { text: '박자 시작을 누르면 1·2·3·4를 세고 리듬이 시작돼요.' }));
  }
  renderLine();

  function stopAll() {
    audio.stopAll();
    playing = false;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.play }), h('span', { text: '박자 시작' }));
    beatNum.classList.add('idle');
    beatNum.textContent = '1';
    Array.from(beatDots.children).forEach((d) => d.classList.remove('on'));
    if (line) line.clearOn();
  }

  playBtn.addEventListener('click', () => {
    if (playing) { stopAll(); return; }
    audio.stopAll();
    playing = true;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.stop }), h('span', { text: '멈춤' }));
    const evs = patternToEvents(patterns[pi]);
    audio.playRhythm({
      events: evs, measures: 1, beatsPerMeasure: 4, bpm: step.bpm || 72, countIn: 4,
      onBeat: (b, inM, strong) => {
        if (b < 0) {
          beatNum.classList.remove('idle');
          beatNum.textContent = String(inM + 1);
          return;
        }
        beatNum.classList.remove('idle');
        beatNum.textContent = String(inM + 1);
        Array.from(beatDots.children).forEach((d, i) => d.classList.toggle('on', i === inM));
        if (strong) { beatNum.style.transform = 'scale(1.12)'; setTimeout(() => { beatNum.style.transform = ''; }, 120); }
      },
      onEvent: (ev, i) => {
        if (line) { line.setOn(i); line.pulse(i); }
        const v = valueOf(ev.valueId || 'quarter');
        cue.innerHTML = '';
        cue.append(v.kind === 'rest'
          ? h('span', { class: 'rf-rest', text: '쉬어요 — 박자는 계속 가요' })
          : h('span', { class: 'rf-sound', text: `소리! (${v.short})` }));
      },
      onEnd: () => {
        stopAll();
        cue.innerHTML = '';
        cue.append(h('span', { text: '쉼표 사이로도 1·2·3·4가 계속 흘렀어요.' }));
        plays++;
        if (ctxProgress) ctxProgress();
      },
    });
  });

  tapBtn.addEventListener('click', () => {
    taps++;
    audio.clap(undefined, 0.8);
    tapBtn.classList.add('hit');
    setTimeout(() => tapBtn.classList.remove('hit'), 140);
    if (taps === 4) hint.textContent = '손뼉으로도 박을 세어 봤어요. 아주 잘하고 있어요.';
    if (ctxProgress) ctxProgress();
  });

  return {
    el,
    isReady: () => plays >= 2 && taps >= 3,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { stopAll(); },
  };
}

/* ============================================================
   Day 19 — 박자 (2/4 · 3/4 · 4/4)
   ============================================================ */
function meterLab(step, ctx) {
  const el = stepCard('meter-lab');
  const meters = step.meters || [2, 3, 4];
  let beats = step.defaultMeter || meters[0];
  let clapOn = false;
  let running = null;
  let ctxProgress = () => {};
  const heard = new Set();

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const seg = h('div', { class: 'seg' });
  meters.forEach((b) => {
    const btn = h('button', { type: 'button', class: b === beats ? 'on' : '', text: `${b}/4` });
    btn.addEventListener('click', () => {
      beats = b;
      Array.from(seg.children).forEach((c) => c.classList.toggle('on', c === btn));
      stop();
      render();
    });
    seg.append(btn);
  });
  el.append(h('div', { class: 'row wrap', style: { gap: '10px', marginTop: '12px', alignItems: 'center' } },
    h('span', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)' }, text: '박자 고르기' }), seg));

  const panel = h('div', { class: 'meter-panel' });
  const ring = h('div', { class: 'meter-ring' });
  const count = h('div', { class: 'meter-count', text: '1' });
  panel.append(ring, count);
  el.append(panel);

  const meterNote = h('div', { class: 'meter-note' });
  el.append(meterNote);

  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);

  const actions = h('div', { class: 'composer-foot' });
  const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '박자 시작');
  const clapBtn = h('button', { class: 'toggle', type: 'button', 'aria-pressed': 'false' }, h('span', { class: 'tsw' }), '손뼉 소리');
  actions.append(playBtn, clapBtn);
  el.append(actions);

  el.append(tempoSeg([{ value: 66, label: '느리게' }, { value: 84, label: '보통' }, { value: 100, label: '빠르게' }], 84, (v) => { bpm = v; if (running) { stop(); start(); } }));
  let bpm = 84;

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  function render() {
    ring.innerHTML = '';
    for (let i = 0; i < beats; i++) {
      const dot = h('i', { class: i === 0 ? 'strong' : '', dataset: { i: String(i) } });
      ring.append(dot);
    }
    meterNote.innerHTML = '';
    meterNote.append(h('b', { text: `${beats}박자` }), h('span', {
      text: beats === 2 ? ' · 두 박이 한 묶음이에요' : beats === 3 ? ' · 세 박이 한 묶음, 왈츠처럼' : ' · 네 박이 한 묶음이에요',
    }));
    count.textContent = '1';
    if (ctxProgress) ctxProgress();
  }
  render();

  function start() {
    audio.stopAll();
    running = audio.startMetronome({
      bpm, beats, clapOn,
      onBeat: (i, strong) => {
        count.textContent = String(i + 1);
        Array.from(ring.children).forEach((d, k) => {
          d.classList.toggle('on', k === i);
          d.classList.toggle('strong-now', k === i && strong);
        });
        if (strong) {
          count.style.transform = 'scale(1.14)';
          setTimeout(() => { count.style.transform = ''; }, 120);
        }
      },
    });
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.stop }), h('span', { text: '멈춤' }));
    heard.add(beats);
    hint.innerHTML = '';
    hint.append(h('span', { text: `${beats}박자예요. 첫 박을 조금 더 크게 들으며 손뼉을 쳐 보세요.` }));
    if (ctxProgress) ctxProgress();
  }
  function stop() {
    if (running) running();
    running = null;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.play }), h('span', { text: '박자 시작' }));
    Array.from(ring.children).forEach((d) => d.classList.remove('on', 'strong-now'));
  }

  playBtn.addEventListener('click', () => { if (running) stop(); else start(); });
  clapBtn.addEventListener('click', () => {
    clapOn = !clapOn;
    clapBtn.setAttribute('aria-pressed', clapOn ? 'true' : 'false');
    if (running) { stop(); start(); }
  });

  return {
    el,
    isReady: () => heard.size >= meters.length,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { stop(); audio.stopAll(); },
  };
}

/* ============================================================
   Day 20 — 들은 리듬 찾기 (악보를 리듬으로 읽기)
   ============================================================ */
function rhythmRead(step, ctx) {
  const el = stepCard('rhythm-read');
  const rounds = step.rounds || [];
  let ri = 0;
  let solved = 0;
  let wrongThis = 0;
  let playing = false;
  let ctxProgress = () => {};
  let current = null;

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const mission = h('div', { class: 'mission' });
  const mText = h('div', { class: 'm-text' });
  const mCount = h('span', { class: 'm-count' });
  mission.append(h('span', { class: 'm-ic', text: '🎧' }),
    h('div', { style: { flex: '1', minWidth: '0' } }, h('div', { class: 'm-label', text: '이 리듬을 찾아 주세요' }), mText), mCount);
  el.append(mission);

  const listenRow = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '12px' } });
  const playBtn = h('button', { class: 'btn primary btn-sm', type: 'button' }, icon('play'), '리듬 듣기');
  listenRow.append(playBtn);
  el.append(listenRow);

  const options = h('div', { class: 'rr-options' });
  el.append(options);

  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  let lines = [];

  function renderRound() {
    const r = rounds[ri];
    mText.innerHTML = '';
    mText.append(h('b', { text: `${ri + 1}번째 리듬` }));
    mCount.textContent = `${ri + 1} / ${rounds.length}`;
    options.innerHTML = '';
    lines = [];
    wrongThis = 0;
    r.options.forEach((opt, oi) => {
      const evs = patternToEvents(opt.values);
      const line = createRhythmLine({ events: evs, measures: opt.values.length > 4 ? 2 : 1, beatsPerMeasure: 4, labels: true, showMeter: '4/4' });
      const card = h('button', { class: 'rr-opt', type: 'button' },
        h('span', { class: 'rr-label', text: oi === 0 ? 'A' : 'B' }), line.el);
      card.addEventListener('click', () => choose(oi, card, line));
      options.append(card);
      lines.push({ line, values: opt.values, card });
    });
    hint.innerHTML = '';
    hint.append(h('span', { text: '먼저 리듬을 듣고, 악보를 보고 골라 보세요.' }));
  }

  function playRound() {
    const r = rounds[ri];
    if (playing) { audio.stopAll(); playing = false; return; }
    audio.stopAll();
    playing = true;
    const evs = patternToEvents(r.answer);
    current = audio.playRhythm({
      events: evs, measures: r.answer.length > 4 ? 2 : 1, beatsPerMeasure: 4, bpm: 72, countIn: 4,
      onEvent: (ev, i) => {
        const target = lines.find((l) => l.values === r.answer);
        if (target) target.line.setOn(i);
      },
      onEnd: () => {
        playing = false;
        if (lines.length) lines.forEach((l) => l.line.clearOn());
      },
    });
    if (ctxProgress) ctxProgress();
  }

  function choose(oi, card, line) {
    const r = rounds[ri];
    if (card.classList.contains('right')) return;
    if (oi === r.answerIndex) {
      card.classList.add('right');
      hint.innerHTML = '';
      hint.append(h('div', { class: 'quiz-feedback' },
        h('span', { class: 'qf-ic', text: '✓' }),
        h('span', { text: r.explain || '맞아요. 음표의 길이를 잘 읽었어요.' })));
      solved++;
      setTimeout(() => {
        if (ri < rounds.length - 1) { ri++; renderRound(); } else { finish(); }
      }, 900);
      if (ctxProgress) ctxProgress();
    } else {
      wrongThis++;
      card.classList.add('wrong');
      setTimeout(() => card.classList.remove('wrong'), 700);
      hint.innerHTML = '';
      hint.append(h('span', { text: wrongThis >= 2
        ? '정답을 바로 알려 주지 않을게요. 표시된 마디를 다시 들려줄게요.'
        : '조금 달라요. 그 마디를 다시 들어 볼까요?' }));
      replaySegment(oi, r);
    }
  }

  function replaySegment(oi, r) {
    const wrongVals = r.options[oi].values;
    let diff = 0;
    for (let i = 0; i < Math.max(wrongVals.length, r.answer.length); i++) {
      if (wrongVals[i] !== r.answer[i]) { diff = i; break; }
    }
    const measure = Math.floor(diff / 4);
    const start = measure * 4;
    const evs = patternToEvents(r.answer.slice(start, start + 4), { startAt: start });
    audio.playRhythm({ events: evs, measures: 2, beatsPerMeasure: 4, bpm: 72, countIn: 4,
      onEvent: (ev, i) => {
        const target = lines.find((l) => l.values === r.answer);
        if (target) {
          target.line.setMeasureOn(measure);
          target.line.setOn(ev.at);
        }
      },
      onEnd: () => { if (lines.length) { lines.forEach((l) => { l.line.clearOn(); l.line.clearMeasure(); }); } },
    });
  }

  function finish() {
    options.innerHTML = '';
    options.append(h('div', { class: 'mission-ok' },
      h('span', { html: ICON.check }), h('span', { text: '모든 리듬을 악보에서 찾았어요!' })));
    hint.innerHTML = '<span>이제 악보만 보고도 리듬을 읽을 수 있어요.</span>';
    confetti(el, 14);
    if (ctxProgress) ctxProgress();
  }

  playBtn.addEventListener('click', playRound);
  renderRound();

  return {
    el,
    isReady: () => solved === rounds.length,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); },
  };
}

/* ============================================================
   Day 21 — 내 리듬곡 발표 (손뼉과 피아노)
   ============================================================ */
function performRhythm(step, ctx) {
  const el = stepCard('perform-rhythm');
  let playing = false;
  let clapOn = false;
  let plays = 0;
  let ctxProgress = () => {};

  const saved = ctx.store.compositions.find((c) => c.dayId === ctx.day.id && (c.source === 'rhythm4' || c.source === 'rhythm'));
  let notes = saved ? saved.notes.slice() : patternToEvents(['quarter', 'eighth', 'eighth', 'quarterRest', 'quarter', 'quarter', 'half'])
    .map((e) => ({ midi: e.rest ? null : 60, beats: e.beats, rest: e.rest }));
  const title = saved ? saved.title : '나의 리듬곡';
  const beats = 4;
  const totalBeats = notes.reduce((s, n) => s + n.beats, 0);
  const measures = Math.max(1, Math.ceil(totalBeats / beats));

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  el.append(h('div', { class: 'pr-title' },
    h('span', { class: 'pill gold', text: '내가 만든 리듬곡' }),
    h('b', { text: `'${title}'` }),
    h('span', { class: 'tiny muted', text: saved ? '학습 기록에 저장된 리듬곡이에요' : '5단계에서 만든 리듬이 없어서 예시 리듬으로 연습해요' })
  ));

  const beatPanel = h('div', { class: 'rf-panel' });
  const beatNum = h('div', { class: 'beat-number idle', text: '1' });
  const beatDots = h('div', { class: 'beat-dots' });
  for (let i = 0; i < beats; i++) beatDots.append(h('i'));
  beatPanel.append(beatNum, beatDots);
  el.append(beatPanel);

  const evs = [];
  let at = 0;
  notes.forEach((n, i) => { evs.push({ at, beats: n.beats, rest: n.rest, midi: 60, valueId: n.beats === 4 ? 'whole' : n.beats === 2 ? 'half' : n.beats === 0.5 ? 'eighth' : n.beats === 1 ? 'quarter' : 'quarter' }); at += n.beats; });

  const scoreHost = h('div', { class: 'rf-score' });
  el.append(scoreHost);
  const line = createRhythmLine({ events: evs, measures, beatsPerMeasure: beats, labels: true, showMeter: '4/4' });
  scoreHost.append(line.el);

  const cue = h('div', { class: 'rf-cue' });
  el.append(cue);

  const actions = h('div', { class: 'composer-foot' });
  const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '박자 시작');
  const clapBtn = h('button', { class: 'toggle', type: 'button', 'aria-pressed': 'false' }, h('span', { class: 'tsw' }), '손뼉 소리');
  actions.append(playBtn, clapBtn);
  el.append(actions);

  el.append(h('div', { class: 'tip-inline' },
    h('span', { class: 'ti', text: '👏' }),
    h('span', { text: '먼저 손뼉으로 박자를 치며 리듬을 익혀 보세요. 그다음 진짜 피아노에서 도 한 음으로 연주해요.' })));

  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  clapBtn.addEventListener('click', () => {
    clapOn = !clapOn;
    clapBtn.setAttribute('aria-pressed', clapOn ? 'true' : 'false');
    if (playing) { audio.stopAll(); playing = false; play(); }
  });

  function stopUI() {
    audio.stopAll();
    playing = false;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.play }), h('span', { text: '박자 시작' }));
    beatNum.classList.add('idle');
    Array.from(beatDots.children).forEach((d) => d.classList.remove('on'));
    line.clearOn();
  }

  function play() {
    audio.stopAll();
    playing = true;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.stop }), h('span', { text: '멈춤' }));
    audio.playRhythm({
      events: evs, measures, beatsPerMeasure: beats, bpm: step.bpm || 80, countIn: 4, clapOn,
      onBeat: (b, inM) => {
        beatNum.classList.remove('idle');
        beatNum.textContent = String(inM + 1);
        Array.from(beatDots.children).forEach((d, i) => d.classList.toggle('on', i === inM));
      },
      onEvent: (ev, i) => {
        line.setOn(i);
        cue.innerHTML = '';
        cue.append(ev.rest
          ? h('span', { class: 'rf-rest', text: '쉬어요' })
          : h('span', { class: 'rf-sound', text: '소리!' }));
      },
      onEnd: () => {
        stopUI();
        plays++;
        cue.innerHTML = '';
        cue.append(h('span', { text: '처음부터 끝까지 리듬을 끝까지 연주했어요!' }));
        if (ctxProgress) ctxProgress();
      },
    });
  }

  playBtn.addEventListener('click', () => { if (playing) stopUI(); else play(); });

  return {
    el,
    isReady: () => plays >= 1,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { stopUI(); },
  };
}

export const RHYTHM_ACTIVITIES = {
  sustainLab,
  lengthPattern,
  noteValueLab,
  measureEditor,
  eighthLab,
  restFollow,
  meterLab,
  rhythmRead,
  performRhythm,
};
