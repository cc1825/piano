/* ============================================================
   activities-late.js — 5~14주차 활동
   낮은음자리표 읽기 · 양손 · 반음/온음 · 음계 · 화음 ·
   왼손 반주 · 표현 · 곡 구조 · 창작 · 연주회
   ============================================================ */

import { audio, noteLabel, fullNoteName, isBlackKey } from './audio.js';
import { createKeyboard, rangeForNotes, preferredOctaves } from './keyboard.js';
import { createStaff, midiToStep } from './staff.js';
import { h, guardianBlock, icon, ICON, confetti } from './ui.js';

const pc = (m) => ((m % 12) + 12) % 12;
const WHITE = [0, 2, 4, 5, 7, 9, 11];

function stepCard(extra = '') {
  return h('div', { class: 'step-card' + (extra ? ' ' + extra : '') });
}
function noteStyle(ctx) {
  return (ctx.settings && ctx.settings.noteStyle) || 'ko';
}
function rangeFor(seq) {
  const midis = seq.flatMap((x) => x.midis || [x.midi]).filter((m) => m != null);
  const lo = Math.min(...midis);
  const hi = Math.max(...midis);
  // 폰처럼 좁은 화면에서 한 옥타브 안에 들어오면 1옥타브만 크게 보여 줍니다.
  const fit = rangeForNotes(lo, hi);
  if (fit.octaves === 1) return fit;
  if (preferredOctaves() === 1) {
    const start = Math.max(36, Math.min(84, 12 * Math.floor(lo / 12)));
    return { startMidi: start, octaves: 1, octaveShift: true };
  }
  // 기본은 모든 화면과 같은 2옥타브 C3~C5. 정말 높은 음이 필요할 때만 3옥타브.
  if (lo >= 48 && hi <= 72) return { startMidi: 48, octaves: 2 };
  const start = lo < 48 ? 36 : 48;
  const octaves = hi <= start + 24 ? 2 : 3;
  return { startMidi: start, octaves };
}
function successLine(el, text) {
  const ok = h('div', { class: 'mission-ok', style: { marginTop: '10px' } },
    h('span', { html: ICON.check }), h('span', { text }));
  el.append(ok);
  confetti(el, 16);
}

/* ============================================================
   1. 따라 치기 (낮은음자리표·양손·음계·큰보표)
   step.sequence: [{ midi, hand:'l'|'r', at?, beats?, label? }]
   ============================================================ */
function tapAlong(step, ctx) {
  const el = stepCard('tap-along');
  const seq = (step.sequence || []).slice();
  const staffClef = step.clef || (step.grand ? 'treble' : 'treble');
  const hasLow = seq.some((x) => x.hand === 'l' || x.hand === 'both' || x.midis);
  const hasHigh = seq.some((x) => x.hand === 'r' || x.hand === 'both' || x.midis);
  const useGrand = !!step.grand || (hasLow && hasHigh);
  let pos = 0;
  let played = false;
  let done = false;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const staffBox = h('div', { class: 'late-staff' });
  const flatNotes = [];
  seq.forEach((x) => {
    const list = x.midis || [x.midi];
    list.forEach((m) => flatNotes.push({ midi: m, hand: x.hand, at: x.at, beats: x.beats }));
  });
  const staff = createStaff({
    notes: flatNotes,
    grand: useGrand,
    clef: staffClef,
    labels: step.labels !== false,
    timed: seq.some((x) => x.at != null),
    beatsPerMeasure: step.beatsPerMeasure || 4,
    compact: false,
    maxNotes: Math.max(4, flatNotes.length),
    ariaLabel: step.staffLabel || '연주할 악보',
  });
  staffBox.append(staff.el);
  el.append(staffBox);

  const actions = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '10px' } });
  const listenBtn = h('button', { class: 'btn btn-sm', type: 'button' }, icon('play'), step.listenLabel || '먼저 들어 보기');
  const restart = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '처음부터');
  actions.append(listenBtn, restart);
  el.append(actions);

  const chips = h('div', { class: 'melody-chips', style: { display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '12px' } });
  el.append(chips);

  const status = h('div', { class: 'feedback-line' });
  el.append(status);

  const range = rangeFor(seq);
  const kb = createKeyboard({
    ...range, noteStyle: noteStyle(ctx), labels: true,
    ariaLabel: step.keyboardLabel || '따라 치는 건반',
    onKey: (midi) => {
      if (!kb || kb.pressedMidis().length <= 1) audio.stopAll();
      audio.play(midi, { dur: 1.0, vel: 0.86 });
      if (done) return;
      const target = seq[pos];
      const need = target.midis || [target.midi];
      const active = new Set(kb.pressedMidis());
      active.add(midi);
      const matches = need.every((m) => (step.exact ? active.has(m) : [...active].some((a) => pc(a) === pc(m))));
      if (matches) {
        pos++;
        if (pos >= seq.length) {
          done = true;
          status.innerHTML = '';
          status.append(h('span', { text: step.successText || '끝까지 이어서 연주했어요!' }));
          kb.clearHint();
          successLine(el, step.doneText || '모두 해냈어요. 이제 진짜 피아노에서도 해 보세요.');
          if (ctxProgress) ctxProgress();
        } else {
          status.innerHTML = '';
          const nx = seq[pos];
          const nxLabel = (nx.midis || [nx.midi]).map((m) => noteLabel(m, noteStyle(ctx))).join(' + ');
          status.append(h('span', { text: `좋아요. 다음은 ${nxLabel}${nx.hand === 'l' ? ' (왼손)' : nx.hand === 'r' ? ' (오른손)' : nx.hand === 'both' ? ' (양손)' : ''}.` }));
          kb.setHints(nx.midis || [nx.midi]);
        }
        renderChips();
      } else {
        status.innerHTML = '';
        const needLabel = (target.midis || [target.midi]).map((m) => fullNoteName(m, noteStyle(ctx))).join(' + ');
        status.append(h('span', { text: `지금은 ${needLabel}${target.hand === 'l' ? ' (왼손)' : target.hand === 'r' ? ' (오른손)' : target.hand === 'both' ? ' (양손 함께)' : ''} 차례예요.` }));
        kb.setHints(target.midis || [target.midi]);
      }
    },
  });
  el.append(h('div', { class: 'keyboard-wrap' }, kb.el));

  function renderChips() {
    chips.innerHTML = '';
    seq.forEach((x, i) => {
      const now = i === pos && !done;
      chips.append(h('span', {
        class: 'melody-chip' + (i < pos || done ? ' is-done' : ''),
        style: {
          padding: '6px 9px', borderRadius: '10px', fontWeight: '800', fontSize: '13px',
          background: i < pos || done ? '#EDF3EA' : now ? 'var(--accent-soft)' : 'var(--cream)',
          border: now ? '1.5px solid var(--wood)' : '1px solid var(--line)',
          color: now ? 'var(--wood-dark)' : 'var(--slate)',
        },
        text: `${(x.midis || [x.midi]).map((m) => noteLabel(m, noteStyle(ctx))).join('+')}${x.hand === 'l' ? '·왼' : x.hand === 'r' ? '·오' : x.hand === 'both' ? '·양' : ''}`,
      }));
    });
    if (!done && seq[pos]) kb.setHints(seq[pos].midis || [seq[pos].midi]);
  }

  listenBtn.addEventListener('click', () => {
    audio.stopAll();
    audio.sequence(seq.map((x) => ({ midis: x.midis, midi: x.midi, beats: x.beats || 1 })), {
      bpm: step.bpm || 78,
      onStep: (i) => { (seq[i].midis || [seq[i].midi]).forEach((m) => kb.light(m, 320)); },
    });
    if (!played) { played = true; if (ctxProgress) ctxProgress(); }
  });
  restart.addEventListener('click', () => { pos = 0; done = false; status.textContent = ''; renderChips(); });
  renderChips();

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => done || (played && step.optionalPlay),
    setProgress(fn) { ctxProgress = fn; },
    destroy() { kb.destroy(); audio.stopAll(); },
  };
}

