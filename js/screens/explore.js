/* ============================================================
   screens/explore.js — 건반 탐색 (자유 연주)
   · 건반 바로 위에 메트로놈, 그 위에 고른 악보의 한 줄 악보
   · '소리 찾기'는 켜고 끌 수 있어요. 끄면 퀴즈가 접히고
     건반을 마음껏 누르며 자유롭게 연주할 수 있습니다.
   · 앱에 들어 있는 14주차 연습곡 악보를 골라 건반 위에서 볼 수 있어요.
   ============================================================ */

import { h, ICON, icon } from '../ui.js';
import { createKeyboard, preferredOctaves, preferredStart, rangeForSpan } from '../keyboard.js';
import { audio, noteLabel, octaveOf, fullNoteName } from '../audio.js';
import { createScoreLine } from '../scoreline.js';
import { createMetronome } from '../metronome.js';
import { REPERTOIRE, repertoireForWeek, songEvents, melodySpan } from '../repertoire.js';

const WHITE_STEPS = [0, 2, 4, 5, 7, 9, 11];

export function renderExplore(root, ctx) {
  const store = ctx.store;
  let style = store.settings.noteStyle || 'ko';
  let showLabels = true;
  let groups = !!store.settings.showGroups;
  let startMidi = preferredStart(preferredOctaves());
  let history = [];
  let foundCount = 0;
  let target = null;
  let tries = 0;

  let findOn = store.settings.exploreFind !== false;
  let songWeek = Number(store.settings.exploreSong) || null;

  root.innerHTML = '';
  root.classList.add('explore-screen');

  const screenHead = h('div', { class: 'screen-head' },
    h('div', { class: 'eyebrow', text: '자유롭게 눌러 보는 곳' }),
    h('h1', { class: 'screen-title', text: '건반 탐색' }),
    h('p', { class: 'screen-sub', text: '건반을 눌러 소리를 들어 보고, 악보를 골라 연주해 보세요. 여기서는 무엇을 눌러도 괜찮아요.' })
  );
  root.append(screenHead);

  /* ---------- 건반 카드 ---------- */
  const card = h('div', { class: 'card' });
  const toolbar = h('div', { class: 'kbd-toolbar' });

  const nameSeg = h('div', { class: 'seg' });
  const nameOpts = [['ko', '도레미'], ['en', '영문'], ['none', '숨김']];
  const nameBtns = {};
  nameOpts.forEach(([k, label]) => {
    const b = h('button', { type: 'button', class: k === 'ko' ? 'on' : '', text: label });
    b.addEventListener('click', () => {
      style = k === 'none' ? style : k;
      showLabels = k !== 'none';
      Object.entries(nameBtns).forEach(([kk, bb]) => bb.classList.toggle('on', kk === k));
      kb.setNoteStyle(style);
      rebuildKeyboard();
      store.setSetting('noteStyle', style);
    });
    nameBtns[k] = b;
    nameSeg.append(b);
  });
  toolbar.append(nameSeg);

  /* 그룹 강조 · 서스테인 · 음역대는 한 묶음으로 붙여 둡니다.
     좁은 화면에서도 음역대 조절이 서스테인 바로 옆에 남도록 묶어서 줄을 바꿉니다. */
  const switchRow = h('div', { class: 'kbd-switches' });

  const groupBtn = h('button', { class: 'toggle', type: 'button', 'aria-pressed': groups ? 'true' : 'false' },
    h('span', { class: 'tsw' }), '그룹 강조');
  groupBtn.addEventListener('click', () => {
    groups = !groups;
    groupBtn.setAttribute('aria-pressed', groups ? 'true' : 'false');
    kb.setGroups(groups);
    legend.classList.toggle('on', groups);
    legend.style.display = groups ? 'flex' : 'none';
    store.setSetting('showGroups', groups);
  });

  /* 서스테인(페달) — 기본은 꺼짐. 켜면 손을 떼도 음이 길게 울립니다. */
  let sustainOn = false;
  audio.setSustain(false);
  const sustainBtn = h('button', { class: 'toggle', type: 'button', 'aria-pressed': 'false', title: '페달을 밟은 것처럼 음을 길게 울립니다' },
    h('span', { class: 'tsw' }), '서스테인');
  sustainBtn.addEventListener('click', () => {
    sustainOn = !sustainOn;
    sustainBtn.setAttribute('aria-pressed', sustainOn ? 'true' : 'false');
    audio.setSustain(sustainOn);
  });
  sustainBtn.classList.add('sustain-toggle');
  switchRow.append(groupBtn, sustainBtn);

  const octWrap = h('div', { class: 'octave-ctl' });
  const octDown = h('button', { type: 'button', 'aria-label': '한 옥타브 낮게', text: '−' });
  const octLabel = h('span', { text: `C${octaveOf(startMidi)}` });
  const octUp = h('button', { type: 'button', 'aria-label': '한 옥타브 높게', text: '+' });
  octDown.addEventListener('click', () => shiftOctave(-1));
  octUp.addEventListener('click', () => shiftOctave(1));
  octWrap.append(octDown, octLabel, octUp);
  /* 서스테인 토글 바로 옆에 음역대(옥타브) 조절을 붙입니다. */
  switchRow.append(octWrap);
  toolbar.append(switchRow);
  card.append(toolbar);

  /* ---------- 악보 고르기 (칩) ---------- */
  const pickRow = h('div', { class: 'score-pick-row' });
  const pickLabel = h('span', { class: 'sp-label', text: '악보' });
  const pickScroll = h('div', { class: 'score-pick-scroll' });
  pickRow.append(pickLabel, pickScroll);
  card.append(pickRow);

  const scoreHost = h('div', { class: 'exp-score-host' });
  card.append(scoreHost);

  /* ---------- 메트로놈 (건반 바로 위) ---------- */
  const met = createMetronome({
    bpm: Number(store.settings.metroBpm) || 80,
    beats: [4, 3, 2].includes(Number(store.settings.metroBeats)) ? Number(store.settings.metroBeats) : 4,
    meters: [4, 3, 2],
    onChange: ({ bpm, beats }) => {
      store.setSetting('metroBpm', bpm);
      store.setSetting('metroBeats', beats);
    },
  });
  card.append(h('div', { class: 'metro-strip' }, met.el));

  const kbWrap = h('div', { class: 'keyboard-wrap' });
  card.append(kbWrap);

  const legend = h('div', { class: 'group-legend' + (groups ? ' on' : ''), style: { display: groups ? 'flex' : 'none' } },
    h('span', {}, h('i', { class: 'sw-2' }), '검은 건반 2개 그룹'),
    h('span', {}, h('i', { class: 'sw-3' }), '검은 건반 3개 그룹')
  );
  card.append(legend);

  const quickRow = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '10px' } });
  const scaleBtn = h('button', { class: 'btn btn-sm', type: 'button' }, icon('play'), '낮은 소리부터 높은 소리까지');
  scaleBtn.addEventListener('click', () => {
    const oc = kb.getRange().octaves;
    const from = kb.getRange().startMidi;
    const notes = [];
    for (let i = 0; i <= oc * 12; i++) notes.push({ midi: from + i, beats: 0.28 });
    audio.stopAll();
    audio.sequence(notes, { bpm: 200, onStep: (i, n) => kb.light(n.midi, 90) });
  });
  quickRow.append(scaleBtn);
  card.append(quickRow);

  root.append(card);

  /* ---------- 소리 찾기 카드 (켜기/끄기) ---------- */
  const gameCard = h('div', { class: 'card find-card' + (findOn ? '' : ' is-off') });

  const findToggle = h('button', { class: 'toggle find-toggle', type: 'button', 'aria-pressed': findOn ? 'true' : 'false' },
    h('span', { class: 'tsw' }), h('span', { class: 'tg-txt', text: findOn ? '켜짐' : '꺼짐' }));
  findToggle.addEventListener('click', () => setFind(!findOn));

  const findHead = h('div', { class: 'find-head' },
    h('div', { class: 'find-title-box' },
      h('div', { class: 'find-title' }, h('span', { class: 'find-ic', text: '🔎' }), '소리 찾기'),
      h('div', { class: 'find-desc', text: '불러 주는 음을 건반에서 찾아 눌러 보세요.' })
    ),
    findToggle
  );
  gameCard.append(findHead);

  const mission = h('div', { class: 'mission' });
  const missionIcon = h('span', { class: 'm-ic', text: '🔎' });
  const missionLabel = h('div', { class: 'm-label', text: '찾아 주세요' });
  const missionText = h('div', { class: 'm-text' });
  mission.append(missionIcon, h('div', {}, missionLabel, missionText));
  gameCard.append(mission);

  const gameRow = h('div', { class: 'row', style: { marginTop: '10px' } });
  const newBtn = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '새 문제');
  const score = h('span', { class: 'tiny muted', style: { marginLeft: 'auto' }, text: '찾은 음 0개' });
  gameRow.append(newBtn, score);
  gameCard.append(gameRow);
  const gameFeed = h('div', { class: 'feedback-line' });
  gameCard.append(gameFeed);

  const findOffNote = h('div', { class: 'find-off-note' },
    h('span', { text: '소리 찾기를 껐어요. 건반을 마음껏 눌러 자유롭게 연주해 보세요.' }),
    h('button', { class: 'btn ghost btn-sm', type: 'button', text: '다시 켜기' })
  );
  findOffNote.querySelector('button').addEventListener('click', () => setFind(true));
  gameCard.append(findOffNote);
  root.append(gameCard);

  function setFind(on) {
    findOn = !!on;
    store.setSetting('exploreFind', findOn);
    findToggle.setAttribute('aria-pressed', findOn ? 'true' : 'false');
    findToggle.querySelector('.tg-txt').textContent = findOn ? '켜짐' : '꺼짐';
    gameCard.classList.toggle('is-off', !findOn);
    if (!findOn) {
      gameFeed.textContent = '';
      missionIcon.textContent = '🔎';
      if (kb) kb.clearHint();
    } else {
      newTarget();
    }
    updateModePill();
  }

  /* ---------- 음 높이 ---------- */
  const pitchCard = h('div', { class: 'pitch-card' });
  const pitchHead = h('div', { class: 'pitch-head' },
    h('span', { text: '음 높이' }),
    h('b', { text: '건반을 눌러 보세요' })
  );
  const plot = h('div', { class: 'pitch-plot' });
  pitchCard.append(pitchHead, plot);
  root.append(pitchCard);

  function drawPitch() {
    if (!history.length) {
      plot.innerHTML = '<div class="empty">눌렀던 소리가 여기에 선으로 그려져요</div>';
      return;
    }
    const latest = history[history.length - 1];
    pitchHead.querySelector('b').textContent = fullNoteName(latest, style);
    /* 보이는 영역의 실제 픽셀 폭·높이를 그대로 viewBox로 써서
       1:1로 그립니다. (예전에는 고정 viewBox를 preserveAspectRatio="none"으로
       늘려서 점이 납작한 타원이 되고 선 굵기도 늘어났습니다.) */
    const W = Math.max(180, Math.round(plot.clientWidth || 300));
    const H = Math.max(56, Math.round(plot.clientHeight || 92));
    const PAD = 10;
    const lo = 36, hi = 84;
    const yFor = (m) => H - PAD - ((Math.max(lo, Math.min(hi, m)) - lo) / (hi - lo)) * (H - 24);
    const n = history.length;
    const stepX = n > 1 ? (W - PAD * 2) / (n - 1) : 0;
    const xFor = (i) => PAD + i * stepX;
    const pts = history.map((m, i) => `${xFor(i).toFixed(1)},${yFor(m).toFixed(1)}`).join(' ');
    plot.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
        <line class="grid" x1="0" y1="${yFor(72)}" x2="${W}" y2="${yFor(72)}"/>
        <line class="grid" x1="0" y1="${yFor(60)}" x2="${W}" y2="${yFor(60)}"/>
        <line class="grid" x1="0" y1="${yFor(48)}" x2="${W}" y2="${yFor(48)}"/>
        <polyline points="${pts}" fill="none" stroke="#B4855B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>
        ${history.map((m, i) => `<circle cx="${xFor(i).toFixed(1)}" cy="${yFor(m).toFixed(1)}" r="${i === n - 1 ? 4.6 : 3}" fill="${i === n - 1 ? '#B07C4E' : '#FFFDF8'}" stroke="#B4855B" stroke-width="1.6"/>`).join('')}
      </svg>`;
  }

  /* 카드 폭이 바뀌면(회전·창 크기) 점 간격을 다시 계산해 그립니다. */
  let plotW = 0;
  const plotRO = ('ResizeObserver' in window)
    ? new ResizeObserver(() => {
      const w = plot.clientWidth;
      if (w && Math.abs(w - plotW) > 1) { plotW = w; drawPitch(); }
    })
    : null;
  if (plotRO) plotRO.observe(plot);

  /* ---------- 건반 ---------- */
  let kb = null;
  const keyHandles = new Map(); // pointerId → audio.hold 결과

  function endKey(pointerId) {
    const handle = keyHandles.get(pointerId);
    if (!handle) return;
    keyHandles.delete(pointerId);
    try { handle.release(); } catch (e) {}
  }
  function endAllKeys() {
    Array.from(keyHandles.keys()).forEach(endKey);
  }

  function rebuildKeyboard() {
    const prev = kb;
    if (prev) {
      kbWrap.innerHTML = '';
      prev.destroy();
      kb = null;
    }
    const oc = preferredOctaves();
    if (startMidi + oc * 12 > 96) startMidi = 96 - oc * 12;
    kb = createKeyboard({
      octaves: oc,
      startMidi,
      noteStyle: style,
      labels: showLabels,
      showGroups: groups,
      onPress: (midi, node, pointerId) => {
        /* 같은 손가락이 다른 건반으로 미끄러지면 앞 음을 먼저 뗍니다. */
        endKey(pointerId);
        const handle = audio.hold(midi, { vel: 0.85 });
        if (handle) keyHandles.set(pointerId, handle);
        history.push(midi);
        if (history.length > 18) history.shift();
        drawPitch();
        if (findOn) checkFind(midi);
      },
      onRelease: (midi, pointerId) => endKey(pointerId),
    });
    kbWrap.append(kb.el);
    octLabel.textContent = `C${octaveOf(startMidi)}`;
    if (findOn && (target == null || !inRange(target))) newTarget();
    updateMission();
  }

  function inRange(midi) {
    if (!kb) return false;
    const r = kb.getRange();
    return midi >= r.startMidi && midi <= r.startMidi + r.octaves * 12;
  }

  function shiftOctave(dir) {
    const oc = preferredOctaves();
    const next = startMidi + dir * 12;
    if (next < 36 || next + oc * 12 > 96) return;
    startMidi = next;
    history = [];
    drawPitch();
    rebuildKeyboard();
    if (findOn) newTarget();
  }

  function newTarget() {
    const options = WHITE_STEPS.map((s) => startMidi + s);
    let pick = options[Math.floor(Math.random() * options.length)];
    if (target != null && options.length > 1) {
      let guard = 0;
      while (pick === target && guard++ < 10) pick = options[Math.floor(Math.random() * options.length)];
    }
    target = pick;
    tries = 0;
    updateMission();
    gameFeed.textContent = '';
    missionIcon.textContent = '🔎';
    if (kb) kb.clearHint();
  }

  function updateMission() {
    missionText.innerHTML = '';
    if (target == null) return;
    missionText.append(h('b', { text: noteLabel(target, style) }));
    if (showLabels) {
      missionText.append(h('span', { class: 'tiny muted', text: `  ${fullNoteName(target, style)}` }));
    }
  }

  function checkFind(midi) {
    if (!findOn || target == null) return;
    if (midi === target) {
      foundCount++;
      score.textContent = `찾은 음 ${foundCount}개`;
      gameFeed.innerHTML = '';
      gameFeed.append(h('span', { html: ICON.check }), h('span', { text: `${noteLabel(midi, style)}, 맞아요!` }));
      missionIcon.textContent = '🎉';
      audio.stopAll();
      audio.sequence([{ midi: 72, beats: 0.35 }, { midi: 76, beats: 0.35 }, { midi: 79, beats: 0.7 }], { bpm: 130 });
      setTimeout(() => { missionIcon.textContent = '🔎'; newTarget(); }, 1000);
    } else {
      tries++;
      gameFeed.innerHTML = '';
      gameFeed.append(h('span', { text: `${noteLabel(midi, style)}였어요. ${noteLabel(target, style)}를 찾아볼까요?` }));
      if (tries >= 2 && kb) kb.setHint(target);
    }
  }

  newBtn.addEventListener('click', newTarget);

  if (kb) kb.destroy();
  rebuildKeyboard();
  drawPitch();

  /* ---------- 악보 고르기 ---------- */
  let scoreLine = null;
  const pickBtns = new Map();

  function buildPicks() {
    const none = h('button', { class: 'score-chip' + (songWeek == null ? ' on' : ''), type: 'button', text: '악보 없이' });
    none.addEventListener('click', () => selectSong(null));
    pickBtns.set('none', none);
    pickScroll.append(none);
    REPERTOIRE.forEach((s) => {
      const b = h('button', { class: 'score-chip' + (songWeek === s.week ? ' on' : ''), type: 'button' },
        h('b', { text: `${s.week}주` }), s.title.replace(' (오선 악보)', '').replace(' (리듬)', ''));
      b.addEventListener('click', () => selectSong(s.week));
      pickBtns.set(s.week, b);
      pickScroll.append(b);
    });
  }

  function paintPicks() {
    pickBtns.forEach((b, k) => {
      const on = k === 'none' ? songWeek == null : k === songWeek;
      b.classList.toggle('on', on);
    });
    const active = Array.from(pickBtns.values()).find((b) => b.classList.contains('on'));
    if (active) active.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function selectSong(week, { silent = false } = {}) {
    songWeek = week || null;
    if (!silent) store.setSetting('exploreSong', songWeek == null ? 0 : songWeek);
    paintPicks();
    if (scoreLine) { scoreLine.destroy(); scoreLine = null; }
    scoreHost.innerHTML = '';
    scoreHost.classList.toggle('is-empty', !songWeek);
    updateModePill();

    if (!songWeek) {
      if (kb) {
        kb.setHints([]);
        kb.setRange({ octaves: preferredOctaves(), startMidi: startMidi });
      }
      octWrap.hidden = false;
      return;
    }
    const song = repertoireForWeek(songWeek);
    scoreLine = createScoreLine({
      song,
      labels: true,
      onMeasure: (mi) => playMeasurePreview(song, mi),
    });
    scoreHost.append(scoreLine.el);
    met.setBeats(song.meter || 4);
    met.setBpm(song.tempo || 80);

    if (kb) {
      const span = melodySpan(song) || { lo: 60, hi: 72 };
      const range = rangeForSpan(span.lo, span.hi);
      kb.setRange(range);
      startMidi = range.startMidi;
      octLabel.textContent = `C${octaveOf(startMidi)}`;
      kb.clearHint();
    }
    /* 악보를 고르면 곡 음역에 맞춰 건반을 고정하므로 옥타브 이동 줄은 숨깁니다. */
    octWrap.hidden = true;
    if (findOn && (target == null || !inRange(target))) newTarget();
  }

  function playMeasurePreview(song, mi) {
    const meter = song.meter || 4;
    const events = songEvents(song);
    const start = mi * meter;
    const evs = events.filter((e) => (e.at || 0) >= start && (e.at || 0) < start + meter)
      .map((e) => ({ ...e, at: (e.at || 0) - start }));
    if (!evs.length) return;
    audio.stopAll();
    audio.playRhythm({
      events: evs, measures: 1, beatsPerMeasure: meter, bpm: met.bpm,
      /* 한 마디(왼손 자리 포함) 미리 듣기는 예비박 없이 바로 소리가 나게 */
      countIn: 0,
      click: !met.isOn,
      onEvent: (ev) => {
        (ev.midis || [ev.midi]).forEach((m) => {
          if (kb) kb.light(m, 340);
          if (scoreLine) scoreLine.flashMidi(m, 360);
        });
      },
    });
  }

  /* ---------- 모드 표시 (자유 연주 / 소리 찾기) ---------- */
  const modePill = h('span', { class: 'pill mode-pill' });
  screenHead.querySelector('.eyebrow').append('  ', modePill);
  function updateModePill() {
    const free = !findOn;
    modePill.textContent = free ? '자유 연주' : '소리 찾기';
    modePill.classList.toggle('sage', free);
  }

  buildPicks();
  selectSong(songWeek, { silent: true });
  updateModePill();

  /* ---------- 도 위치 안내 ---------- */
  const help = h('div', { class: 'card' });
  help.append(h('div', { class: 'card-title', text: '도는 어디에 있을까요?' }));
  help.append(h('p', { class: 'card-desc', text: '검은 건반 2개 그룹의 바로 왼쪽 흰 건반이 도예요. 시 다음에는 다시 도가 나와요.' }));
  root.append(help);

  const onResize = () => {
    if (kb && kb.getRange().octaves !== preferredOctaves()) rebuildKeyboard();
    else if (kb) kb.layout();
  };
  window.addEventListener('resize', onResize);

  return () => {
    window.removeEventListener('resize', onResize);
    if (plotRO) plotRO.disconnect();
    if (scoreLine) scoreLine.destroy();
    met.destroy();
    endAllKeys();
    if (kb) kb.destroy();
    /* 다른 화면으로 이동하면 서스테인은 꺼진 기본 상태로 돌아갑니다. */
    sustainOn = false;
    audio.setSustain(false);
    audio.stopAll();
    root.classList.remove('explore-screen');
  };
}
