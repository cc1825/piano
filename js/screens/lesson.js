/* ============================================================
   screens/lesson.js — 오늘의 수업 (7단계 진행)
   2주차(allowSkip)는 이해 확인을 건너뛰어도 다음 단계·수업으로 갈 수 있어요.
   ============================================================ */

import { h, ICON } from '../ui.js';
import { findDay, nextAfter, nextInWeek } from '../curriculum/index.js';
import { mountStep } from '../activities.js';
import { celebrate } from '../overlay.js';

export function renderLesson(root, ctx, dayId, startStep = null) {
  const found = findDay(ctx.course, dayId);
  if (!found) { ctx.go('home'); return; }
  const { day, week } = found;
  const store = ctx.store;
  const total = day.steps.length;
  const skipOk = !!week.allowSkip;

  store.startDay(day.id);

  const p0 = store.dayState(day.id);
  let stepIndex = startStep;
  if (stepIndex == null) {
    if (p0.completedAt) stepIndex = 0;
    else {
      let i = 0;
      while (i < total && p0.stepsDone.includes(i)) i++;
      stepIndex = Math.min(i, total - 1);
    }
  }
  stepIndex = Math.max(0, Math.min(total - 1, stepIndex));

  document.body.classList.add('in-lesson');
  root.innerHTML = '';

  const head = h('div', { class: 'lesson-head' });
  const body = h('div', { class: 'lesson-body' });
  const foot = h('div', { class: 'lesson-foot' });
  const footInner = h('div', { class: 'lesson-foot-inner' });
  foot.append(footInner);
  root.append(head, body);
  document.body.append(foot);

  const prevBtn = h('button', { class: 'btn prev', type: 'button' }, '이전');
  const nextBtn = h('button', { class: 'btn primary', type: 'button' }, '다음');
  footInner.append(prevBtn, nextBtn);

  let controller = null;

  function cleanup() {
    if (controller && controller.destroy) {
      try { controller.destroy(); } catch (e) { /* 무시 */ }
    }
    controller = null;
  }

  function refresh() {
    const ready = controller && controller.isReady ? controller.isReady() : true;
    const last = stepIndex === day.steps.length - 1;
    nextBtn.disabled = skipOk ? false : !ready;
    nextBtn.setAttribute('aria-disabled', skipOk ? 'false' : (ready ? 'false' : 'true'));
    nextBtn.classList.toggle('is-skip', skipOk && !ready);
    nextBtn.textContent = last ? '오늘 수업 마치기' : (skipOk && !ready ? '건너뛰고 다음' : '다음');
  }

  function renderStep() {
    cleanup();
    const step = day.steps[stepIndex];
    store.setCurrentStep(day.id, stepIndex);

    head.innerHTML = '';
    head.append(h('div', { class: 'lesson-topline' },
      h('span', { class: 'lesson-daylabel', text: `${week.number}주차 · DAY ${day.number} · ${day.title}` }),
      h('span', { class: 'lesson-stepcount' },
        h('b', { text: String(stepIndex + 1) }), h('span', { text: ` / ${total}` })
      )
    ));
    head.append(h('div', { class: 'lesson-progress' },
      h('i', { style: { width: Math.round(((stepIndex + 1) / total) * 100) + '%' } })
    ));
    head.append(h('div', { style: { marginTop: '16px' } }, h('span', { class: 'step-kicker', text: step.kicker || `단계 ${stepIndex + 1}` })));
    head.append(h('h1', { class: 'lesson-title', text: step.title }));
    if (step.lead) head.append(h('p', { class: 'lesson-lead', text: step.lead }));

    body.innerHTML = '';
    const actx = {
      store,
      course: ctx.course,
      go: ctx.go,
      openSong: ctx.openSong,
      day,
      week,
      stepIndex,
      settings: store.settings,
      onProgress: refresh,
      step,
    };
    controller = mountStep(step, actx);
    if (controller && typeof controller.setProgress === 'function') controller.setProgress(refresh);
    body.append(controller.el);

    prevBtn.disabled = stepIndex === 0;
    nextBtn.innerHTML = '';
    nextBtn.classList.toggle('slate', stepIndex === total - 1);
    refresh();
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  function next() {
    if (nextBtn.disabled) return;
    if (controller && controller.beforeNext) {
      try { controller.beforeNext(); } catch (e) { /* 무시 */ }
    }
    store.markStepDone(day.id, stepIndex);

    if (stepIndex >= total - 1) {
      store.completeDay(day.id, total);
      store.award(day.badge);
      cleanup();
      const isWeekEnd = !nextInWeek(ctx.course, day.id);
      const nextUp = nextAfter(ctx.course, day.id);
      const actions = [
        { label: '홈으로', icon: 'check', onClick: () => ctx.go('home') },
      ];
      if (nextUp) {
        actions.push({
          label: `Day ${nextUp.day.number} ${isWeekEnd ? '시작하기' : '미리 보기'}`,
          onClick: () => ctx.openLesson(nextUp.day.id),
        });
      } else {
        actions.push({ label: '학습 기록 보기', onClick: () => ctx.go('record') });
      }
      celebrate({
        icon: day.badge.icon,
        title: isWeekEnd ? `${week.number}주차를 모두 마쳤어요!` : `Day ${day.number} 완료!`,
        lines: isWeekEnd
          ? [`${day.badge.title} 배지를 받았어요.`, day.steps[total - 1].next || '다음 시간에 또 만나요.']
          : [`${day.badge.title} 배지를 받았어요.`, day.steps[total - 1].next || '다음 시간에 또 만나요.'],
        actions,
      });
      document.body.classList.remove('in-lesson');
      return;
    }

    stepIndex++;
    renderStep();
  }

  prevBtn.addEventListener('click', () => {
    if (stepIndex === 0) return;
    stepIndex--;
    renderStep();
  });
  nextBtn.addEventListener('click', next);

  renderStep();

  return () => {
    cleanup();
    if (foot.parentNode) foot.parentNode.removeChild(foot);
    document.body.classList.remove('in-lesson');
  };
}