/* ============================================================
   2. 자리표 고르기 (높은음자리표 / 낮은음자리표)
   step.rounds: [{ prompt, staff:{notes,clef}, options:[], answer }]
   ============================================================ */
function clefPick(step, ctx) {
  const el = stepCard('clef-pick');
  const rounds = step.rounds || [];
  let ri = 0;
  let ctxProgress = () => {};
  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const qBox = h('div', { class: 'mission' });
  const qText = h('div', { class: 'm-text' });
  const qCount = h('span', { class: 'm-count' });
  qBox.append(h('span', { class: 'm-ic', text: '🎼' }),
    h('div', { style: { flex: '1', minWidth: '0' } }, h('div', { class: 'm-label', text: '살펴보세요' }), qText), qCount);
  el.append(qBox);

  const staffBox = h('div', { class: 'late-staff' });
  const opts = h('div', { class: 'quiz-options', style: { marginTop: '12px' } });
  const fb = h('div', { class: 'feedback-line' });
  el.append(staffBox, opts, fb);

  function makeStaff(r) {
    return createStaff({
      notes: r.staff.notes, clef: r.staff.clef || 'treble', grand: !!r.staff.grand,
      labels: r.staff.labels !== false, compact: false, maxNotes: 6,
      timed: !!r.staff.timed, beatsPerMeasure: 4, ariaLabel: '자리표가 있는 오선',
    });
  }

  function render() {
    const r = rounds[ri];
    if (!r) { finish(); return; }
    staffBox.innerHTML = '';
    staffBox.append(makeStaff(r).el);
    qText.innerHTML = '';
    qText.append(h('b', { text: r.prompt }));
    qCount.textContent = `${ri + 1} / ${rounds.length}`;
    fb.textContent = '';
    opts.innerHTML = '';
    (r.options || []).forEach((label, i) => {
      const b = h('button', { class: 'opt', type: 'button' },
        h('span', { class: 'opt-key', text: 'ABC'[i] }), h('span', { text: label }));
      b.addEventListener('click', () => {
        if (i === r.answer) {
          b.classList.add('is-right');
          fb.innerHTML = '';
          fb.append(h('span', { html: ICON.check }), h('span', { text: r.explain || '맞아요.' }));
          ri++;
          if (ctxProgress) ctxProgress();
          setTimeout(() => { if (ri < rounds.length) render(); else finish(); }, 900);
        } else {
          b.classList.add('is-wrong');
          setTimeout(() => b.classList.remove('is-wrong'), 800);
          fb.textContent = '조금 달라요. 기호의 모양과 두 점의 자리를 다시 살펴보세요.';
        }
      });
      opts.append(b);
    });
  }

  function finish() {
    staffBox.innerHTML = '';
    opts.innerHTML = '';
    qText.innerHTML = '';
    qText.append(h('b', { text: '자리표를 모두 구분했어요' }));
    fb.innerHTML = '';
    successLine(el, '높은음자리표는 오른손, 낮은음자리표는 왼손의 낮은 음을 읽는 기준이에요.');
  }

  render();

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => ri >= rounds.length,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); },
  };
}

/* ============================================================
   3. 반음·온음 실험실
   step.rounds: [{ a, b, answer:'반음'|'온음'|'같은 음' }]
   ============================================================ */
