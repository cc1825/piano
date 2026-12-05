/* ============================================================
   keyboard.js — 재사용 피아노 건반 컴포넌트
   ============================================================ */

import { noteLabel, fullNoteName, isBlackKey, octaveOf } from './audio.js';

const WHITE_STEPS = [0, 2, 4, 5, 7, 9, 11];
const BLACK_AFTER = new Set([0, 2, 5, 7, 9]); // 흰 건반 인덱스(한 옥타브 기준)

/* 화면 폭에 맞는 옥타브 수 — 흰 건반이 36~42px 안에 들어오도록 */
export function preferredOctaves() {
  const w = window.innerWidth;
  if (w >= 1000) return 3;
  if (w >= 640) return 2;
  return 1;
}
export function preferredStart(octaves) {
  return octaves > 1 ? 48 : 60;
}

export function createKeyboard({
  octaves = 1,
  startMidi = 60,
  noteStyle = 'ko',
  showGroups = false,
  labels = true,
  blackLabels = false,
  onKey = null,
  poly = false,
  onPress = null,
  onRelease = null,
  ariaLabel = '피아노 건반',
} = {}) {
  const el = document.createElement('div');
  el.className = 'keyboard';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', ariaLabel);
  const inner = document.createElement('div');
  inner.className = 'keyboard-inner';
  el.appendChild(inner);

  const keyMap = new Map();
  let style = noteStyle;
  let groups = showGroups;
  let range = { octaves, startMidi };
  let hintMidi = null;
  let pressed = false;
  let keyWidth = 40;
  const pointers = new Map(); // pointerId → midi (여러 손가락 동시에)

  function build() {
    inner.innerHTML = '';
    keyMap.clear();
    pointers.clear();
    const { octaves: oc, startMidi: s } = range;
    const whiteCount = oc * 7 + 1;
    const blackWidth = (100 / whiteCount) * 0.56;

    // 흰 건반
    for (let o = 0; o < oc; o++) {
      for (let j = 0; j < 7; j++) {
        const midi = s + o * 12 + WHITE_STEPS[j];
        const k = document.createElement('button');
        k.type = 'button';
        k.className = 'wkey';
        k.dataset.midi = String(midi);
        k.dataset.whiteIndex = String(o * 7 + j);
        k.setAttribute('aria-label', fullNoteName(midi, style));
        const lab = document.createElement('span');
        lab.className = 'klabel';
        k.appendChild(lab);
        inner.appendChild(k);
        keyMap.set(midi, k);
      }
    }
    // 마지막 도
    {
      const midi = s + oc * 12;
      const k = document.createElement('button');
      k.type = 'button';
      k.className = 'wkey';
      k.dataset.midi = String(midi);
      k.dataset.whiteIndex = String(oc * 7);
      k.setAttribute('aria-label', fullNoteName(midi, style));
      const lab = document.createElement('span');
      lab.className = 'klabel';
      k.appendChild(lab);
      inner.appendChild(k);
      keyMap.set(midi, k);
    }

    // 검은 건반
    for (let o = 0; o < oc; o++) {
      for (let j = 0; j < 7; j++) {
        if (!BLACK_AFTER.has(WHITE_STEPS[j])) continue;
        const midi = s + o * 12 + WHITE_STEPS[j] + 1;
        const w = o * 7 + j;
        const center = ((w + 1) / whiteCount) * 100;
        const k = document.createElement('button');
        k.type = 'button';
        k.className = 'bkey';
        k.dataset.midi = String(midi);
        k.style.width = blackWidth + '%';
        k.style.left = (center - blackWidth / 2) + '%';
        k.setAttribute('aria-label', fullNoteName(midi, style));
        const lab = document.createElement('span');
        lab.className = 'klabel';
        k.appendChild(lab);
        inner.appendChild(k);
        keyMap.set(midi, k);
      }
    }
    paintLabels();
    paintGroups();
    layoutKeys();
  }

  /** 흰 건반 폭을 실제 픽셀로 계산해 아담하게(최대 42px) 잡고 가운데 정렬 */
  function layoutKeys() {
    const whiteCount = range.octaves * 7 + 1;
    const host = el.parentElement;
    let hostW = (host && host.clientWidth) || el.clientWidth || 0;
    if (host) {
      const cs = getComputedStyle(host);
      hostW -= (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    }
    if (!hostW) return;
    const usable = hostW - 2;
    let kw = Math.floor((usable - 16) / whiteCount);
    kw = Math.max(29, Math.min(42, kw));
    keyWidth = kw;
    const innerW = kw * whiteCount;
    inner.style.width = innerW + 'px';
    el.style.width = (innerW + 18) + 'px';
    el.style.maxWidth = '100%';
    el.style.marginLeft = 'auto';
    el.style.marginRight = 'auto';
  }

  function paintLabels() {
    keyMap.forEach((k, midi) => {
      const lab = k.querySelector('.klabel');
      const black = isBlackKey(midi);
      if (!labels || (black && !blackLabels)) {
        lab.textContent = '';
        return;
      }
      let txt = noteLabel(midi, style);
      if (black && style === 'en') txt = txt.replace('♯', '♯');
      lab.textContent = txt;
      k.setAttribute('aria-label', fullNoteName(midi, style));
    });
    // 도에는 옥타브 표시(작게)
    keyMap.forEach((k, midi) => {
      if (!labels) return;
      const pc = ((midi % 12) + 12) % 12;
      if (pc === 0 && !isBlackKey(midi)) {
        const lab = k.querySelector('.klabel');
        lab.textContent = noteLabel(midi, style) + octaveOf(midi);
      }
    });
  }

  function paintGroups() {
    keyMap.forEach((k, midi) => {
      if (!isBlackKey(midi)) return;
      k.classList.remove('hl-2', 'hl-3');
      if (!groups) return;
      const pc = ((midi % 12) + 12) % 12;
      if (pc === 1 || pc === 3) k.classList.add('hl-2');
      else k.classList.add('hl-3');
    });
  }

  function light(midi, ms = 220) {
    const k = keyMap.get(midi);
    if (!k) return;
    k.classList.add('is-active');
    clearTimeout(k._lt);
    k._lt = setTimeout(() => k.classList.remove('is-active'), ms);
  }

  let hintSet = new Set();
  function clearHints() {
    hintSet.forEach((m) => { const k = keyMap.get(m); if (k) k.classList.remove('is-hint'); });
    hintSet = new Set();
    hintMidi = null;
  }
  function setHints(list) {
    clearHints();
    (list || []).forEach((m) => {
      if (m == null) return;
      const k = keyMap.get(m);
      if (k) { k.classList.add('is-hint'); hintSet.add(m); }
    });
    hintMidi = (list && list.length) ? list[list.length - 1] : null;
  }
  function setHint(midi) {
    setHints(midi == null ? [] : [midi]);
  }

  function hit(e) {
    const target = e.target.closest('button.wkey, button.bkey');
    if (!target || !inner.contains(target)) return;
    const midi = Number(target.dataset.midi);
    if (!Number.isFinite(midi)) return;
    light(midi, 240);
    if (onKey) onKey(midi, target);
  }

  inner.addEventListener('pointerdown', (e) => {
    if (poly) {
      const target = e.target.closest('button.wkey, button.bkey');
      if (!target || !inner.contains(target)) return;
      const midi = Number(target.dataset.midi);
      if (!Number.isFinite(midi) || pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, midi);
      target.classList.add('is-down');
      if (onPress) onPress(midi, target, e.pointerId);
      return;
    }
    pressed = true;
    hit(e);
  });
  inner.addEventListener('pointerover', (e) => {
    if (poly || !pressed) return;
    const target = e.target.closest('button.wkey, button.bkey');
    if (target) hit(e);
  });
  const up = () => { pressed = false; };

  const releasePointer = (e) => {
    if (!poly) return;
    const midi = pointers.get(e.pointerId);
    if (midi == null) return;
    pointers.delete(e.pointerId);
    const k = keyMap.get(midi);
    if (k) k.classList.remove('is-down');
    if (onRelease) onRelease(midi, e.pointerId);
  };

  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  window.addEventListener('pointerup', releasePointer);
  window.addEventListener('pointercancel', releasePointer);
  const onResize = () => layoutKeys();
  window.addEventListener('resize', onResize);
  el.addEventListener('contextmenu', (e) => e.preventDefault());

  build();
  requestAnimationFrame(layoutKeys);

  return {
    el,
    keys: keyMap,
    get keyWidth() { return keyWidth; },
    layout: layoutKeys,
    light,
    setHint,
    setHints,
    clearHint: clearHints,
    setNoteStyle(s) {
      style = s;
      paintLabels();
    },
    setGroups(on) {
      groups = !!on;
      paintGroups();
    },
    setRange(next) {
      range = { ...range, ...next };
      build();
    },
    /** 손(오른손/왼손) 표시: 'r' | 'l' | null */
    setHand(midi, hand) {
      const k = keyMap.get(midi);
      if (!k) return;
      k.classList.remove('hand-r', 'hand-l');
      if (hand) k.classList.add(hand === 'l' ? 'hand-l' : 'hand-r');
    },
    clearHands() {
      keyMap.forEach((k) => k.classList.remove('hand-r', 'hand-l'));
    },
    /** 지금 눌려 있는 음들 */
    pressedMidis() { return Array.from(pointers.values()); },
    getRange() { return { ...range }; },
    midiAt(x, y) {
      const node = document.elementFromPoint(x, y);
      const t = node && node.closest && node.closest('button.wkey, button.bkey');
      if (!t || !inner.contains(t)) return null;
      return Number(t.dataset.midi);
    },
    destroy() {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('pointerup', releasePointer);
      window.removeEventListener('pointercancel', releasePointer);
      window.removeEventListener('resize', onResize);
      pointers.clear();
      inner.innerHTML = '';
      keyMap.clear();
    },
  };
}
