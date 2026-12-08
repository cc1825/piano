/* ============================================================
   activities-extra.js — 2~4주차 새 활동
   옥타브 탐색 · 높은음자리표 · 짧은 악보 읽기 · 첫 악보 연주 · 박 만들기
   ============================================================ */

import { audio, noteLabel } from './audio.js';
import { createKeyboard } from './keyboard.js';
import { createStaff } from './staff.js';
import { createRhythmLine } from './rhythm.js';
import { h, guardianBlock, ICON, icon, confetti } from './ui.js';
import { songEvents, songMeasures, repertoireForWeek } from './repertoire.js';

function stepCard(extra = '') {
  return h('div', { class: 'step-card' + (extra ? ' ' + extra : '') });
}
const noteStyle = (ctx) => (ctx.settings && ctx.settings.noteStyle) || 'ko';
const pc = (m) => ((m % 12) + 12) % 12;

/* ============================================================
   Day 12 — 같은 도, 다른 높이 (옥타브)
   ============================================================ */
function octaveLab(step, ctx) {
  const create = step.mode === 'create';
  const el = stepCard('octave-lab');
  const heard = new Set();
  let found = new Set();
  let ctxProgress = () => {};
  const cs = [48, 60, 72];
  let slots = [48, 72, 48, 72];
  let savedId = null;
  let touched = false;

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  if (!create) {
    const row = h('div', { class: 'oct-cards' });
    cs.forEach((m, i) => {
      const b = h('button', { class: 'oct-card', type: 'button' },
        h('b', { text: noteLabel(m, noteStyle(ctx)) }),
        h('span', { text: ['낮은 도', '가운데 도', '높은 도'][i] }),
        h('span', { class: 'oct-hz', text: ['낮고 둥글어요', '가운데 높이', '밝고 가늘어요'][i] })
      );
      b.addEventListener('click', () => {
        audio.stopAll();
        audio.play(m, { dur: 1.4, vel: 0.85 });
        heard.add(m);
        b.classList.add('on');
        if (kb) kb.setHint(m);
        if (ctxProgress) ctxProgress();
      });
      row.append(b);
    });
    el.append(row);

    const kb = createKeyboard({
      noteStyle: noteStyle(ctx), labels: true,
      onKey: (m) => {
        if (!kb || kb.pressedMidis().length <= 1) audio.stopAll();
        audio.play(m, { dur: 1.0, vel: 0.85 });
        if (pc(m) === 0) {
          found.add(m);
          kb.light(m, 500);
          feedback.innerHTML = '';
          feedback.append(h('span', { text: `${noteLabel(m, noteStyle(ctx))}! 여기도 도예요.` }));
          renderFound();
        }
      },
      ariaLabel: '여러 옥타브의 도를 찾는 건반',
    });
    el.append(h('div', { class: 'keyboard-wrap' }, kb.el));
    const feedback = h('div', { class: 'feedback-line' });
    const foundRow = h('div', { class: 'row wrap', style: { gap: '6px', marginTop: '6px' } });
    el.append(feedback, foundRow);
    function renderFound() {
      foundRow.innerHTML = '';
      Array.from(found).sort((a, b) => a - b).forEach((m) => foundRow.append(h('span', { class: 'pill sage', text: `${noteLabel(m)} ${m === 48 ? '(낮은 도)' : m === 60 ? '(가운데 도)' : m === 72 ? '(높은 도)' : ''}` })));
      if (ctxProgress) ctxProgress();
    }
    return {
      el,
      isReady: () => heard.size >= 2 && found.size >= 2,
      setProgress(fn) { ctxProgress = fn; },
      destroy() { kb.destroy(); audio.stopAll(); },
    };
  }

  /* create 모드: 낮은 도·높은 도 질문-대답 */
  const board = h('div', { class: 'oct-slots' });
  el.append(board);
  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);
  const actions = h('div', { class: 'composer-foot' });
  const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '들어 보기');
  const saveBtn = h('button', { class: 'btn ghost', type: 'button' }, '저장하기');
  actions.append(playBtn, saveBtn);
  el.append(actions);
  const flag = h('div');
  el.append(flag);
  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  function render() {
    board.innerHTML = '';
    slots.forEach((m, i) => {
      const b = h('button', { class: 'oct-slot' + (m >= 72 ? ' high' : ''), type: 'button' },
        h('span', { class: 'os-num', text: String(i + 1) }),
        h('b', { text: m === 48 ? '낮은 도' : m === 60 ? '가운데 도' : '높은 도' })
      );
      b.addEventListener('click', () => {
        slots[i] = slots[i] === 48 ? 60 : slots[i] === 60 ? 72 : 48;
        touched = true;
        savedId = null;
        flag.innerHTML = '';
        render();
      });
      board.append(b);
    });
    if (ctxProgress) ctxProgress();
  }
  render();

  function doSave() {
    const comp = ctx.store.upsertComposition({
      id: savedId, dayId: ctx.day.id, source: 'octave',
      title: step.title2 || '낮은 도·높은 도 대화',
      notes: slots.map((m) => ({ midi: m, beats: 1, rest: false })),
    });
    savedId = comp.id;
    flag.innerHTML = '';
    flag.append(h('div', { class: 'saved-flag' }, h('span', { html: ICON.check }),
      h('span', { text: '학습 기록에 저장했어요.' })));
    if (ctxProgress) ctxProgress();
    return comp;
  }
  playBtn.addEventListener('click', () => {
    audio.stopAll();
    audio.sequence(slots.map((m) => ({ midi: m, beats: 1.1 })), {
      bpm: 84,
      onStep: (i, n) => {
        const s = board.children[i];
        if (s) { s.classList.add('now'); setTimeout(() => s.classList.remove('now'), 260); }
      },
    });
    hint.textContent = '낮은 도가 물음, 높은 도가 대답처럼 들리나요?';
  });
  saveBtn.addEventListener('click', doSave);

  return {
    el,
    isReady: () => touched && slots.some((m) => m < 60) && slots.some((m) => m >= 60),
    setProgress(fn) { ctxProgress = fn; },
    beforeNext() { if (touched && !savedId) doSave(); },
    destroy() { audio.stopAll(); if (touched && !savedId) doSave(); },
  };
}

