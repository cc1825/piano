/* ============================================================
   screens/explore.js — 건반 탐색
   ============================================================ */

import { h, ICON, icon } from '../ui.js';
import { createKeyboard, preferredOctaves, preferredStart } from '../keyboard.js';
import { audio, noteLabel, octaveOf, isBlackKey, fullNoteName } from '../audio.js';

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

  root.innerHTML = '';

  const screenHead = h('div', { class: 'screen-head' },
    h('div', { class: 'eyebrow', text: '자유롭게 눌러 보는 곳' }),
    h('h1', { class: 'screen-title', text: '건반 탐색' }),
    h('p', { class: 'screen-sub', text: '건반을 눌러 소리를 들어 보고, 음 이름과 규칙을 확인해 보세요. 여기서는 무엇을 눌러도 괜찮아요.' })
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
  toolbar.append(groupBtn);

  const octWrap = h('div', { class: 'octave-ctl' });
  const octDown = h('button', { type: 'button', 'aria-label': '한 옥타브 낮게', text: '−' });
  const octLabel = h('span', { text: `C${octaveOf(startMidi)}` });
  const octUp = h('button', { type: 'button', 'aria-label': '한 옥타브 높게', text: '+' });
  octDown.addEventListener('click', () => shiftOctave(-1));
  octUp.addEventListener('click', () => shiftOctave(1));
  octWrap.append(octDown, octLabel, octUp);
  toolbar.append(octWrap);
  card.append(toolbar);

  const kbWrap = h('div', { class: 'keyboard-wrap' });
  card.append(kbWrap);

  const legend = h('div', { class: 'group-legend' + (groups ? ' on' : ''), style: { display: groups ? 'flex' : 'none' } },
    h('span', {}, h('i', { class: 'sw-2' }), '검은 건반 2개 그룹'),
    h('span', {}, h('i', { class: 'sw-3' }), '검은 건반 3개 그룹')
  );
  card.append(legend);

  const quickRow = h('div', { class: 'row wrap', style: { gap: '8px', marginTop: '14px' } });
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

  card.append(h('p', { class: 'tiny muted mt-12', text: '검은 건반도 눌러 보세요. 흰 건반과 다른 색의 소리가 나요.' }));

  root.append(card);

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

  /* ---------- 건반 찾기 놀이 ---------- */
  const gameCard = h('div', { class: 'card' });
  gameCard.append(h('div', { class: 'card-title', text: '특정 건반 찾기' }));
  gameCard.append(h('p', { class: 'card-desc', text: '불러 주는 음을 건반에서 찾아 눌러 보세요. 맞히면 다음 문제가 나와요.' }));

  const mission = h('div', { class: 'mission' });
  const missionIcon = h('span', { class: 'm-ic', text: '🔎' });
  const missionLabel = h('div', { class: 'm-label', text: '찾아 주세요' });
  const missionText = h('div', { class: 'm-text' });
  mission.append(missionIcon, h('div', {}, missionLabel, missionText));
  gameCard.append(mission);

  const gameRow = h('div', { class: 'row', style: { marginTop: '12px' } });
  const newBtn = h('button', { class: 'btn ghost btn-sm', type: 'button' }, '새 문제');
  const score = h('span', { class: 'tiny muted', style: { marginLeft: 'auto' }, text: '찾은 음 0개' });
  gameRow.append(newBtn, score);
  gameCard.append(gameRow);
  const gameFeed = h('div', { class: 'feedback-line' });
  gameCard.append(gameFeed);
  root.append(gameCard);

  /* ---------- 건반 ---------- */
  let kb = null;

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
      onKey: (midi) => {
        if (!kb || kb.pressedMidis().length <= 1) audio.stopAll();
        audio.play(midi, { dur: 1.1, vel: 0.85 });
        history.push(midi);
        if (history.length > 18) history.shift();
        drawPitch();
        checkFind(midi);
      },
    });
    kbWrap.append(kb.el);
    octLabel.textContent = `C${octaveOf(startMidi)}`;
    if (target == null || !inRange(target)) newTarget();
    updateMission();
  }

  function inRange(midi) {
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
    newTarget();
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
    if (kb) kb.clearHint();
  }

  function updateMission() {
    missionText.innerHTML = '';
    missionText.append(h('b', { text: noteLabel(target, style) }));
    if (showLabels) {
      missionText.append(h('span', { class: 'tiny muted', text: `  ${fullNoteName(target, style)}` }));
    }
  }

  function checkFind(midi) {
    if (target == null) return;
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
    if (kb) kb.destroy();
    audio.stopAll();
  };
}