function intervalLab(step, ctx) {
  const el = stepCard('interval-lab');
  const rounds = step.rounds || [];
  let ri = 0;
  let solved = 0;
  let last = null;
  let ctxProgress = () => {};

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const playRow = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '6px' } });
  const playBtn = h('button', { class: 'btn primary btn-sm', type: 'button' }, icon('play'), '두 소리 듣기');
  const hintBtn = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '건반에서 직접 찾기');
  playRow.append(playBtn, hintBtn);
  el.append(playRow);

  const staffBox = h('div', { class: 'late-staff', style: { marginTop: '10px' } });
  el.append(staffBox);

  const opts = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '12px' } });
  el.append(opts);
  const fb = h('div', { class: 'feedback-line' });
  el.append(fb);

  const kb = createKeyboard({
    noteStyle: noteStyle(ctx), labels: true,
    onKey: (midi) => {
      if (!kb || kb.pressedMidis().length <= 1) audio.stopAll();
      audio.play(midi, { dur: 1.0, vel: 0.85 });
      if (last != null && last !== midi) {
        const d = Math.abs(midi - last);
        fb.textContent = `${fullNoteName(last, noteStyle(ctx))} → ${fullNoteName(midi, noteStyle(ctx))} : ${d === 1 ? '반음 (바로 이웃한 건반)' : d === 2 ? '온음 (반음 두 개)' : `${d}반음`}`;
        kb.light(last, 500);
      }
      last = midi;
    },
  });
  el.append(h('div', { class: 'keyboard-wrap' }, kb.el));

  function renderRound() {
    const r = rounds[ri];
    if (!r) { finish(); return; }
    const staff = createStaff({ notes: [r.a, r.b], labels: true, compact: false, maxNotes: 3, ariaLabel: '두 음의 거리를 보는 오선' });
    staffBox.innerHTML = '';
    staffBox.append(staff.el);
    opts.innerHTML = '';
    ['반음', '온음', '같은 음'].forEach((lab, i) => {
      const b = h('button', { class: 'btn btn-sm', type: 'button', text: lab });
      b.addEventListener('click', () => choose(lab, b, r));
      opts.append(b);
    });
    fb.textContent = '두 소리를 듣고 거리를 골라 보세요.';
  }

  function playRound(r) {
    audio.stopAll();
    audio.sequence([{ midi: r.a, beats: 1 }, { midi: r.b, beats: 1.2 }], { bpm: 76 });
    kb.setHints([r.a, r.b]);
  }

  function choose(lab, btn, r) {
    if (lab === r.answer) {
      solved++;
      btn.classList.add('primary');
      fb.innerHTML = '';
      fb.append(h('span', { html: ICON.check }), h('span', { text: r.explain || '맞아요.' }));
      ri++;
      if (ctxProgress) ctxProgress();
      setTimeout(() => { if (ri < rounds.length) { renderRound(); playRound(rounds[ri]); } else finish(); }, 900);
    } else {
      btn.classList.add('is-wrong');
      setTimeout(() => btn.classList.remove('is-wrong'), 700);
      fb.textContent = '다시 들어 보세요. 바로 옆 건반이면 반음, 한 칸 건너뛰면 온음이에요.';
    }
  }

  function finish() {
    opts.innerHTML = '';
    fb.innerHTML = '';
    successLine(el, '반음과 온음의 거리를 소리와 건반으로 구분했어요.');
  }

  playBtn.addEventListener('click', () => { if (rounds[ri]) playRound(rounds[ri]); });
  hintBtn.addEventListener('click', () => {
    kb.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (rounds[ri]) kb.setHints([rounds[ri].a, rounds[ri].b]);
  });

  renderRound();

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => ri >= rounds.length,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { kb.destroy(); audio.stopAll(); },
  };
}

/* ============================================================
   4. 화음 실험실
   mode: 'build' | 'types' | 'compare'
   ============================================================ */
const CHORDS = {
  C: { name: 'C장조 화음', midis: [48, 52, 55], root: 48, label: '도·미·솔' },
  F: { name: 'F장조 화음', midis: [53, 57, 60], root: 53, label: '파·라·도' },
  G: { name: 'G장조 화음', midis: [55, 59, 62], root: 55, label: '솔·시·레' },
};