/* ============================================================
   Day 16 — 높은음자리표 알아보기
   ============================================================ */
function clefLab(step, ctx) {
  const el = stepCard('clef-lab');
  let chose = false;
  let played = false;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const withClef = createStaff({ notes: [60, 62, 64], labels: true, interactive: false, compact: true, maxNotes: 3, ariaLabel: '높은음자리표가 있는 오선' });
  const noClef = createStaff({ notes: [60, 62, 64], labels: false, interactive: false, compact: true, maxNotes: 3, showClef: false, ariaLabel: '높은음자리표가 없는 오선' });

  const choices = h('div', { class: 'clef-choices' });
  const b1 = h('button', { class: 'clef-choice', type: 'button', dataset: { ok: '1' } },
    h('span', { class: 'cc-lb', text: 'A' }), h('div', { class: 'cc-staff' }, withClef.el));
  const b2 = h('button', { class: 'clef-choice', type: 'button', dataset: { ok: '0' } },
    h('span', { class: 'cc-lb', text: 'B' }), h('div', { class: 'cc-staff' }, noClef.el));
  choices.append(b1, b2);
  el.append(h('div', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)', marginTop: '12px' }, text: '① 어느 오선에 음이름을 읽는 기준 기호가 있나요?' }), choices);

  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);

  [b1, b2].forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.ok === '1') {
        chose = true;
        b.classList.add('right');
        b2.classList.remove('right');
        hint.innerHTML = '';
        hint.append(h('span', { text: '맞아요. 높은음자리표가 있어야 오선의 자리를 음이름과 연결해 읽을 수 있어요.' }));
        if (ctxProgress) ctxProgress();
      } else {
        b.classList.add('wrong');
        setTimeout(() => b.classList.remove('wrong'), 700);
        hint.innerHTML = '';
        hint.append(h('span', { text: '두 오선을 잘 살펴보세요. 맨 앞에 고리 모양 기호가 있는 쪽이에요.' }));
      }
    });
  });

  el.append(h('div', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)', marginTop: '16px' }, text: '② 높은음자리표가 있는 오선의 도·레·미를 들어 보세요' }));
  const playBtn = h('button', { class: 'btn primary btn-sm', type: 'button' }, icon('play'), '도·레·미 듣기');
  playBtn.addEventListener('click', () => {
    audio.stopAll();
    audio.sequence([{ midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 1.3 }], {
      bpm: 80,
      onStep: (i, n) => {
        withClef.flash(i, 320);
        if (kb) kb.light(n.midi, 320);
      },
    });
    played = true;
    if (ctxProgress) ctxProgress();
  });
  el.append(playBtn);

  const kb = createKeyboard({ noteStyle: noteStyle(ctx), onKey: (m) => audio.play(m, { dur: 0.9 }), ariaLabel: '도레미 건반' });
  el.append(h('div', { class: 'keyboard-wrap', style: { marginTop: '10px' } }, kb.el));

  el.append(h('p', { class: 'tiny muted', style: { marginTop: '8px' }, text: '다음 시간부터 이 기호가 있는 오선에서 가운데 도를 찾아요.' }));

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => chose && played,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { kb.destroy(); audio.stopAll(); },
  };
}

