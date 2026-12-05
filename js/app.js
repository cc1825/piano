/* ============================================================
   app.js — 앱 셸, 탭 이동, 오디오 초기화
   ============================================================ */

import { store } from './store.js';
import { audio } from './audio.js';
import { COURSE } from './curriculum/index.js';
import { renderHome } from './screens/home.js';
import { renderLesson } from './screens/lesson.js';
import { renderExplore } from './screens/explore.js';
import { renderRecord } from './screens/record.js';
import { bindOverlayDismiss } from './overlay.js';

const view = document.getElementById('view');
const tabbar = document.getElementById('tabbar');
const weekBadge = document.getElementById('weekBadge');
const brandBtn = document.getElementById('brandBtn');

const week = COURSE.weeks[0];
let cleanup = null;
const state = { screen: 'home', dayId: null };

const ctx = {
  store,
  course: COURSE,
  go,
  openLesson,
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
  const done = store.completedCount(week);
  weekBadge.textContent = `${week.number}주차 · ${done}/${week.days.length}`;
}

function render(tab, opts = {}) {
  clearCleanup();
  setTab(tab);
  updateBadge();
  view.innerHTML = '';
  window.scrollTo(0, 0);

  if (tab === 'home') {
    cleanup = null;
    renderHome(view, ctx);
  } else if (tab === 'lesson') {
    const d = store.dayInProgress(week) || store.nextDay(week) || week.days[week.days.length - 1];
    const dayId = opts.dayId || (state.dayId && !opts.reset ? state.dayId : d.id);
    state.dayId = dayId;
    cleanup = renderLesson(view, ctx, dayId, opts.step ?? null);
  } else if (tab === 'explore') {
    cleanup = renderExplore(view, ctx);
  } else if (tab === 'record') {
    cleanup = renderRecord(view, ctx);
  }
}

function go(tab) {
  render(tab, { reset: true });
}

function openLesson(dayId, step = null) {
  state.dayId = dayId;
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

bindOverlayDismiss();
render('home');

/* 검증용 (앱 동작에는 영향 없음) */
window.__PIANO__ = { store, audio, course: COURSE, state, go, openLesson };