function chordLab(step, ctx) {
  const el = stepCard('chord-lab');
  const mode = step.mode || 'build';
  let ctxProgress = () => {};
  let done = false;

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  if (mode === 'build') {
    const base = CHORDS[step.chord || 'C'];
    const target = { ...base, midis: step.buildMidis || [60, 64, 67] };
    const picked = new Set();
    const slots = h('div', { class: 'row', style: { gap: '8px', marginTop: '10px' } });
    ['도', '미', '솔', '레', '파', '라', '시'].forEach((lab, i) => {
      const midi = [60, 64, 67, 62, 65, 69, 71][i];
      const b = h('button', { class: 'note-chip', type: 'button', text: lab });
      b.addEventListener('click', () => {
        audio.play(midi, { dur: 1.1, vel: 0.85 });
        if (target.midis.includes(midi)) {
          picked.add(midi);
          b.classList.add('on');
          slots.append(h('span', { class: 'pill sage', text: fullNoteName(midi, noteStyle(ctx)) }));
          fb.textContent = `${lab} — 화음의 재료예요. ${picked.size} / 3`;
          if (picked.size === 3) {
            fb.textContent = '세 음을 모두 모았어요. 함께 울려 볼까요?';
            audio.stopAll();
            target.midis.forEach((m, k) => audio.play(m, { at: audio.ctx.currentTime + k * 0.9, dur: 1.3 }));
            setTimeout(() => audio.chord(target.midis, { dur: 2.2, vel: 0.8 }), 2900);
            successLine(el, `${target.label} — ${target.name}을 만들었어요.`);
            done = true;
            if (ctxProgress) ctxProgress();
          }
        } else {
          fb.textContent = `${lab}은(는) 이 화음의 재료가 아니에요. 도·미·솔을 찾아보세요.`;
        }
      });
      slots.append(b);
    });
    el.append(slots);
    const fb = h('div', { class: 'feedback-line' });
    el.append(fb);
    const playArp = h('button', { class: 'btn btn-sm', type: 'button' }, icon('play'), '하나씩 펼쳐 듣기');
    playArp.addEventListener('click', () => {
      audio.stopAll();
      audio.sequence(target.midis.map((m, i) => ({ midi: m, beats: i === 2 ? 1.6 : 0.8 })), { bpm: 84 });
    });
    el.append(h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '10px' } }, playArp));
    return {
      el, isReady: () => done, setProgress(fn) { ctxProgress = fn; }, destroy() { audio.stopAll(); },
    };
  }

  if (mode === 'types') {
    let heard = new Set();
    let solved = 0;
    const cards = h('div', { class: 'chord-cards', style: { display: 'grid', gap: '8px', marginTop: '10px' } });
    Object.entries(CHORDS).forEach(([k, c]) => {
      const b = h('button', { class: 'card-lite', type: 'button', style: { display: 'flex', gap: '10px', alignItems: 'center', textAlign: 'left' } },
        h('b', { text: k }), h('span', { text: `${c.label} · 근음 ${noteLabel(c.root, noteStyle(ctx))}` }));
      b.addEventListener('click', () => {
        audio.stopAll();
        c.midis.forEach((m) => audio.play(m, { dur: 1.8, vel: 0.8 }));
        heard.add(k);
        fb.textContent = `${c.name}이에요. 근음은 ${noteLabel(c.root, noteStyle(ctx))}.`;
        if (ctxProgress) ctxProgress();
      });
      cards.append(b);
    });
    el.append(cards);

    const qBox = h('div', { class: 'mission', style: { marginTop: '12px' } });
    const qText = h('div', { class: 'm-text' });
    qBox.append(h('span', { class: 'm-ic', text: '🎧' }), h('div', {}, h('div', { class: 'm-label', text: '이 화음의 근음을 찾아보세요' }), qText));
    el.append(qBox);
    const opts = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '8px' } });
    el.append(opts);
    const fb = h('div', { class: 'feedback-line' });
    el.append(fb);
    let targetKey = 'C';
    let round = 0;

    function newRound() {
      const keys = ['C', 'F', 'G'];
      targetKey = keys[Math.floor(Math.random() * 3)];
      qText.textContent = `${round + 1}번째 화음`;
      opts.innerHTML = '';
      keys.forEach((k) => {
        const b = h('button', { class: 'btn btn-sm', type: 'button', text: `근음 ${noteLabel(CHORDS[k].root, noteStyle(ctx))}` });
        b.addEventListener('click', () => {
          if (k === targetKey) {
            solved++;
            audio.stopAll();
            audio.play(CHORDS[k].root, { dur: 1.4, vel: 0.9 });
            fb.innerHTML = '';
            fb.append(h('span', { html: ICON.check }), h('span', { text: `맞아요. ${CHORDS[k].name}의 근음은 ${noteLabel(CHORDS[k].root, noteStyle(ctx))}예요.` }));
            round++;
            if (round >= 3) {
              successLine(el, '세 가지 화음의 근음을 구분했어요.');
              done = true;
              if (ctxProgress) ctxProgress();
            } else setTimeout(newRound, 900);
          } else {
            b.classList.add('is-wrong');
            setTimeout(() => b.classList.remove('is-wrong'), 700);
            fb.textContent = '다시 들어 보세요. 화음의 가장 낮은(시작) 음을 찾아보세요.';
          }
        });
        opts.append(b);
      });
      audio.stopAll();
      CHORDS[targetKey].midis.forEach((m) => audio.play(m, { dur: 1.8, vel: 0.8 }));
      heard.add(targetKey);
      if (ctxProgress) ctxProgress();
    }
    const start = h('button', { class: 'btn primary btn-sm', type: 'button', style: { marginTop: '10px' } }, '화음 듣고 근음 맞히기');
    start.addEventListener('click', () => { start.remove(); round = 0; newRound(); });
    el.append(start);
    return {
      el, isReady: () => done, setProgress(fn) { ctxProgress = fn; }, destroy() { audio.stopAll(); },
    };
  }

  // compare: 단음 vs 화음
  let answer = null;
  let solved = false;
  const row = h('div', { class: 'sound-grid', style: { marginTop: '10px' } });
  [{ id: 'single', label: '소리 A', midis: null }, { id: 'chord', label: '소리 B', midis: CHORDS.C.midis }].forEach((it) => {
    const b = h('button', { class: 'sound-card', type: 'button', dataset: { tone: it.id === 'chord' ? 'high' : 'mid' } },
      h('div', { class: 'sc-top' }, h('span', { class: 'sc-icon', html: ICON.play }), h('span', { class: 'sc-label', text: it.label })),
      h('div', { class: 'sc-desc', text: it.id === 'chord' ? '여러 음이 함께' : '한 음만' }));
    b.addEventListener('click', () => {
      audio.stopAll();
      if (it.midis) it.midis.forEach((m) => audio.play(m, { dur: 2.0, vel: 0.82 }));
      else audio.play(64, { dur: 2.0, vel: 0.82 });
    });
    row.append(b);
  });
  el.append(row);
  const ask = h('p', { class: 'step-q', style: { marginTop: '14px', fontWeight: '800' }, text: '여러 음이 함께 울리는 “화음”은 어느 쪽인가요?' });
  el.append(ask);
  const opts = h('div', { class: 'row wrap', style: { gap: '8px' } });
  ['소리 A', '소리 B'].forEach((lab, i) => {
    const b = h('button', { class: 'btn btn-sm', type: 'button', text: lab });
    b.addEventListener('click', () => {
      if (i === 1) {
        solved = true;
        b.classList.add('primary');
        successLine(el, '맞아요. 소리 B는 세 음이 함께 울리는 화음이에요.');
        if (ctxProgress) ctxProgress();
      } else {
        b.classList.add('is-wrong');
        setTimeout(() => b.classList.remove('is-wrong'), 700);
        audio.stopAll();
        audio.play(64, { dur: 1.4, vel: 0.85 });
      }
    });
    opts.append(b);
  });
  el.append(opts);
  const fb = h('div', { class: 'feedback-line' });
  el.append(fb);

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el, isReady: () => solved, setProgress(fn) { ctxProgress = fn; }, destroy() { audio.stopAll(); },
  };
}