/* ============================================================
   Day 20 — 들은 멜로디를 악보에서 찾기
   ============================================================ */
function melodyRead(step, ctx) {
  const el = stepCard('melody-read');
  const rounds = step.rounds || [];
  let ri = 0;
  let solved = 0;
  let wrongThis = 0;
  let playing = false;
  let ctxProgress = () => {};
  let lines = [];

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const mission = h('div', { class: 'mission' });
  const mText = h('div', { class: 'm-text' });
  const mCount = h('span', { class: 'm-count' });
  mission.append(h('span', { class: 'm-ic', text: '🎼' }),
    h('div', { style: { flex: '1', minWidth: '0' } }, h('div', { class: 'm-label', text: '이 멜로디를 찾아 주세요' }), mText), mCount);
  el.append(mission);

  const playBtn = h('button', { class: 'btn primary btn-sm', type: 'button', style: { marginTop: '12px' } }, icon('play'), '멜로디 듣기');
  el.append(playBtn);

  const options = h('div', { class: 'mr-options' });
  el.append(options);
  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  function renderRound() {
    const r = rounds[ri];
    mText.innerHTML = '';
    mText.append(h('b', { text: `${ri + 1}번째 멜로디` }));
    mCount.textContent = `${ri + 1} / ${rounds.length}`;
    options.innerHTML = '';
    lines = [];
    wrongThis = 0;
    r.options.forEach((opt, oi) => {
      const staff = createStaff({ notes: opt, labels: false, interactive: false, compact: true, maxNotes: opt.length, ariaLabel: `멜로디 ${oi === 0 ? 'A' : 'B'} 악보` });
      const card = h('button', { class: 'mr-opt', type: 'button' },
        h('span', { class: 'rr-label', text: oi === 0 ? 'A' : 'B' }), staff.el);
      card.addEventListener('click', () => choose(oi, card));
      options.append(card);
      lines.push({ staff, notes: opt, card });
    });
    hint.innerHTML = '';
    hint.append(h('span', { text: '먼저 멜로디를 듣고, 음표가 올라가는 모양을 보고 골라 보세요.' }));
  }

  function playRound() {
    const r = rounds[ri];
    if (playing) { audio.stopAll(); playing = false; return; }
    audio.stopAll();
    playing = true;
    audio.playRhythm({
      events: r.answer.map((m, i) => ({ at: i, beats: 1, midi: m, valueId: 'quarter' })),
      measures: 1, beatsPerMeasure: 4, bpm: 78, countIn: 4,
      onBeat: (b, inM, strong) => {
        if (b >= 0) lines.forEach((l) => l.staff.el.classList.toggle('beat-on', strong && b % 4 === 0));
      },
      onEnd: () => { playing = false; lines.forEach((l) => l.staff.el.classList.remove('beat-on')); },
    });
    if (ctxProgress) ctxProgress();
  }

  function choose(oi, card) {
    const r = rounds[ri];
    if (card.classList.contains('right')) return;
    if (oi === r.answerIndex) {
      card.classList.add('right');
      hint.innerHTML = '';
      hint.append(h('div', { class: 'quiz-feedback' }, h('span', { class: 'qf-ic', text: '✓' }),
        h('span', { text: r.explain || '맞아요. 음표의 위치를 잘 읽었어요.' })));
      solved++;
      setTimeout(() => {
        if (ri < rounds.length - 1) { ri++; renderRound(); } else finish();
      }, 900);
      if (ctxProgress) ctxProgress();
    } else {
      wrongThis++;
      card.classList.add('wrong');
      setTimeout(() => card.classList.remove('wrong'), 700);
      hint.innerHTML = '';
      hint.append(h('span', { text: wrongThis >= 2
        ? '정답을 바로 알려 주지 않을게요. 같은 자리에 반복되는 음표와 위로 올라간 음표를 찾아보세요.'
        : '조금 달라요. 멜로디를 다시 듣고 음표의 높낮이를 비교해 보세요.' }));
      replay(r);
    }
  }

  function replay(r) {
    audio.playRhythm({
      events: r.answer.map((m, i) => ({ at: i, beats: 1, midi: m, valueId: 'quarter' })),
      measures: 1, beatsPerMeasure: 4, bpm: 70, countIn: 4,
    });
  }

  function finish() {
    options.innerHTML = '';
    options.append(h('div', { class: 'mission-ok' }, h('span', { html: ICON.check }),
      h('span', { text: '모든 멜로디를 악보에서 찾았어요!' })));
    hint.innerHTML = '<span>이제 악보를 보면 음이 어디로 움직이는지 알 수 있어요.</span>';
    confetti(el, 12);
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
   Day 21 — 첫 악보 미니 연주
   ============================================================ */
function staffPerformance(step, ctx) {
  const el = stepCard('staff-performance');
  const weekNo = (ctx.week && ctx.week.number) || 3;
  const song = step.song ? repertoireForWeek(step.song) : repertoireForWeek(weekNo);
  const events = songEvents(song);
  const measures = songMeasures(song);
  let playing = false;
  let playedOnce = false;
  let ctxProgress = () => {};
  let kb = null;

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  /* 이 단계는 '첫 4마디 미니 연주'입니다. 곡 전체(16마디)는 연습곡 화면에서 봐요. */
  const shownMeasures = measures.slice(0, 4);
  const staffGrid = h('div', { class: 'song-staff-grid' });
  const staffs = [];
  let offset = 0;
  shownMeasures.forEach((m, mi) => {
    const st = createStaff({ notes: m.map((x) => x.midi), labels: true, interactive: false, compact: true, maxNotes: m.length, ariaLabel: `${mi + 1}마디` });
    staffs.push({ st, offset });
    offset += m.length;
    staffGrid.append(h('div', { class: 'song-staff-cell' }, st.el));
  });
  el.append(staffGrid);

  const shownNotes = shownMeasures.flat();
  const info = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '10px' } },
    h('span', { class: 'pill gold', text: `첫 음 · ${noteLabel(shownNotes[0].midi)}` }),
    h('span', { class: 'pill sage', text: `곡의 마지막 음 · ${noteLabel(song.notes.filter((n) => n.hand !== 'l').pop().midi)}` }),
    h('span', { class: 'pill slate', text: `${song.title} 첫 4마디 · ${shownNotes.length}개 음` })
  );
  el.append(info);

  const beatLine = h('div', { class: 'song-beatline' }, h('span', { class: 'beat-pill', text: '준비' }));
  el.append(beatLine);

  const actions = h('div', { class: 'composer-foot' });
  const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '악보 따라 들어 보기');
  const m1 = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '1·2마디');
  const m2 = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '3·4마디');
  actions.append(playBtn, m1, m2);
  el.append(actions);

  el.append(h('div', { class: 'tip-inline' }, h('span', { class: 'ti', text: '🎹' }),
    h('span', { text: '악보의 음표를 눈으로 따라가며 진짜 피아노에서 한 마디씩 연주해 보세요. 곡 전체는 연습곡 화면에서 들을 수 있어요. 앱은 채점하지 않아요.' })));

  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);

  kb = createKeyboard({ noteStyle: noteStyle(ctx), onKey: (m) => audio.play(m, { dur: 0.9 }), ariaLabel: '연주곡 건반' });
  el.append(h('div', { class: 'keyboard-wrap' }, kb.el));

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  function stop() {
    audio.stopAll();
    playing = false;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.play }), h('span', { text: '악보 따라 들어 보기' }));
    staffs.forEach(({ st }) => st.render());
    beatLine.innerHTML = '';
    beatLine.append(h('span', { class: 'beat-pill', text: '준비' }));
  }

  function play(range) {
    if (playing) { stop(); return; }
    audio.stopAll();
    playing = true;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.stop }), h('span', { text: '멈춤' }));
    const from = range ? range[0] * 4 : 0;
    const to = range ? range[1] * 4 : shownMeasures.length * 4;
    const evs = events.filter((e) => e.at >= from && e.at < to).map((e) => ({ ...e, at: e.at - from }));
    audio.playRhythm({
      events: evs, measures: range ? (range[1] - range[0]) : shownMeasures.length, beatsPerMeasure: 4, bpm: step.bpm || 76, countIn: 4,
      onBeat: (b, inM) => {
        beatLine.innerHTML = '';
        beatLine.append(h('span', { class: 'beat-pill', text: b < 0 ? '하나 둘 셋 넷' : `${Math.floor((b + from) / 4) + 1}마디 ${inM + 1}박` }));
      },
      onEvent: (ev, i) => {
        const abs = ev.at + from;
        const mi = Math.floor(abs / 4);
        const st = staffs[mi];
        if (st) st.st.flash(abs - st.offset, 340);
        if (kb) kb.light(ev.midi, 340);
      },
      onEnd: () => {
        stop();
        playedOnce = true;
        hint.innerHTML = '';
        hint.append(h('span', { text: '끝까지 따라가 봤어요. 이제 진짜 피아노에서 천천히 연주해 보세요.' }));
        if (ctxProgress) ctxProgress();
      },
    });
    if (ctxProgress) ctxProgress();
  }

  playBtn.addEventListener('click', () => play(null));
  m1.addEventListener('click', () => play([0, 2]));
  m2.addEventListener('click', () => play([2, 4]));

  return {
    el,
    isReady: () => playedOnce,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { stop(); kb.destroy(); },
  };
}

