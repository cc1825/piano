/* ============================================================
   keyboard.js — 재사용 피아노 건반 컴포넌트
   · 기본 건반은 모든 화면에서 같은 2옥타브 C3~C5(흰 건반 15개)
   · 멀티터치: 손가락(pointerId)마다 누른 건반을 따로 추적해
     2~5개 이상을 동시에 눌러도 각각 눌림 표시 + 화음 소리가 납니다.
   ============================================================ */

import { noteLabel, fullNoteName, isBlackKey, octaveOf } from './audio.js';

const WHITE_STEPS = [0, 2, 4, 5, 7, 9, 11];
const BLACK_AFTER = new Set([0, 2, 5, 7, 9]); // 흰 건반 인덱스(한 옥타브 기준)

/* 표준 건반: 도3(C3)~도5(C5), 흰 건반 15개 — 앱의 모든 화면이 이 범위를 씁니다. */
export const STANDARD_START = 48;
export const STANDARD_OCTAVES = 2;

export function standardRange() {
  return { octaves: STANDARD_OCTAVES, startMidi: STANDARD_START };
}
export function preferredOctaves() {
  return STANDARD_OCTAVES;
}
export function preferredStart() {
  return STANDARD_START;
}

/* 건반은 자기 컨테이너 가로폭을 100% 채웁니다(옥타브 수는 요청한 그대로 유지). */

export function createKeyboard({
  octaves = STANDARD_OCTAVES,
  startMidi = STANDARD_START,
  noteStyle = 'ko',
  showGroups = false,
  labels = true,
  blackLabels = false,
  onKey = null,
  poly = true,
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
  let keyWidth = 40;
  const pointers = new Map(); // pointerId → midi
  const pointerEls = new Map(); // pointerId → key element
  let mouseDown = false;

  function build() {
    inner.innerHTML = '';
    keyMap.clear();
    pointers.clear();
    pointerEls.clear();
    const { octaves: oc, startMidi: s } = range;
    const whiteCount = oc * 7 + 1;
    const blackWidth = (100 / whiteCount) * 0.56;

    const makeWhite = (midi, whiteIndex) => {
      const k = document.createElement('button');
      k.type = 'button';
      k.className = 'wkey';
      k.dataset.midi = String(midi);
      k.dataset.whiteIndex = String(whiteIndex);
      k.setAttribute('aria-label', fullNoteName(midi, style));
      const lab = document.createElement('span');
      lab.className = 'klabel';
      k.appendChild(lab);
      inner.appendChild(k);
      keyMap.set(midi, k);
      return k;
    };

    for (let o = 0; o < oc; o++) {
      for (let j = 0; j < 7; j++) makeWhite(s + o * 12 + WHITE_STEPS[j], o * 7 + j);
    }
    makeWhite(s + oc * 12, oc * 7);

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

  /** 건반이 컨테이너 가로폭을 꽉 채우도록(100%) 폭을 잡아요. */
  function layoutKeys() {
    const whiteCount = range.octaves * 7 + 1;
    const host = el.parentElement;
    let hostW = (host && host.clientWidth) || el.clientWidth || 0;
    if (host) {
      const cs = getComputedStyle(host);
      hostW -= (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    }
    if (!hostW) return;
    const usable = hostW - 18; // .keyboard 좌우 padding(9+9)
    if (usable <= 0) return;
    keyWidth = usable / whiteCount;
    inner.style.width = '100%';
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

  function keyFromEvent(e) {
    const node = e.target && e.target.closest ? e.target.closest('button.wkey, button.bkey') : null;
    if (!node || !inner.contains(node)) return null;
    const midi = Number(node.dataset.midi);
    if (!Number.isFinite(midi)) return null;
    return { node, midi };
  }

  function press(midi, node, pointerId) {
    if (pointerId != null) {
      // 같은 손가락이 다른 건반으로 미끄러지면 이전 건반을 떼요.
      const prev = pointers.get(pointerId);
      if (prev != null && prev !== midi) releasePointer(pointerId, true);
      if (pointers.has(pointerId)) return;
      pointers.set(pointerId, midi);
      pointerEls.set(pointerId, node);
    }
    node.classList.add('is-down', 'is-active');
    if (onKey) onKey(midi, node, pointerId);
    if (onPress) onPress(midi, node, pointerId);
  }

  function releasePointer(pointerId, silent = false) {
    const midi = pointers.get(pointerId);
    if (midi == null) return;
    pointers.delete(pointerId);
    const node = pointerEls.get(pointerId) || keyMap.get(midi);
    pointerEls.delete(pointerId);
    if (node) node.classList.remove('is-down', 'is-active');
    if (!silent && onRelease) onRelease(midi, pointerId);
  }

  /* 모든 건반이 멀티터치를 지원합니다 (pointerId 별 독립 추적) */
  inner.addEventListener('pointerdown', (e) => {
    const hit = keyFromEvent(e);
    if (!hit) return;
    e.preventDefault();
    if (!poly && pointers.size > 0) return; // 단음 모드일 때만 첫 손가락만
    if (pointers.has(e.pointerId)) return;
    press(hit.midi, hit.node, e.pointerId);
  });

  /* 마우스로 누른 채 옆 건반으로 미끄러질 때(글로산도)도 소리가 이어져요. */
  inner.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && mouseDown) {
      const hit = keyFromEvent(e);
      if (hit) press(hit.midi, hit.node, e.pointerId);
    }
  });

  inner.addEventListener('pointerout', (e) => {
    // 손가락이 건반 밖으로 나가면 그 건반만 뗍니다 (다른 손가락은 그대로)
    if (pointers.get(e.pointerId) == null) return;
    const to = e.relatedTarget;
    if (to && inner.contains(to)) return;
    releasePointer(e.pointerId);
  });

  const onDown = (e) => { if (e.pointerType === 'mouse') mouseDown = true; };
  const onUp = (e) => {
    if (e.pointerType === 'mouse') mouseDown = false;
    releasePointer(e.pointerId);
  };
  const onCancel = (e) => releasePointer(e.pointerId);
  el.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
  window.addEventListener('blur', () => { pointers.forEach((_, id) => releasePointer(id)); mouseDown = false; });

  /* 모바일 스크롤·확대 간섭 차단 */
  const blockTouch = (e) => { if (e.cancelable) e.preventDefault(); };
  el.addEventListener('touchstart', blockTouch, { passive: false });
  el.addEventListener('touchmove', blockTouch, { passive: false });
  el.addEventListener('gesturestart', blockTouch, { passive: false });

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
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('resize', onResize);
      pointers.clear();
      pointerEls.clear();
      inner.innerHTML = '';
      keyMap.clear();
    },
  };
}
