/* ============================================================
   screens/song.js — 이번 주 연습곡 (여러 날에 걸쳐 반복)
   Public Domain 곡을 듣고, 악보/건반을 보며 따라 연주해요.
   ============================================================ */

import { h, ICON, icon } from '../ui.js';
import { audio, noteLabel } from '../audio.js';
import { createKeyboard } from '../keyboard.js';
import { createStaff } from '../staff.js';
import { createRhythmLine } from '../rhythm.js';
import { repertoireForWeek, songEvents, songMeasures, songTotalBeats } from '../repertoire.js';

export function renderSong(root, ctx, weekNumber) {
  const song = repertoireForWeek(weekNumber);
  const events = songEvents(song);
  const measures = songMeasures(song);
  let bpm = song.tempo || 80;
  let playing = false;
  let current = null;
  let cleanupFns = [];

  root.innerHTML = '';

  const backTo = (typeof ctx.getSongReturn === 'function' ? ctx.getSongReturn() : null);
  const back = h('button', { class: 'btn ghost btn-sm', type: 'button' }, backTo ? '← 수업으로' : '← 홈으로');
  back.addEventListener('click', () => {
    if (backTo) ctx.openLesson(backTo.dayId, backTo.step);
    else ctx.go('home');
  });
  root.append(h('div', { class: 'song-top-row' }, back,
    h('span', { class: 'pill gold', text: `${song.week}주차 연습곡` })));

  root.append(h('div', { class: 'screen-head', style: { marginTop: '10px' } },
    h('div', { class: 'eyebrow', text: '여러 날에 걸쳐 천천히' }),
    h('h1', { class: 'screen-title', text: song.title }),
    h('p', { class: 'screen-sub', text: song.subtitle })
  ));

  const tipCard = h('div', { class: 'card song-tip-card' },
    h('p', { class: 'step-p', style: { marginTop: '0' }, text: song.tip }),
    h('div', { class: 'tip-inline', style: { marginTop: '10px' } },
      h('span', { class: 'ti', text: '🎹' }),
      h('span', { text: '앱은 소리를 듣고 채점하지 않아요. 옆의 진짜 피아노에서 직접 연주하며 천천히 따라가 보세요.' }))
  );
  root.append(tipCard);

  const controls = h('div', { class: 'card song-controls' });
  const playBtn = h('button', { class: 'btn primary', type: 'button' }, icon('play'), '처음부터 듣기');
  const tempoSeg = h('div', { class: 'seg' });
  [{ v: Math.max(52, (song.tempo || 80) - 20), label: '아주 느리게' }, { v: song.tempo || 80, label: '보통' }].forEach((o) => {
    const b = h('button', { type: 'button', class: o.v === bpm ? 'on' : '', text: o.label });
    b.addEventListener('click', () => {
      bpm = o.v;
      Array.from(tempoSeg.children).forEach((c) => c.classList.toggle('on', c === b));
      if (playing) { stop(); play(); }
    });
    tempoSeg.append(b);
  });
  const beatLine = h('span', { class: 'beat-pill', text: '준비' });
  controls.append(h('div', { class: 'row wrap', style: { gap: '10px' } }, playBtn,
    h('div', { class: 'row', style: { gap: '8px' } },
      h('span', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)' }, text: '빠르기' }), tempoSeg),
    h('div', { class: 'spacer' }), beatLine));
  root.append(controls);

  /* ---------- 악보/건반 ---------- */
  const display = h('div', { class: 'card song-display' });
  root.append(display);

  let kb = null;
  let staffs = [];
  let line = null;
  let beatNumEl = null;
  let dotsEl = null;
  const staffOffsets = [];
  let offset = 0;

  if (song.kind === 'rhythm') {
    display.append(h('div', { class: 'tiny', style: { fontWeight: '800', color: 'var(--ink-soft)' }, text: song.solfege }));
    line = createRhythmLine({
      events, measures: measures.length, beatsPerMeasure: 4,
      labels: true, showBeats: true, showMeter: '4/4',
    });
    display.append(h('div', { class: 'song-rhythm' }, line.el));
    const beatPanel = h('div', { class: 'rf-panel' });
    beatNumEl = h('div', { class: 'beat-number idle', text: '1' });
    dotsEl = h('div', { class: 'beat-dots' });
    for (let i = 0; i < 4; i++) dotsEl.append(h('i'));
    beatPanel.append(beatNumEl, dotsEl);
    display.append(beatPanel);
  } else {
    display.append(h('div', { class: 'song-solfege', text: song.solfege }));
    const phraseRow = h('div', { class: 'song-phrases' });
    measures.forEach((m, i) => {
      const b = h('button', { class: 'song-phrase', type: 'button' },
        h('span', { class: 'sp-num', text: `${i + 1}마디` }),
        h('span', { class: 'sp-notes', text: m.map((x) => noteLabel(x.midi)).join(' ') })
      );
      b.addEventListener('click', () => playRange(i));
      phraseRow.append(b);
    });
    display.append(phraseRow);

    if (song.kind === 'staff') {
      const staffGrid = h('div', { class: 'song-staff-grid' });
      measures.forEach((m, mi) => {
        const staff = createStaff({
          notes: m.map((x) => x.midi), labels: true, interactive: false, compact: true,
          maxNotes: m.length, ariaLabel: `${mi + 1}마디 오선 악보`,
        });
        staffs.push(staff);
        staffOffsets.push(offset);
        offset += m.length;
        staffGrid.append(h('div', { class: 'song-staff-cell' }, staff.el));
      });
      display.append(staffGrid);
    }

    kb = createKeyboard({
      octaves: 1, startMidi: 60, labels: true, ariaLabel: '연습곡 건반',
      onKey: (m) => audio.play(m, { dur: 1.0, vel: 0.85 }),
    });
    display.append(h('div', { class: 'song-kbd' }, kb.el));
    kb.setHints(Array.from(new Set(song.notes.map((x) => x.midi))));
  }

  /* ---------- 재생 ---------- */
  function stop() {
    audio.stopAll();
    playing = false;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.play }), h('span', { text: '처음부터 듣기' }));
    beatLine.textContent = '준비';
    if (line) line.clearOn();
    if (staffs.length) staffs.forEach((s) => s.render());
    if (song.kind === 'rhythm' && beatNumEl) {
      beatNumEl.classList.add('idle');
      beatNumEl.textContent = '1';
      Array.from(dotsEl.children).forEach((d) => d.classList.remove('on'));
    }
  }

  function play() {
    if (playing) { stop(); return; }
    audio.stopAll();
    playing = true;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.stop }), h('span', { text: '멈춤' }));
    current = audio.playRhythm({
      events, measures: measures.length, beatsPerMeasure: 4, bpm,
      countIn: 4, subdivision: song.kind === 'rhythm' ? 2 : 1,
      onBeat: (b, inM, strong) => {
        if (b < 0) { beatLine.textContent = '하나 둘 셋 넷'; return; }
        beatLine.textContent = `${Math.floor(b / 4) + 1}마디 ${inM + 1}박`;
        if (song.kind === 'rhythm' && beatNumEl) {
          beatNumEl.classList.remove('idle');
          beatNumEl.textContent = String(inM + 1);
          Array.from(dotsEl.children).forEach((d, i) => d.classList.toggle('on', i === inM));
          if (strong) { beatNumEl.style.transform = 'scale(1.12)'; setTimeout(() => { beatNumEl.style.transform = ''; }, 120); }
        }
      },
      onEvent: (ev, i) => {
        if (kb) kb.light(ev.midi, 320);
        if (line) line.setOn(i);
        if (staffs.length) {
          const mi = ev.measure;
          const st = staffs[mi];
          if (st) st.flash(i - staffOffsets[mi], 320);
        }
      },
      onEnd: () => stop(),
    });
  }

  function playRange(mi) {
    const start = mi * 4;
    const evs = events.filter((e) => e.at >= start && e.at < start + 4)
      .map((e) => ({ ...e, at: e.at - start }));
    audio.stopAll();
    playing = true;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.stop }), h('span', { text: '멈춤' }));
    audio.playRhythm({
      events: evs, measures: 1, beatsPerMeasure: 4, bpm,
      countIn: 4, subdivision: song.kind === 'rhythm' ? 2 : 1,
      onBeat: (b, inM) => { beatLine.textContent = b < 0 ? '하나 둘 셋 넷' : `${mi + 1}마디 ${inM + 1}박`; },
      onEvent: (ev, i) => {
        if (kb) kb.light(ev.midi, 320);
        if (line) line.setOn(events.findIndex((x) => x.at === ev.at + start));
        if (staffs[mi]) staffs[mi].flash(i, 320);
      },
      onEnd: () => stop(),
    });
  }

  playBtn.addEventListener('click', play);

  return () => {
    stop();
    if (kb) kb.destroy();
    cleanupFns.forEach((fn) => { try { fn(); } catch (e) {} });
  };
}