/* ============================================================
   Day 22 — 박은 음악의 발걸음
   ============================================================ */
function pulseLab(step, ctx) {
  const create = step.mode === 'create';
  const el = stepCard('pulse-lab');
  let ctxProgress = () => {};
  let bpm = 66;
  let metronome = null;
  let playingSteady = false;
  let beatCount = 0;
  let tapCount = 0;
  let heard = new Set();

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  if (create) {
    const seg = h('div', { class: 'seg' });
    [{ v: 56, label: '아주 느리게' }, { v: 66, label: '느리게' }, { v: 76, label: '조금 빠르게' }].forEach((o) => {
      const b = h('button', { type: 'button', class: o.v === bpm ? 'on' : '', text: o.label });
      b.addEventListener('click', () => {
        bpm = o.v;
        Array.from(seg.children).forEach((c) => c.classList.toggle('on', c === b));
      });
      seg.append(b);
    });
    el.append(h('div', { class: 'row wrap', style: { gap: '9px', marginTop: '10px', alignItems: 'center' } },
      h('span', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)' }, text: '내 박 빠르기' }), seg));

    const cards = h('div', { class: 'pulse-cards' });
    const beats = [false, false, false, false];
    el.append(cards);
    const hint = h('div', { class: 'feedback-line' });
    el.append(hint);
    const actions = h('div', { class: 'composer-foot' });
    const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '내 박 들려주기');
    actions.append(playBtn);
    el.append(actions);

    function render() {
      cards.innerHTML = '';
      beats.forEach((on, i) => {
        const b = h('button', { class: 'pulse-card' + (on ? ' on' : ''), type: 'button' },
          h('span', { class: 'pc-num', text: String(i + 1) }), h('b', { text: on ? '톡' : '쉿' }));
        b.addEventListener('click', () => { beats[i] = !beats[i]; render(); });
        cards.append(b);
      });
      hint.innerHTML = '';
      hint.append(h('span', { text: '톡을 놓은 박에서는 손뼉을 쳐요. 쉿은 조용히 박만 세요.' }));
      if (ctxProgress) ctxProgress();
    }
    render();

    playBtn.addEventListener('click', () => {
      audio.stopAll();
      audio.playRhythm({
        events: beats.map((on, i) => ({ at: i, beats: 1, midi: on ? 60 : null, rest: !on, valueId: 'quarter' })),
        measures: 1, beatsPerMeasure: 4, bpm, countIn: 4, clapOn: true,
        onBeat: (b, inM, strong) => {
          Array.from(cards.children).forEach((c, i) => c.classList.toggle('now', b >= 0 && i === inM));
        },
        onEvent: (ev, i) => {
          const c = cards.children[ev.at];
          if (c && !ev.rest) { c.classList.add('hit'); setTimeout(() => c.classList.remove('hit'), 160); }
        },
        onEnd: () => Array.from(cards.children).forEach((c) => c.classList.remove('now')),
      });
    });
    return { el, isReady: () => beats.some(Boolean), setProgress(fn) { ctxProgress = fn; }, destroy() { audio.stopAll(); } };
  }

  /* explore */
  const cards = h('div', { class: 'pulse-compare' });
  const steadyCard = h('button', { class: 'pulse-compare-card', type: 'button' },
    h('b', { text: '일정한 박' }), h('span', { text: '같은 간격으로 계속 걸어요' }),
    h('span', { class: 'pc-dots' }, [0, 1, 2, 3, 4, 5, 6, 7].map(() => h('i')))
  );
  const irregularCard = h('button', { class: 'pulse-compare-card', type: 'button' },
    h('b', { text: '불규칙한 소리' }), h('span', { text: '간격이 들쭉날쭉해요' }),
    h('span', { class: 'pc-dots uneven' }, [0, 1, 2, 3].map(() => h('i')))
  );
  cards.append(steadyCard, irregularCard);
  el.append(cards);

  const panel = h('div', { class: 'rf-panel' });
  const beatNum = h('div', { class: 'beat-number idle', text: '1' });
  const dots = h('div', { class: 'beat-dots' });
  for (let i = 0; i < 4; i++) dots.append(h('i'));
  panel.append(beatNum, dots);
  el.append(panel);

  const actions = h('div', { class: 'composer-foot' });
  const startBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '박자 시작');
  const tapBtn = h('button', { class: 'btn ghost', type: 'button' }, '박에 맞춰 톡');
  actions.append(startBtn, tapBtn);
  el.append(actions);
  el.append(h('div', { class: 'row wrap', style: { gap: '9px', marginTop: '8px', alignItems: 'center' } },
    h('span', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)' }, text: '빠르기' }),
    (() => {
      const seg = h('div', { class: 'seg' });
      [{ v: 60, label: '아주 느리게' }, { v: 66, label: '느리게' }, { v: 76, label: '조금 빠르게' }].forEach((o) => {
        const b = h('button', { type: 'button', class: o.v === bpm ? 'on' : '', text: o.label });
        b.addEventListener('click', () => {
          bpm = o.v;
          Array.from(seg.children).forEach((c) => c.classList.toggle('on', c === b));
          if (metronome) { stop(); start(); }
        });
        seg.append(b);
      });
      return seg;
    })()
  ));

  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  steadyCard.addEventListener('click', () => {
    audio.stopAll();
    heard.add('steady');
    steadyCard.classList.add('on');
    audio.playRhythm({
      events: [], measures: 2, beatsPerMeasure: 4, bpm: 72, countIn: 0,
      onBeat: (b, inM) => {
        Array.from(steadyCard.querySelectorAll('.pc-dots i')).forEach((d, i) => d.classList.toggle('on', i === b));
      },
      onEnd: () => Array.from(steadyCard.querySelectorAll('.pc-dots i')).forEach((d) => d.classList.remove('on')),
    });
    hint.textContent = '같은 간격으로 계속 걷는 소리예요. 발을 살짝 움직여 보세요.';
    if (ctxProgress) ctxProgress();
  });
  irregularCard.addEventListener('click', () => {
    audio.stopAll();
    heard.add('irregular');
    irregularCard.classList.add('on');
    audio.sequence([{ midi: 60, beats: 0.5 }, { midi: 60, beats: 1.5 }, { midi: 60, beats: 0.8 }, { midi: 60, beats: 2.0 }], { bpm: 72 });
    hint.textContent = '간격이 들쭉날쭉하면 박을 느끼기 어려워요. 이번엔 일정한 박을 들어 보세요.';
    if (ctxProgress) ctxProgress();
  });

  function start() {
    audio.stopAll();
    metronome = audio.startMetronome({
      bpm, beats: 4,
      onBeat: (i, strong) => {
        beatNum.classList.remove('idle');
        beatNum.textContent = String(i + 1);
        Array.from(dots.children).forEach((d, k) => d.classList.toggle('on', k === i));
        if (strong) { beatNum.style.transform = 'scale(1.12)'; setTimeout(() => { beatNum.style.transform = ''; }, 120); }
      },
    });
    startBtn.innerHTML = '';
    startBtn.append(h('span', { html: ICON.stop }), h('span', { text: '멈춤' }));
    if (!heard.has('steady')) heard.add('steady');
    if (ctxProgress) ctxProgress();
  }
  function stop() {
    if (metronome) metronome();
    metronome = null;
    startBtn.innerHTML = '';
    startBtn.append(h('span', { html: ICON.play }), h('span', { text: '박자 시작' }));
    beatNum.classList.add('idle');
    Array.from(dots.children).forEach((d) => d.classList.remove('on'));
  }

  startBtn.addEventListener('click', () => { if (metronome) stop(); else start(); });
  tapBtn.addEventListener('click', () => {
    tapCount++;
    tapBtn.classList.add('hit');
    setTimeout(() => tapBtn.classList.remove('hit'), 140);
    audio.clap(undefined, 0.8);
    if (tapCount === 4) hint.textContent = '좋아요. 손뼉으로 일정하게 박을 세고 있어요.';
    if (ctxProgress) ctxProgress();
  });

  return {
    el,
    isReady: () => heard.size >= 2 && (tapCount >= 4 || metronome),
    setProgress(fn) { ctxProgress = fn; },
    destroy() { stop(); audio.stopAll(); },
  };
}

export const EXTRA_ACTIVITIES = {
  octaveLab,
  clefLab,
  melodyRead,
  staffPerformance,
  pulseLab,
};