/* ============================================================
   5. 왼손 반주 실험실
   step.measures: [{ label, root, options, melody:[midi...] }]
   ============================================================ */
function accompanyLab(step, ctx) {
  const el = stepCard('accompany-lab');
  const measures = step.measures || [];
  const chosen = new Array(measures.length).fill(null);
  let ctxProgress = () => {};
  let done = false;

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const board = h('div', { class: 'acc-board' });
  el.append(board);
  const fb = h('div', { class: 'feedback-line' });
  el.append(fb);

  function render() {
    board.innerHTML = '';
    measures.forEach((m, mi) => {
      const row = h('div', { class: 'acc-row' });
      row.append(h('div', { class: 'acc-label' }, h('b', { text: `${mi + 1}마디` }), h('span', { text: m.melody.map((x) => noteLabel(x, noteStyle(ctx))).join(' ') })));
      const btns = h('div', { class: 'row wrap', style: { gap: '6px' } });
      (m.options || [48, 53, 55]).forEach((root) => {
        const on = chosen[mi] === root;
        const b = h('button', { class: 'len-chip' + (on ? ' on' : ''), type: 'button', text: `근음 ${noteLabel(root, noteStyle(ctx))}` });
        b.addEventListener('click', () => {
          chosen[mi] = root;
          audio.stopAll();
          audio.play(root, { dur: 1.1, vel: 0.85 });
          fb.textContent = `${mi + 1}마디 왼손 근음은 ${noteLabel(root, noteStyle(ctx))}.`;
          render();
          updateReady();
        });
        btns.append(b);
      });
      row.append(btns);
      board.append(row);
    });
  }

  function updateReady() {
    const all = chosen.every((x) => x != null);
    if (all && !done) {
      done = true;
      fb.textContent = '모든 마디의 근음을 골랐어요. 두 손으로 들어 볼까요?';
      successLine(el, '왼손 근음 반주를 만들었어요.');
      if (ctxProgress) ctxProgress();
    } else if (ctxProgress) ctxProgress();
  }

  const playBtn = h('button', { class: 'btn primary btn-sm', type: 'button', style: { marginTop: '12px' } }, icon('play'), '두 손으로 듣기');
  playBtn.addEventListener('click', () => {
    audio.stopAll();
    const steps = [];
    measures.forEach((m, mi) => {
      (m.melody || []).forEach((x, i) => steps.push({ midi: x, beats: 1, at: mi * 4 + i }));
    });
    const root = chosen.find((x) => x != null);
    measures.forEach((m, mi) => {
      const rootMidi = chosen[mi] != null ? chosen[mi] : (m.root || 48);
      audio.play(rootMidi, { at: audio.ctx.currentTime + 0.2 + mi * (4 * 60 / 80), dur: 2.4, vel: 0.7 });
    });
    audio.sequence(steps.map((s) => ({ midi: s.midi, beats: 1 })), { bpm: 80 });
  });
  el.append(playBtn);

  render();

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => done || chosen.every((x) => x != null),
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); },
  };
}

/* ============================================================
   6. 표현 실험실 (강약·빠르기·레가토·스타카토·프레이즈)
   step.rounds: [{ prompt, a:{label,notes,bpm,vel,gate}, b:{...}, question, options, answer }]
   ============================================================ */
function expressionLab(step, ctx) {
  const el = stepCard('expression-lab');
  const rounds = step.rounds || [];
  let ri = 0;
  let ctxProgress = () => {};
  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const q = h('p', { class: 'step-q', style: { fontWeight: '800', marginTop: '10px' } });
  el.append(q);
  const cards = h('div', { class: 'sound-grid', style: { marginTop: '10px' } });
  el.append(cards);
  const opts = h('div', { class: 'quiz-options' });
  el.append(opts);
  const fb = h('div', { class: 'feedback-line' });
  el.append(fb);

  function play(item) {
    audio.stopAll();
    const notes = item.notes.map((n) => {
      if (n.rest) return { rest: true, beats: n.beats || 1 };
      const ev = { beats: n.beats || 1, vel: n.vel != null ? n.vel : item.vel, gate: item.gate };
      if (n.midis) ev.midis = n.midis; else ev.midi = n.midi;
      return ev;
    });
    audio.sequence(notes, { bpm: item.bpm || 78 });
  }

  function render() {
    const r = rounds[ri];
    if (!r) { finish(); return; }
    q.textContent = r.question || '어떤 소리인지 골라 보세요.';
    cards.innerHTML = '';
    [r.a, r.b].forEach((item, i) => {
      const b = h('button', { class: 'sound-card', type: 'button', dataset: { tone: i === 0 ? 'mid' : 'high' } },
        h('div', { class: 'sc-top' }, h('span', { class: 'sc-icon', html: ICON.play }), h('span', { class: 'sc-label', text: item.label || (i === 0 ? '소리 A' : '소리 B') })),
        h('div', { class: 'sc-desc', text: item.desc || '' }));
      b.addEventListener('click', () => play(item));
      cards.append(b);
    });
    opts.innerHTML = '';
    (r.options || []).forEach((lab, i) => {
      const b = h('button', { class: 'opt', type: 'button' },
        h('span', { class: 'opt-key', text: 'AB'[i] }), h('span', { text: lab }));
      b.addEventListener('click', () => {
        if (i === r.answer) {
          b.classList.add('is-right');
          fb.innerHTML = '';
          fb.append(h('span', { html: ICON.check }), h('span', { text: r.explain || '맞아요.' }));
          ri++;
          if (ctxProgress) ctxProgress();
          setTimeout(() => { if (ri < rounds.length) render(); else finish(); }, 900);
        } else {
          b.classList.add('is-wrong');
          setTimeout(() => b.classList.remove('is-wrong'), 700);
          fb.textContent = '두 소리를 다시 들어 보세요.';
        }
      });
      opts.append(b);
    });
    fb.textContent = '카드를 눌러 두 소리를 들어 보세요.';
  }

  function finish() {
    cards.innerHTML = '';
    opts.innerHTML = '';
    q.textContent = '';
    fb.innerHTML = '';
    successLine(el, step.doneText || '표현의 차이를 소리로 구분했어요.');
  }

  render();

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => ri >= rounds.length,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); },
  };
}

