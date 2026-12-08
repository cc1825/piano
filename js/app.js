/* ============================================================
   app.js — 앱 셸, 탭 이동, 오디오 초기화
   ============================================================ */

import { store } from './store.js';
import { audio, TIMBRES } from './audio.js';
import { COURSE, findDay } from './curriculum/index.js';
import { renderHome } from './screens/home.js';
import { renderLesson } from './screens/lesson.js';
import { renderExplore } from './screens/explore.js';
import { renderRecord } from './screens/record.js';
import { renderSong } from './screens/song.js';
import { bindOverlayDismiss } from './overlay.js';

const view = document.getElementById('view');
const tabbar = document.getElementById('tabbar');
const weekBadge = document.getElementById('weekBadge');
const brandBtn = document.getElementById('brandBtn');
const timbreSelect = document.getElementById('timbreSelect');

/* ---------- 음색 선택 (기본: 실제 그랜드 피아노) ---------- */
function initTimbre() {
  if (!timbreSelect) return;
  const saved = store.settings.timbre || 'grand';
  const current = TIMBRES.some((t) => t.id === saved) ? saved : 'grand';
  timbreSelect.innerHTML = '';
  TIMBRES.forEach((t) => {
    const o = document.createElement('option');
    o.value = t.id;
    o.textContent = t.label;
    o.title = t.desc;
    timbreSelect.append(o);
  });
  timbreSelect.value = current;
  audio.setTimbre(current);
  timbreSelect.addEventListener('change', () => {
    const id = timbreSelect.value;
    audio.setTimbre(id);
    store.setSetting('timbre', id);
    audio.ensureSamples();
  });
}
initTimbre();

let cleanup = null;
const state = {
  screen: 'home',
  dayId: null,
  songWeek: 1,
  songReturn: null,   // 수업에서 연습곡으로 들어왔을 때 돌아갈 곳 {dayId, step}
  weekIndex: Math.max(0, Math.min(COURSE.weeks.length - 1, Number(store.settings.weekIndex) || 0)),
};

const currentWeek = () => COURSE.weeks[Math.max(0, Math.min(COURSE.weeks.length - 1, state.weekIndex))];

const ctx = {
  store,
  course: COURSE,
  go,
  openLesson,
  openSong: (weekNumber, opts = {}) => {
    state.songWeek = weekNumber || currentWeek().number;
    state.songReturn = opts && opts.from === 'lesson'
      ? { dayId: opts.dayId || state.dayId, step: opts.step == null ? null : opts.step }
      : null;
    render('song', { reset: true });
  },
  getSongReturn: () => state.songReturn,
  getWeekIndex: () => state.weekIndex,
  setWeek: (i) => {
    state.weekIndex = Math.max(0, Math.min(COURSE.weeks.length - 1, i));
    store.setSetting('weekIndex', state.weekIndex);
    updateBadge();
  },
};

function setTab(tab) {
  state.screen = tab;
  tabbar.querySelectorAll('.tab').forEach((b) => {
    b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false');
  });
}

function clearCleanup() {
  if (typeof cleanup === 'function') {
    try { cleanup(); } catch (e) { /* 무시 */ }
  }
  cleanup = null;
  document.body.classList.remove('in-lesson');
}

function updateBadge() {
  const week = currentWeek();
  const done = store.completedCount(week);
  weekBadge.textContent = `${week.number}주차 · ${done}/${week.days.length}`;
}

function render(tab, opts = {}) {
  clearCleanup();
  setTab(tab);
  updateBadge();
  view.innerHTML = '';
  view.classList.toggle('is-song', tab === 'song');
  window.scrollTo(0, 0);

  if (tab === 'home') {
    cleanup = null;
    renderHome(view, ctx);
  } else if (tab === 'lesson') {
    const week = currentWeek();
    const d = store.dayInProgress(week) || store.nextDay(week) || week.days[week.days.length - 1];
    const dayId = opts.dayId || (state.dayId && !opts.reset ? state.dayId : d.id);
    state.dayId = dayId;
    cleanup = renderLesson(view, ctx, dayId, opts.step ?? null);
  } else if (tab === 'explore') {
    cleanup = renderExplore(view, ctx);
  } else if (tab === 'record') {
    cleanup = renderRecord(view, ctx);
  } else if (tab === 'song') {
    cleanup = renderSong(view, ctx, state.songWeek);
  }
}

function go(tab) {
  render(tab, { reset: true });
}

function selectWeekOf(dayId) {
  const found = findDay(COURSE, dayId);
  if (found && found.wi !== state.weekIndex) {
    state.weekIndex = found.wi;
    store.setSetting('weekIndex', found.wi);
  }
}

function openLesson(dayId, step = null) {
  selectWeekOf(dayId);
  state.dayId = dayId;
  state.songReturn = null;
  render('lesson', { dayId, step, reset: true });
}

tabbar.addEventListener('click', (e) => {
  const btn = e.target.closest('.tab');
  if (!btn) return;
  const tab = btn.dataset.tab;
  if (tab === 'lesson') {
    // 진행 중인 수업이 있으면 이어서, 없으면 다음 날
    state.dayId = null;
    render('lesson', { reset: true });
  } else {
    go(tab);
  }
});

brandBtn.addEventListener('click', () => go('home'));

/* 오디오: 첫 사용자 조작에서 잠금 해제 (iOS Safari) */
const unlockAudio = () => { audio.unlock(); };
document.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
document.addEventListener('keydown', unlockAudio, { capture: true });
document.addEventListener('touchend', unlockAudio, { capture: true, passive: true });

/* 화면을 떠나면 소리 정지 */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) audio.stopAll();
});

/* ---------- PWA: 홈 화면 설치 · 오프라인 실행 ---------- */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(new URL('../sw.js', import.meta.url), { scope: './' })
      .catch(() => { /* 등록 실패해도 앱은 그대로 동작합니다 */ });
  });
}

bindOverlayDismiss();
render('home');

/* 검증용 (앱 동작에는 영향 없음) */
window.__PIANO__ = {
  store, audio, course: COURSE, state, go, openLesson,
  openSong: ctx.openSong, setWeek: ctx.setWeek,
  get cleanup() { return cleanup; },
};
