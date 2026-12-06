import { week1 } from './week1.js';
import { week2 } from './week2.js';
import { week3 } from './week3.js';
import { week4 } from './week4.js';
import { week5 } from './week5.js';
import { week6 } from './week6.js';
import { week7 } from './week7.js';
import { week8 } from './week8.js';
import { week9 } from './week9.js';
import { week10 } from './week10.js';
import { week11 } from './week11.js';
import { week12 } from './week12.js';
import { week13 } from './week13.js';
import { week14 } from './week14.js';

export const COURSE = {
  id: 'piano-first-steps',
  title: '피아노 첫걸음',
  weeks: [week1, week2, week3, week4, week5, week6, week7, week8, week9, week10, week11, week12, week13, week14],
};

/** 주차와 상관없이 모든 날을 순서대로 */
export function allDays(course) {
  const out = [];
  course.weeks.forEach((w, wi) => {
    w.days.forEach((d) => out.push({ week: w, wi, day: d }));
  });
  return out;
}

export function findDay(course, dayId) {
  for (let wi = 0; wi < course.weeks.length; wi++) {
    const w = course.weeks[wi];
    const d = w.days.find((x) => x.id === dayId);
    if (d) return { week: w, wi, day: d };
  }
  return null;
}

/** 이 날 다음 날 (주차를 넘어가도 이어짐). 마지막 날이면 null */
export function nextAfter(course, dayId) {
  const list = allDays(course);
  const i = list.findIndex((x) => x.day.id === dayId);
  if (i < 0 || i >= list.length - 1) return null;
  return list[i + 1];
}

/** 같은 주차에서 이 날 다음 날. 주차의 마지막 날이면 null */
export function nextInWeek(course, dayId) {
  const found = findDay(course, dayId);
  if (!found) return null;
  const days = found.week.days;
  const i = days.findIndex((d) => d.id === dayId);
  if (i < 0 || i >= days.length - 1) return null;
  return { week: found.week, wi: found.wi, day: days[i + 1] };
}

export function weekOf(course, weekId) {
  return course.weeks.find((w) => w.id === weekId) || course.weeks[0];
}
