/* ============================================================
   screens/song.js — 이번 주 연습곡 (여러 날에 걸쳐 반복)
   Public Domain 곡을 듣고, 한 줄 악보와 건반을 보며 따라 연주해요.

   화면 구성(위→아래): 곡 제목·듣기 → 한 줄 악보 → 메트로놈 → 피아노 건반
   태블릿 가로(1024×768·1280×800)에서도 메트로놈·악보·건반이 스크롤 없이
   한눈에 들어오도록 위쪽 머리와 악보 높이를 최소로 잡았습니다.
   ============================================================ */

import { h, ICON, icon } from '../ui.js';
import { audio } from '../audio.js';
import { createKeyboard, rangeForSpan } from '../keyboard.js';
import { createScoreLine } from '../scoreline.js';
import { createMetronome } from '../metronome.js';
import { repertoireForWeek, songEvents, songTotalBeats, melodyNotes, melodySpan } from '../repertoire.js';

export function renderSong(root, ctx, weekNumber) {
  const song = repertoireForWeek(weekNumber);
  const meter = song.meter || 4;
  const events = songEvents(song);
  let playing = false;
  let current = null;

  root.innerHTML = '';
  root.classList.add('song-screen');

  const backTo = (typeof ctx.getSongReturn === 'function' ? ctx.getSongReturn() : null);
  const back = h('button', { class: 'btn ghost btn-sm sp-back', type: 'button' }, backTo ? '← 수업으로' : '← 홈으로');
  back.addEventListener('click', () => {
    if (backTo) ctx.openLesson(backTo.dayId, backTo.step);
    else ctx.go('home');
  });

  const playBtn = h('button', { class: 'btn primary btn-sm sp-play', type: 'button' }, icon('play'), '듣기');
  const beatLine = h('span', { class: 'beat-pill', text: '준비' });

  /* ---------- 머리: 돌아가기 · 곡 이름 · 듣기 ---------- */
  const head = h('div', { class: 'sp-head' },
    back,
    h('div', { class: 'sp-title-box' },
      h('div', { class: 'sp-eyebrow', text: `${song.week}주차 연습곡 · ${song.focus || ''}` }),
      h('h1', { class: 'sp-title', text: song.title })
    ),
    h('div', { class: 'sp-actions' }, playBtn, beatLine)
  );
  root.append(head);

  /* ---------- 한 줄 악보 ---------- */
  const scoreCard = h('div', { class: 'card sp-score' });
  const scoreTop = h('div', { class: 'sp-score-top' },
    h('span', { class: 'sp-solfege', text: song.solfege }),
    h('span', { class: 'sp-hint tiny muted', text: '마디 번호를 누르면 그 마디만 들려줘요' })
  );
  scoreCard.append(scoreTop);
  const scoreHost = h('div', { class: 'sp-score-host' });
  scoreCard.append(scoreHost);
  root.append(scoreCard);

  /* ---------- 메트로놈 (건반 바로 위) ---------- */
  const met = createMetronome({
    bpm: song.tempo || 80,
    beats: meter,
    meters: [4, 3, 2],
    onChange: ({ bpm, beats }) => {
      ctx.store.setSetting('metroBpm', bpm);
      ctx.store.setSetting('metroBeats', beats);
    },
  });
  root.append(h('div', { class: 'card metro-card' }, met.el));

  /* ---------- 피아노 건반 ---------- */
  const kbdCard = h('div', { class: 'card sp-kbd' });
  root.append(kbdCard);

  /* 건반은 오른손 멜로디가 다 들어오는 범위로 (왼손 근음은 악보 '왼손' 줄에 글자로) */
  const span = melodySpan(song) || { lo: 60, hi: 72 };
  const kb = createKeyboard({
    ...rangeForSpan(span.lo, span.hi),
    labels: true, ariaLabel: '연습곡 건반',
    onKey: (m) => audio.play(m, { dur: 1.0, vel: 0.85 }),
  });
  kbdCard.append(kb.el);
  const firstMeasureMelody = melodyNotes(song).filter((nt) => (nt.at || 0) < meter);
  kb.setHints(Array.from(new Set(firstMeasureMelody.flatMap((x) => (x.midis || [x.midi])))));

  /* ---------- 한 줄 악보 그리기 ---------- */
  const score = createScoreLine({
    song,
    labels: true,
    onMeasure: (mi) => playMeasure(mi),
  });
  scoreHost.append(score.el);

  /* ---------- 재생 ---------- */
  function stop() {
    audio.stopAll();
    playing = false;
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.play }), h('span', { text: '듣기' }));
    beatLine.textContent = '준비';
    beatLine.classList.remove('strong');
  }

  function startUI() {
    playBtn.innerHTML = '';
    playBtn.append(h('span', { html: ICON.stop }), h('span', { text: '멈춤' }));
    playing = true;
  }

  function play() {
    if (playing) { stop(); return; }
    /* 메트로놈 클릭과 겹치지 않게 잠깐 멈춥니다. (연주는 메트로놈 BPM으로) */
    if (met.isOn) met.stop();
    audio.stopAll();
    startUI();
    const bpm = met.bpm;
    current = audio.playRhythm({
      events, measures: Math.ceil(songTotalBeats(song) / meter), beatsPerMeasure: meter, bpm,
      countIn: meter,
      onBeat: (b) => {
        if (b < 0) { beatLine.textContent = meter === 3 ? '하나 둘 셋' : '하나 둘 셋 넷'; return; }
        beatLine.textContent = `${Math.floor(b / meter) + 1}마디 ${b % meter + 1}박`;
        beatLine.classList.toggle('strong', b % meter === 0);
      },
      onEvent: (ev) => {
        const mi = Math.floor((ev.at || 0) / meter);
        score.showMeasure(mi);
        (ev.midis || [ev.midi]).forEach((m) => {
          kb.light(m, 340);
          score.flashMidi(m, 360);
        });
      },
      onEnd: () => stop(),
    });
  }

  function playMeasure(mi) {
    if (playing) stop();
    if (met.isOn) met.stop();
    const start = mi * meter;
    const evs = events.filter((e) => (e.at || 0) >= start && (e.at || 0) < start + meter)
      .map((e) => ({ ...e, at: (e.at || 0) - start }));
    if (!evs.length) return;
    startUI();
    audio.playRhythm({
      events: evs, measures: 1, beatsPerMeasure: meter, bpm: met.bpm,
      /* 한 마디 미리 듣기는 예비박 없이 누르자마자 그 마디가 들리게 합니다.
         (전체 듣기 play()만 countIn: meter 로 박을 세고 시작) */
      countIn: 0,
      onBeat: (b, inM) => {
        beatLine.textContent = b < 0 ? '준비' : `${mi + 1}마디 ${inM + 1}박`;
        beatLine.classList.toggle('strong', inM === 0);
      },
      onEvent: (ev) => {
        (ev.midis || [ev.midi]).forEach((m) => {
          kb.light(m, 340);
          score.flashMidi(m, 360);
        });
      },
      onEnd: () => stop(),
    });
  }

  playBtn.addEventListener('click', play);

  return () => {
    stop();
    met.destroy();
    score.destroy();
    kb.destroy();
    root.classList.remove('song-screen');
  };
}
