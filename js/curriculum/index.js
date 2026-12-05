import { week1, week2Preview } from './week1.js';

export const COURSE = {
  id: 'piano-first-steps',
  title: '피아노 첫걸음',
  weeks: [week1],
  upcoming: week2Preview,
};

export function findDay(course, dayId) {
  for (const w of course.weeks) {
    const d = w.days.find((x) => x.id === dayId);
    if (d) return { week: w, day: d };
  }
  return null;
}

export function weekOf(course, weekId) {
  return course.weeks.find((w) => w.id === weekId) || course.weeks[0];
}
