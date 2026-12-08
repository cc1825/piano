/* ============================================================
   metronome.js — 피아노 건반 바로 위의 메트로놈
   · 켜기/끄기 · BPM(−/+, 40~180) · 박자(4/4·3/4·2/4) · 박자 불빛
   · Web Audio의 시각(currentTime)에 미리 예약해 클릭이 밀리지 않습니다.
     (화면 애니메이션은 예약 시각에 맞춰 따로 표시)
   · 강박은 높고 또렷한 소리, 약박은 낮고 작은 소리로 구분합니다.
   ============================================================ */

import { audio } from './audio.js';

const MIN_BPM = 40;
const MAX_BPM = 180;

export function createMetronome({
  bpm = 80,
  beats = 4,
  onChange = null,
  meters = [4, 3, 2],
  label = '메트로놈',
} = {}) {
  let curBpm = Math.round(clamp(bpm, MIN_BPM, MAX_BPM));
  let curBeats = meters.includes(beats) ? beats : 4;
  let running = false;
  let timer = null;
  let nextAt = 0;
  let tickIndex = 0;
  let runId = 0;
  const pending = new Set();

  const el = document.createElement('div');
  el.className = 'metro';
  el.dataset.on = 'false';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', label);

  /* --- 켜기/끄기 --- */
  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'metro-play';
  playBtn.setAttribute('aria-pressed', 'false');
  playBtn.innerHTML = '<span class="m-ic" aria-hidden="true"></span><span class="m-txt">메트로놈</span>';
  el.append(playBtn);

  /* --- 빠르기 --- */
  const bpmBox = document.createElement('div');
  bpmBox.className = 'metro-bpm';
  const down = document.createElement('button');
  down.type = 'button';
  down.className = 'm-step';
  down.textContent = '−';
  down.setAttribute('aria-label', '5 빠르기 줄이기');
  const val = document.createElement('span');
  val.className = 'm-val';
  val.textContent = String(curBpm);
  const unit = document.createElement('span');
  unit.className = 'm-unit';
  unit.textContent = 'BPM';
  const up = document.createElement('button');
  up.type = 'button';
  up.className = 'm-step';
  up.textContent = '+';
  up.setAttribute('aria-label', '5 빠르기 늘리기');
  bpmBox.append(down, val, unit, up);
  el.append(bpmBox);

  /* --- 박자 --- */
  const meterSeg = document.createElement('div');
  meterSeg.className = 'seg metro-meter';
  const meterBtns = new Map();
  meters.forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${m}/4`;
    b.setAttribute('aria-label', `${m}/4박자`);
    b.classList.toggle('on', m === curBeats);
    b.addEventListener('click', () => {
      curBeats = m;
      meterBtns.forEach((btn, k) => btn.classList.toggle('on', k === m));
      tickIndex = 0;
      paintDots(-1);
      emit();
    });
    meterBtns.set(m, b);
    meterSeg.append(b);
  });
  el.append(meterSeg);

  /* --- 박자 불빛 --- */
  const dots = document.createElement('div');
  dots.className = 'metro-dots';
  el.append(dots);

  function buildDots() {
    dots.innerHTML = '';
    for (let i = 0; i < curBeats; i++) {
      const d = document.createElement('i');
      d.classList.toggle('strong', i === 0);
      dots.append(d);
    }
  }

  function paintDots(index) {
    Array.from(dots.children).forEach((d, i) => {
      const on = i === index;
      d.classList.toggle('on', on);
      d.classList.toggle('strong-on', on && i === 0);
    });
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function emit() {
    if (onChange) onChange({ bpm: curBpm, beats: curBeats, running });
  }

  function setBpm(v, { notify = true } = {}) {
    curBpm = Math.round(clamp(v, MIN_BPM, MAX_BPM));
    val.textContent = String(curBpm);
    if (notify) emit();
  }

  function setBeats(v, { notify = true } = {}) {
    curBeats = meters.includes(v) ? v : curBeats;
    meterBtns.forEach((btn, k) => btn.classList.toggle('on', k === curBeats));
    buildDots();
    tickIndex = 0;
    if (notify) emit();
  }

  down.addEventListener('click', () => setBpm(curBpm - 5));
  up.addEventListener('click', () => setBpm(curBpm + 5));
  val.addEventListener('click', () => setBpm(80));

  function later(fn, ms) {
    const id = setTimeout(() => {
      pending.delete(id);
      fn();
    }, Math.max(0, ms));
    pending.add(id);
    return id;
  }

  function tick() {
    const ctx = audio.ctx;
    if (!ctx) return;
    const spb = 60 / curBpm;
    while (nextAt < ctx.currentTime + 0.2) {
      const strong = tickIndex % curBeats === 0;
      audio.click(nextAt, strong, strong ? 0.95 : 0.62);
      const showIndex = tickIndex % curBeats;
      const run = runId;
      later(() => {
        if (running && run === runId) paintDots(showIndex);
      }, (nextAt - ctx.currentTime) * 1000);
      nextAt += spb;
      tickIndex++;
    }
  }

  function start() {
    if (running) return;
    audio.unlock();
    if (!audio.ctx) return;
    running = true;
    runId++;
    tickIndex = 0;
    nextAt = audio.ctx.currentTime + 0.16;
    el.dataset.on = 'true';
    playBtn.setAttribute('aria-pressed', 'true');
    playBtn.querySelector('.m-txt').textContent = '끄기';
    tick();
    timer = setInterval(tick, 30);
    paintDots(0);
    emit();
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    pending.forEach((id) => clearTimeout(id));
    pending.clear();
    running = false;
    el.dataset.on = 'false';
    playBtn.setAttribute('aria-pressed', 'false');
    playBtn.querySelector('.m-txt').textContent = '메트로놈';
    paintDots(-1);
    emit();
  }

  function toggle() {
    if (running) stop(); else start();
  }

  playBtn.addEventListener('click', toggle);

  /* 화면을 떠나거나 앱이 가려지면 조용히 멈춥니다. */
  const onHidden = () => { if (document.hidden && running) stop(); };
  document.addEventListener('visibilitychange', onHidden);

  buildDots();

  return {
    el,
    start,
    stop,
    toggle,
    setBpm,
    setBeats,
    get bpm() { return curBpm; },
    get beats() { return curBeats; },
    get isOn() { return running; },
    destroy() {
      stop();
      document.removeEventListener('visibilitychange', onHidden);
      el.remove();
    },
  };
}
