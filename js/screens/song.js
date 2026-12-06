/* ============================================================
   screens/song.js — 이번 주 연습곡 (여러 날에 걸쳐 반복)
   Public Domain 곡을 듣고, 악보/건반을 보며 따라 연주해요.
   큰보표 곡은 오른손·왼손 두 단으로 보여 줍니다.
   ============================================================ */

import { h, ICON, icon } from '../ui.js';
import { audio, noteLabel } from '../audio.js';
import { createKeyboard, rangeForNotes, noteSpanOf } from '../keyboard.js';
import { createStaff } from '../staff.js';
import { createRhythmLine } from '../rhythm.js';
import { repertoireForWeek, songEvents, songMeasures, songTotalBeats } from '../repertoire.js';

export function renderSong(root, ctx, weekNumber) {
  const song = repertoireForWeek(weekNumber);
  const meter = song.meter || 4;
  const events = songEvents(song);
  const measures = songMeasures(song);
  let bpm = song.tempo || 80;
  let playing = false;
  let current = null;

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
  [{ v: Math.max(48, (song.tempo || 80) - 20), label: '아주 느리게' }, { v: song.tempo || 80, label: '보통' }].forEach((o) => {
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
  const isRhythm = song.kind === 'rhythm';
  const staffOffsets = [];
  let offset = 0;

  display.append(h('div', { class: 'song-solfege', text: song.solfege }));
  const phraseRow = h('div', { class: 'song-phrases' });
  measures.forEach((m, i) => {
    const b = h('button', { class: 'song-phrase', type: 'button' },
      h('span', { class: 'sp-num', text: `${i + 1}마디` }),
      h('span', { class: 'sp-notes', text: (m.some((x) => x.hand !== 'l') ? m.filter((x) => x.hand !== 'l') : m).map((x) => noteLabel(x.midi || (x.midis || [])[0])).join(' ') })
    );
    b.addEventListener('click', () => playRange(i));
    phraseRow.append(b);
  });
  display.append(phraseRow);

  if (isRhythm) {
    line = createRhythmLine({
      events, measures: measures.length, beatsPerMeasure: meter,
      labels: true, showBeats: true, showMeter: '4/4',
    });
    display.append(h('div', { class: 'song-rhythm' }, line.el));
    const beatPanel = h('div', { class: 'rf-panel' });
    beatNumEl = h('div', { class: 'beat-number idle', text: '1' });
    dotsEl = h('div', { class: 'beat-dots' });
    for (let i = 0; i < meter; i++) dotsEl.append(h('i'));
    beatPanel.append(beatNumEl, dotsEl);
    display.append(beatPanel);
  } else if (song.kind === 'grand') {
    /* 큰보표 곡은 한 개의 이어진 악보로 보여 줍니다. */
    const staff = createStaff({
      notes: song.notes.map((x) => ({ midi: x.midi, midis: x.midis, hand: x.hand, at: x.at || 0, beats: x.beats })),
      grand: true, labels: false, interactive: false, compact: false,
      timed: true, beatsPerMeasure: meter,
      maxNotes: Math.max(4, song.notes.length), ariaLabel: '큰보표 곡 악보',
    });
    staff.el.classList.add('song-grand-score');
    display.append(h('div', { class: 'song-grand-wrap' }, staff.el));
    measures.forEach(() => staffs.push(staff));
  } else {
    const staffGrid = h('div', { class: 'song-staff-grid' });
    measures.forEach((m, mi) => {
      const staff = createStaff({
        notes: m.map((x) => ({ midi: x.midi, midis: x.midis, hand: x.hand, at: (x.at || 0) - mi * meter, beats: x.beats })),
        clef: song.clef || 'treble',
        labels: true, interactive: false, compact: true,
        timed: true, beatsPerMeasure: meter,
        maxNotes: Math.max(3, m.length), ariaLabel: `${mi + 1}마디 오선 악보`,
      });
      staffs.push(staff);
      staffOffsets.push(offset);
      offset += m.length;
      staffGrid.append(h('div', { class: 'song-staff-cell' }, staff.el));
    });
    display.append(staffGrid);
  }

  /* 곡에 쓰인 음역을 보고 건반 범위를 정합니다.
     (폰처럼 좁은 화면에서는 한 옥타브 안에 들어오면 1옥타브만 크게) */
  const span = noteSpanOf(song.notes) || { lo: 60, hi: 72 };
  kb = createKeyboard({
    ...rangeForNotes(span.lo, span.hi),
    labels: true, ariaLabel: '연습곡 건반',
    onKey: (m) => audio.play(m, { dur: 1.0, vel: 0.85 }),
  });
  display.append(h('div', { class: 'song-kbd' }, kb.el));
  kb.setHints(Array.from(new Set((measures[0] || []).flatMap((x) => (x.midis || [x.midi])))));

  /* ---------- 재생 ---------- */
  function stop() {
    audio.stopAll();
    playing = false;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.play }), h('span', { text: '처음부터 듣기' }));
    beatLine.textContent = '준비';
    if (staffs.length) staffs.forEach((s) => s.render());
    if (line) line.clearOn();
    if (isRhythm && beatNumEl) {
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
    const total = Math.ceil(songTotalBeats(song) / meter);
    current = audio.playRhythm({
      events, measures: total, beatsPerMeasure: meter, bpm,
      countIn: meter, subdivision: isRhythm ? 2 : 1,
      onBeat: (b) => {
        if (b < 0) { beatLine.textContent = meter === 3 ? '하나 둘 셋' : '하나 둘 셋 넷'; return; }
        beatLine.textContent = `${Math.floor(b / meter) + 1}마디 ${b % meter + 1}박`;
        if (isRhythm && beatNumEl) {
          beatNumEl.classList.remove('idle');
          beatNumEl.textContent = String(b % meter + 1);
          Array.from(dotsEl.children).forEach((d, i) => d.classList.toggle('on', i === b % meter));
        }
      },
      onEvent: (ev) => {
        (ev.midis || [ev.midi]).forEach((m) => { if (kb) kb.light(m, 340); });
        if (line) line.setOn(events.indexOf(ev));
        const mi = Math.floor(ev.at / meter);
        if (staffs[mi]) staffs[mi].flashMidi(ev.midi || (ev.midis || [])[0], 360);
      },
      onEnd: () => stop(),
    });
  }

  function playRange(mi) {
    const start = mi * meter;
    const evs = events.filter((e) => e.at >= start && e.at < start + meter)
      .map((e) => ({ ...e, at: e.at - start }));
    audio.stopAll();
    playing = true;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.stop }), h('span', { text: '멈춤' }));
    audio.playRhythm({
      events: evs, measures: 1, beatsPerMeasure: meter, bpm,
      countIn: meter,
      onBeat: (b, inM) => { beatLine.textContent = b < 0 ? '하나 둘 셋' : `${mi + 1}마디 ${inM + 1}박`; },
      onEvent: (ev) => {
        (ev.midis || [ev.midi]).forEach((m) => { if (kb) kb.light(m, 340); });
        if (staffs[mi]) staffs[mi].flashMidi(ev.midi || (ev.midis || [])[0], 360);
      },
      onEnd: () => stop(),
    });
  }

  playBtn.addEventListener('click', play);

  return () => {
    stop();
    if (kb) kb.destroy();
  };
}