/* ============================================================
   7. 연습 순서 짜기
   step.sections: [{ id, label, notes }]
   ============================================================ */
function practicePlan(step, ctx) {
  const el = stepCard('practice-plan');
  const sections = step.sections || [];
  const order = [];
  const hard = new Set();
  let ctxProgress = () => {};
  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const board = h('div', { class: 'plan-board' });
  el.append(board);
  const fb = h('div', { class: 'feedback-line' });
  el.append(fb);

  function render() {
    board.innerHTML = '';
    sections.forEach((s) => {
      const picked = order.indexOf(s.id);
      const row = h('div', { class: 'plan-row' + (picked >= 0 ? ' is-picked' : '') });
      const num = h('span', { class: 'plan-num', text: picked >= 0 ? String(picked + 1) : '·' });
      const b = h('button', { class: 'plan-pick', type: 'button' },
        h('b', { text: s.label }), h('span', { text: s.desc || '' }));
      b.addEventListener('click', () => {
        if (order.includes(s.id)) return;
        order.push(s.id);
        audio.stopAll();
        audio.sequence((s.notes || [60]).map((m) => ({ midi: m, beats: 0.8 })), { bpm: 76 });
        fb.textContent = `${order.length}번째로 ${s.label}을(를) 골랐어요.`;
        render();
        if (order.length === sections.length) {
          successLine(el, '나만의 연습 순서를 정했어요. 어려운 곳을 먼저, 짧게 나누어 연습해요.');
          if (ctxProgress) ctxProgress();
        }
      });
      const hardBtn = h('button', { class: 'plan-hard' + (hard.has(s.id) ? ' on' : ''), type: 'button', text: hard.has(s.id) ? '어려움 ✓' : '어려움' });
      hardBtn.addEventListener('click', () => {
        if (hard.has(s.id)) hard.delete(s.id); else hard.add(s.id);
        render();
      });
      row.append(num, b, hardBtn);
      board.append(row);
    });
    if (ctxProgress) ctxProgress();
  }
  render();

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => order.length === sections.length,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); },
  };
}

/* ============================================================
   8. 창작 스튜디오 (4마디 멜로디 + 왼손 근음)
   ============================================================ */
