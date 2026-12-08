/* ============================================================
   keyboard.js — 재사용 피아노 건반 컴포넌트
   · 넓은 화면(≥640px)·태블릿: 모든 화면에서 같은 2옥타브 C3~C5(흰 건반 15개)
   · 폰처럼 좁은 화면(<640px): 한 옥타브(흰 건반 8개)만 크게 보여 주고,
     단계·곡에 필요한 음역이 한 옥타브를 넘을 때만 2옥타브로 돌아갑니다.
   · 멀티터치: 손가락(pointerId)마다 누른 건반을 따로 추적해
     2~5개 이상을 동시에 눌러도 각각 눌림 표시 + 화음 소리가 납니다.
   ============================================================ */

import { noteLabel, fullNoteName, isBlackKey, octaveOf } from './audio.js';

const WHITE_STEPS = [0, 2, 4, 5, 7, 9, 11];
const BLACK_AFTER = new Set([0, 2, 5, 7, 9]); // 흰 건반 인덱스(한 옥타브 기준)

/* 표준 건반: 도3(C3)~도5(C5), 흰 건반 15개 — 태블릿·넓은 화면의 기본입니다. */
export const STANDARD_START = 48;
export const STANDARD_OCTAVES = 2;
/* 폰처럼 좁은 화면(640px 미만)은 한 옥타브만 크게 보여 줍니다. */
export const NARROW_MAX = 639;
export const ONE_OCT_START = 60; // 도4(C4)~도5(C5)

export function isNarrowScreen() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia(`(max-width: ${NARROW_MAX}px)`).matches;
}

export function standardRange() {
  return { octaves: STANDARD_OCTAVES, startMidi: STANDARD_START };
}
export function preferredOctaves() {
  return isNarrowScreen() ? 1 : STANDARD_OCTAVES;
}
export function preferredStart(octaves = preferredOctaves()) {
  return octaves === 1 ? ONE_OCT_START : STANDARD_START;
}

/**
 * 어떤 음들이 필요한지(lo~hi) 알 때, 화면 폭에 맞는 건반 범위를 고릅니다.
 * 좁은 화면에서는 그 음들이 한 옥타브(도~도) 안에 들어오면 1옥타브,
 * 넘으면 2옥타브(도3~도5)로 보여 줍니다.
 */
export function rangeForNotes(lo, hi) {
  const octaves = preferredOctaves();
  if (lo == null || hi == null) return { octaves, startMidi: preferredStart(octaves) };
  if (octaves === 1) {
    const start = 12 * Math.ceil((hi - 12) / 12); // hi를 담는 도의 위치
    if (start <= lo) return { octaves: 1, startMidi: start };
  }
  return { octaves: STANDARD_OCTAVES, startMidi: STANDARD_START };
}

/**
 * 곡의 음역(lo~hi)을 담는 건반 범위를 고릅니다.
 * 기본 건반(C3~C5) 안에 다 들어오면 그대로 쓰고, 넘으면 도 단위로 옥타브를 옮깁니다.
 * (예: 미뉴엣처럼 솔5까지 올라가는 곡은 C4~C6으로 보여 줍니다.)
 */
export function rangeForSpan(lo, hi) {
  const wanted = preferredOctaves();
  if (lo == null || hi == null) return { octaves: wanted, startMidi: preferredStart(wanted) };
  const wantedSpan = wanted * 12;
  if (lo >= STANDARD_START && hi <= STANDARD_START + wantedSpan) {
    return { octaves: wanted, startMidi: STANDARD_START };
  }
  for (const oc of [wanted, 2]) {
    const span = oc * 12;
    if (hi - lo > span) continue;
    let start = 12 * Math.floor(lo / 12);
    if (start + span < hi) start += 12;
    start = Math.max(24, Math.min(96 - span, start));
    if (lo >= start && hi <= start + span) return { octaves: oc, startMidi: start };
  }
  return { octaves: 2, startMidi: STANDARD_START };
}