function composeStudio(step, ctx) {
  const el = stepCard('compose-studio');
  const palette = (step.palette || [60, 62, 64, 65, 67, 69, 71, 72]);
  const MAX_BEATS = 16;
  let notes = [];
  let len = 1;
  let savedId = null;
  let ctxProgress = () => {};
  const roots = new Array(4).fill(null);

  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const noteRow = h('div', { class: 'chip-row', style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } });
  palette.forEach((m) => {
    const b = h('button', { class: 'note-chip', type: 'button' }, noteLabel(m, noteStyle(ctx)));
    b.addEventListener('click', () => {
      const used = notes.reduce((s, n) => s + n.beats, 0);
      if (used + len > MAX_BEATS) { hint.textContent = '네 마디를 가득 채웠어요. 지우고 다시 넣어 보세요.'; return; }
      notes.push({ midi: m, beats: len });
      audio.play(m, { dur: len * 0.55, vel: 0.85 });
      render();
      saveBtn.disabled = notes.length < 3;
    });
    noteRow.append(b);
  });
  el.append(h('div', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)', marginTop: '12px' }, text: '① 음을 눌러 넣어요' }), noteRow);

  const lenRow = h('div', { class: 'len-row' });
  const lenBtns = [];
  [['반 박', 0.5], ['한 박', 1], ['두 박', 2]].forEach(([lab, v]) => {
    const b = h('button', { class: 'len-chip' + (v === len ? ' on' : ''), type: 'button', text: lab });
    b.addEventListener('click', () => { len = v; lenBtns.forEach((x) => x.classList.toggle('on', x === b)); });
    lenBtns.push(b); lenRow.append(b);
  });
  el.append(h('div', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)', marginTop: '10px' }, text: '② 길이를 골라요' }), lenRow);

  const rootRow = h('div', { class: 'row wrap', style: { gap: '6px', marginTop: '10px' } });
  el.append(h('div', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)' }, text: '③ 왼손 근음 (마디마다 하나, 선택)' }));
  for (let mi = 0; mi < 4; mi++) {
    const cell = h('div', { class: 'acc-root-cell' }, h('span', { text: `${mi + 1}마디` }));
    [null, 48, 53, 55].forEach((r) => {
      const b = h('button', { class: 'len-chip' + (roots[mi] === r ? ' on' : ''), type: 'button', text: r == null ? '없음' : noteLabel(r, noteStyle(ctx)) });
      b.addEventListener('click', () => {
        roots[mi] = r;
        Array.from(cell.querySelectorAll('.len-chip')).forEach((x) => x.classList.toggle('on', x === b));
        if (r) { audio.stopAll(); audio.play(r, { dur: 1.1, vel: 0.8 }); }
      });
      cell.append(b);
    });
    rootRow.append(cell);
  }
  el.append(rootRow);

  const board = h('div', { class: 'studio-board', style: { marginTop: '12px' } });
  el.append(board);

  const actions = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '10px' } });
  const undo = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '한 칸 지우기');
  const clear = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '모두 지우기');
  actions.append(undo, clear);
  el.append(actions);

  const titleInput = h('input', { class: 'title-input', type: 'text', maxlength: '24', placeholder: '곡 제목 (예: 나의 봄날)', value: step.defaultTitle || '' });
  el.append(titleInput);
  const foot = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '10px' } });
  const playBtn = h('button', { class: 'btn primary btn-sm', type: 'button' }, icon('play'), '내 곡 듣기');
  const saveBtn = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '저장하기');
  saveBtn.disabled = true;
  foot.append(playBtn, saveBtn);
  el.append(foot);
  const hint = h('div', { class: 'feedback-line' });
  el.append(hint);

  function totalBeats() { return notes.reduce((s, n) => s + n.beats, 0); }

  function render() {
    board.innerHTML = '';
    const used = totalBeats();
    const bar = h('div', { class: 'studio-beats' });
    for (let i = 0; i < MAX_BEATS; i++) {
      bar.append(h('i', { class: i < Math.round(used) ? 'on' : '', style: i % 4 === 0 ? { marginLeft: i ? '6px' : '0' } : {} }));
    }
    board.append(bar);
    const grid = h('div', { class: 'seq-grid' });
    let beat = 0;
    notes.forEach((n, i) => {
      if (beat > 0 && beat % 4 === 0) grid.append(h('span', { class: 'studio-bar', text: `${Math.floor(beat / 4) + 1}|` }));
      const slot = h('div', { class: 'seq-slot ' + (n.beats >= 2 ? 'long' : n.beats >= 1 ? '' : 'short') },
        h('span', { class: 'sn', text: noteLabel(n.midi, noteStyle(ctx)) }),
        h('span', { class: 'sd', text: n.beats >= 2 ? '2박' : n.beats >= 1 ? '1박' : '반 박' }),
        h('button', { class: 'del', type: 'button', text: '×', onclick: () => { notes.splice(i, 1); savedId = null; render(); saveBtn.disabled = notes.length < 3; } }));
      beat += n.beats;
      grid.append(slot);
    });
    if (!notes.length) board.append(h('div', { class: 'seq-empty' }, '아직 비어 있어요. 위에서 음을 눌러 보세요.'));
    else board.append(grid);
    hint.textContent = `지금 ${used} / ${MAX_BEATS}박 · 음 ${notes.length}개`;
  }

  undo.addEventListener('click', () => { notes.pop(); savedId = null; render(); saveBtn.disabled = notes.length < 3; });
  clear.addEventListener('click', () => { notes = []; savedId = null; render(); saveBtn.disabled = true; });

  function play() {
    if (!notes.length) return;
    audio.stopAll();
    audio.sequence(notes.map((n) => ({ midi: n.midi, beats: n.beats })), { bpm: 84 });
    roots.forEach((r, mi) => {
      if (r) {
        const at = audio.ctx.currentTime + 0.14 + mi * (4 * 60 / 84);
        audio.play(r, { at, dur: 2.2, vel: 0.66 });
      }
    });
  }
  playBtn.addEventListener('click', play);

  function save() {
    if (notes.length < 3) return;
    const comp = ctx.store.upsertComposition({
      id: savedId, dayId: ctx.day.id, source: step.source || 'composer',
      title: (titleInput.value || '').trim() || step.defaultTitle || '나의 곡',
      notes: notes.slice(),
    });
    savedId = comp.id;
    saveBtn.textContent = '저장했어요 ✓';
    saveBtn.disabled = true;
    hint.textContent = `“${comp.title}” 저장했어요. 학습 기록에서 다시 들을 수 있어요.`;
  }
  saveBtn.addEventListener('click', save);

  render();

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => notes.length >= 3,
    setProgress(fn) { ctxProgress = fn; },
    beforeNext() { if (notes.length >= 3 && !savedId) save(); },
    destroy() { audio.stopAll(); },
  };
}

/* ============================================================
   9. 졸업 연주회 — 내 곡을 고르고 기록하기
   ============================================================ */
function recitalStage(step, ctx) {
  const el = stepCard('recital-stage');
  let ctxProgress = () => {};
  const list = (ctx.store.compositions || []).slice(0, 6);
  el.append(h('p', { class: 'step-p', text: step.prompt }));

  if (!list.length) {
    el.append(h('div', { class: 'empty-state' }, '아직 저장한 곡이 없어요. 오늘 수업에서 곡을 먼저 만들어 보세요.'));
  } else {
    const pickRow = h('div', { class: 'recital-list' });
    let picked = list[0];
    list.forEach((c) => {
      const b = h('button', { class: 'card-lite recital-pick', type: 'button' },
        h('b', { text: c.title }), h('span', { text: `${c.notes.length}개 음 · ${c.notes.reduce((s, n) => s + (n.beats || 1), 0)}박` }));
      b.addEventListener('click', () => {
        picked = c;
        Array.from(pickRow.children).forEach((x) => x.classList.toggle('on', x === b));
        title.textContent = c.title;
        audio.stopAll();
        audio.sequence(c.notes.map((n) => (n.rest ? { rest: true, beats: n.beats } : { midi: n.midi, beats: n.beats })), { bpm: c.bpm || 88 });
      });
      if (c === picked) b.classList.add('on');
      pickRow.append(b);
    });
    el.append(pickRow);
    const title = h('div', { class: 'mission', style: { marginTop: '10px' } },
      h('span', { class: 'm-ic', text: '🎤' }),
      h('div', {}, h('div', { class: 'm-label', text: '오늘 들려줄 곡' }), h('div', { class: 'm-text', text: picked.title })));
    el.append(title);
  }

  const q1 = h('p', { class: 'step-q', style: { fontWeight: '800', marginTop: '16px' }, text: '내 곡에서 가장 마음에 드는 부분은 어디인가요?' });
  const a1 = h('textarea', { class: 'reflect-input', rows: '2', placeholder: '예: 마지막 두 음이 반짝이는 것 같아요', style: {width:'100%',marginTop:'8px',padding:'12px 14px',borderRadius:'14px',border:'1.5px solid var(--line)',background:'var(--paper)',resize:'vertical',lineHeight:'1.6',fontSize:'14.5px',minHeight:'80px'} });
  const q2 = h('p', { class: 'step-q', style: { fontWeight: '800', marginTop: '12px' }, text: '14주 동안 새로 알게 된 것 하나와, 다음에 해 보고 싶은 것 하나를 적어 보세요.' });
  const a2 = h('textarea', { class: 'reflect-input', rows: '3', placeholder: '예: 왼손으로 반주하는 게 재미있었어요 / 다음엔 다른 조로 만들어 보고 싶어요', style: {width:'100%',marginTop:'8px',padding:'12px 14px',borderRadius:'14px',border:'1.5px solid var(--line)',background:'var(--paper)',resize:'vertical',lineHeight:'1.6',fontSize:'14.5px',minHeight:'80px'} });
  el.append(q1, a1, q2, a2);
  const saveBtn = h('button', { class: 'btn primary block', type: 'button', style: { marginTop: '14px', width: '100%' } }, '연주 기록 남기기');
  el.append(saveBtn);
  const saved = h('div');
  el.append(saved);

  saveBtn.addEventListener('click', () => {
    ctx.store.saveReflectionEntry(ctx.day.id, 'favorite', q1.textContent, a1.value);
    ctx.store.saveReflectionEntry(ctx.day.id, 'next', q2.textContent, a2.value);
    ctx.store.saveReflectionEntry(ctx.day.id, 'main', '나의 첫 번째 음악 기록', `${a1.value.trim()}\n${a2.value.trim()}`.trim());
    saveBtn.textContent = '기록했어요 ✓';
    saveBtn.disabled = true;
    saved.innerHTML = '';
    successLine(saved, '나의 연주와 생각을 학습 기록에 남겼어요.');
    if (ctxProgress) ctxProgress();
  });

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => saveBtn.disabled,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { audio.stopAll(); },
  };
}

/* ============================================================
   10. 두 손 역할 비교 (낮은 소리/높은 소리)
   ============================================================ */
function handRegions(step, ctx) {
  const el = stepCard('hand-regions');
  let ctxProgress = () => {};
  let lowHit = false;
  let highHit = false;
  el.append(h('p', { class: 'step-p', text: step.prompt }));

  const bar = h('div', { class: 'region-bar' },
    h('div', { class: 'region low' }, h('b', { text: '왼손 자리' }), h('span', { text: 'C3 · 낮고 둥근 소리' })),
    h('div', { class: 'region high' }, h('b', { text: '오른손 자리' }), h('span', { text: 'C4 · 밝은 소리' }))
  );
  el.append(bar);
  const fb = h('div', { class: 'feedback-line' });
  el.append(fb);

  const kb = createKeyboard({
    noteStyle: noteStyle(ctx), labels: true,
    onKey: (midi) => {
      audio.play(midi, { dur: 1.1, vel: 0.85 });
      if (midi < 60) {
        lowHit = true;
        fb.textContent = `${fullNoteName(midi, noteStyle(ctx))} — 왼손 쪽의 낮은 소리예요.`;
      } else {
        highHit = true;
        fb.textContent = `${fullNoteName(midi, noteStyle(ctx))} — 오른손 쪽의 높은 소리예요.`;
      }
      kb.setHand(midi, midi < 60 ? 'l' : 'r');
      if (lowHit && highHit) {
        successLine(el, '낮은 소리와 높은 소리를 양손으로 찾았어요.');
        if (ctxProgress) ctxProgress();
      }
    },
  });
  el.append(h('div', { class: 'keyboard-wrap' }, kb.el));

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => lowHit && highHit,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { kb.destroy(); audio.stopAll(); },
  };
}


/* ============================================================
   11. 오선에 음표 놓기 (낮은음자리표 포함)
   ============================================================ */
function staffPlace(step, ctx) {
  const el = stepCard('staff-place');
  const lo = step.lo != null ? step.lo : -2;
  const hi = step.hi != null ? step.hi : 10;
  const minTaps = step.minTaps || 2;
  let taps = 0;
  let ctxProgress = () => {};
  el.append(h('p', { class: 'step-p', text: step.prompt }));
  if (step.hint) el.append(h('div', { class: 'tip-inline' }, h('span', { class: 'ti', text: '👆' }), h('span', { text: step.hint })));

  const fb = h('div', { class: 'feedback-line' });
  const count = h('div', { class: 'tiny muted', text: `0 / ${minTaps}번 놓았어요` });
  const kb = createKeyboard({ noteStyle: noteStyle(ctx), labels: true, ariaLabel: '오선과 연결된 건반' });

  const staff = createStaff({
    notes: [], clef: step.clef || 'bass', interactive: true, compact: false,
    lo, hi, maxNotes: step.maxNotes || 8, labels: true,
    emptyText: step.emptyText || '선이나 칸을 눌러 음표를 놓아 보세요',
    ariaLabel: step.staffLabel || '음표를 놓는 오선',
    onNote: (midi) => {
      audio.stopAll();
      audio.play(midi, { dur: 1.1, vel: 0.85 });
      kb.light(midi, 420);
      taps++;
      fb.textContent = `${fullNoteName(midi, noteStyle(ctx))} 음표를 놓았어요.`;
      count.textContent = `${Math.min(taps, minTaps)} / ${minTaps}번 놓았어요`;
      if (ctxProgress) ctxProgress();
    },
  });
  el.append(h('div', { class: 'late-staff' }, staff.el));
  el.append(h('div', { class: 'keyboard-wrap' }, kb.el), fb, count);

  const g = guardianBlock(step.guardian);
  if (g) el.append(g);

  return {
    el,
    isReady: () => taps >= minTaps,
    setProgress(fn) { ctxProgress = fn; },
    destroy() { kb.destroy(); audio.stopAll(); },
  };
}

export const LATE_ACTIVITIES = {
  tapAlong, clefPick, intervalLab, chordLab, accompanyLab, expressionLab,
  practicePlan, composeStudio, recitalStage, handRegions, staffPlace,
};