/** 단계·곡 데이터에서 필요한 음역(lo·hi)을 재귀적으로 찾아냅니다. */
export function noteSpanOf(data, depth = 0) {
  const found = [];
  const NUM_KEYS = ['midi', 'midis', 'target', 'targets', 'notes', 'sequence', 'answerMidi'];
  const walk = (o, d) => {
    if (!o || d > 4) return;
    if (Array.isArray(o)) { o.forEach((v) => walk(v, d + 1)); return; }
    if (typeof o !== 'object') return;
    NUM_KEYS.forEach((k) => {
      const v = o[k];
      if (typeof v === 'number') found.push(v);
      else if (Array.isArray(v)) v.forEach((x) => {
        if (typeof x === 'number') found.push(x);
        else if (x && typeof x === 'object') walk(x, d + 1);
      });
      else if (v && typeof v === 'object') walk(v, d + 1);
    });
    Object.entries(o).forEach(([k, v]) => {
      if (NUM_KEYS.includes(k) || k === 'guardian') return;
      if (v && typeof v === 'object') walk(v, d + 1);
    });
  };
  walk(data, depth);
  const valid = found.filter((n) => Number.isFinite(n) && n >= 24 && n <= 108);
  if (!valid.length) return null;
  return { lo: Math.min(...valid), hi: Math.max(...valid) };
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
  octaveShift = false,
  ariaLabel = '피아노 건반',
} = {}) {
  const el = document.createElement('div');
  el.className = 'kbd-shell';
  const body = document.createElement('div');
  body.className = 'keyboard';
  body.setAttribute('role', 'group');
  body.setAttribute('aria-label', ariaLabel);
  const inner = document.createElement('div');
  inner.className = 'keyboard-inner';
  body.appendChild(inner);

  const keyMap = new Map();
  let style = noteStyle;
  let groups = showGroups;
  let range = { octaves, startMidi };
  let hintMidi = null;
  let keyWidth = 40;
  const pointers = new Map(); // pointerId → midi
  const pointerEls = new Map(); // pointerId → key element
  let mouseDown = false;

  /* 좁은 화면에서 한 옥타브만 보여 줄 때의 − / + 옥타브 이동 줄 */
  let octRow = null;
  let octLabelEl = null;
  function buildOctRow() {
    if (!octaveShift) {
      el.append(body);
      return;
    }
    if (!octRow) {
      octRow = document.createElement('div');
      octRow.className = 'kbd-oct';
      const down = document.createElement('button');
      down.type = 'button';
      down.className = 'ko-btn';
      down.textContent = '−';
      down.setAttribute('aria-label', '한 옥타브 낮게');
      down.addEventListener('click', () => shiftRange(-12));
      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'ko-btn';
      up.textContent = '+';
      up.setAttribute('aria-label', '한 옥타브 높게');
      up.addEventListener('click', () => shiftRange(12));
      octLabelEl = document.createElement('span');
      octLabelEl.className = 'ko-label';
      octRow.append(down, octLabelEl, up);
    }
    if (octRow.parentElement !== el) {
      el.append(octRow, body);
    }
    if (octLabelEl) octLabelEl.textContent = `C${octaveOf(range.startMidi)}`;
  }

  function shiftRange(dir) {
    const next = range.startMidi + dir;
    const span = range.octaves * 12;
    if (next < 36 || next + span > 96) return;
    range = { ...range, startMidi: next };
    build();
  }

  /** 범위 밖의 음을 가리키면 그 옥타브로 따라 이동합니다(좁은 화면 1옥타브). */
  function followTo(midi) {
    if (!octaveShift || midi == null) return false;
    const span = range.octaves * 12;
    if (midi >= range.startMidi && midi <= range.startMidi + span) return false;
    let start = 12 * Math.floor(midi / 12);
    start = Math.max(36, Math.min(96 - span, start));
    if (start === range.startMidi) return false;
    range = { ...range, startMidi: start };
    build();
    return true;
  }

  function build() {
    inner.innerHTML = '';
    keyMap.clear();
    pointers.clear();
    pointerEls.clear();
    buildOctRow();
    const { octaves: oc, startMidi: s } = range;
    const whiteCount = oc * 7 + 1;
    const blackWidth = (100 / whiteCount) * 0.56;
    /* 건반 비율(흰건반 세로/가로 ≈ 4.5)을 지키도록 컨테이너 세로를 잡습니다.
       한 옥타브(8개)를 크게 보여 줄 때 건반이 뚱뚱해지지 않아요. */
    body.style.aspectRatio = `${whiteCount} / 4.5`;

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
    followTo(midi);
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
    const arr = (list || []).filter((m) => m != null);
    if (arr.length) followTo(arr[arr.length - 1]);
    arr.forEach((m) => {
      const k = keyMap.get(m);
      if (k) { k.classList.add('is-hint'); hintSet.add(m); }
    });
    hintMidi = arr.length ? arr[arr.length - 1] : null;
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
