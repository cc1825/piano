/* ============================================================
   repertoire.js — 주차별 짧은 레퍼토리 (Public Domain)
   1주차 비행기 · 2주차 나비야 · 3주차 나비야(오선) · 4주차 작은 별(리듬)
   여러 날에 걸쳐 반복 연주하는 2~4마디 연습곡입니다.
   ============================================================ */

const n = (midi, beats) => ({ midi, beats });

/* 비행기: 미레도레 미미미 / 레레레 / 미솔솔 (도·레·미·솔) */
const BIHANGI = [
  n(64, 1), n(62, 1), n(60, 1), n(62, 1),
  n(64, 1), n(64, 1), n(64, 2),
  n(62, 1), n(62, 1), n(62, 2),
  n(64, 1), n(67, 1), n(67, 2),
];

/* 나비야 (19세기 독일 민요): 솔미미 파레레 / 도레미파 솔솔솔 */
const NABIYA = [
  n(67, 1), n(64, 1), n(64, 2),
  n(65, 1), n(62, 1), n(62, 2),
  n(60, 1), n(62, 1), n(64, 1), n(65, 1),
  n(67, 1), n(67, 1), n(67, 2),
];

/* 작은 별 (프랑스 민요): 리듬 버전 — 도 한 음으로 4/4, 2분·4분음표 */
const JAGEUN_BYEOL = [
  n(60, 1), n(60, 1), n(60, 1), n(60, 1), n(60, 1), n(60, 1), n(60, 2),
  n(60, 1), n(60, 1), n(60, 1), n(60, 1), n(60, 1), n(60, 1), n(60, 2),
];

export const REPERTOIRE = [
  {
    week: 1,
    title: '비행기',
    subtitle: '미·레·도·솔로 만든 노래',
    kind: 'keyboard',
    tempo: 84,
    notes: BIHANGI,
    phraseLabels: ['미레도레', '미미미', '레레레', '미솔솔'],
    solfege: '미레도레 미미미 · 레레레 · 미솔솔',
    tip: '미·레·도·솔 네 음만 써요. 처음에는 한 마디씩 천천히 연주해 보세요.',
  },
  {
    week: 2,
    title: '나비야',
    subtitle: '솔·미·파·레·도로 만든 독일 민요',
    kind: 'keyboard',
    tempo: 84,
    notes: NABIYA,
    phraseLabels: ['솔미미', '파레레', '도레미파', '솔솔솔'],
    solfege: '솔미미 파레레 · 도레미파 솔솔솔',
    tip: '도~솔 안에서 움직여요. 두 번째 마디는 첫 마디보다 조금 낮게 시작해요.',
  },
  {
    week: 3,
    title: '나비야 (오선 악보)',
    subtitle: 'C4~G4 오선 악보로 보며 치기',
    kind: 'staff',
    tempo: 76,
    notes: NABIYA,
    phraseLabels: ['1마디', '2마디', '3마디', '4마디'],
    solfege: '솔미미 파레레 · 도레미파 솔솔솔',
    tip: '오선의 음표를 하나씩 건반에서 찾아보세요. 첫 음은 솔, 마지막 음은 솔이에요.',
  },
  {
    week: 4,
    title: '작은 별 (리듬)',
    subtitle: '4/4박자 · 2분음표와 4분음표 리듬',
    kind: 'rhythm',
    tempo: 76,
    notes: JAGEUN_BYEOL,
    phraseLabels: ['1마디', '2마디', '3마디', '4마디'],
    solfege: '도 하나로 리듬만 연주해요 · 4분음표와 2분음표',
    tip: '한 음(도)으로 리듬만 연주해요. 2분음표는 두 박을 꾹, 4분음표는 한 박씩 또박또박.',
  },
];

export const repertoireForWeek = (weekNumber) => REPERTOIRE.find((r) => r.week === weekNumber) || REPERTOIRE[0];

/** 곡의 절대 박 위치 이벤트 */
export function songEvents(song) {
  let at = 0;
  return song.notes.map((note) => {
    const ev = {
      at, beats: note.beats, midi: note.midi,
      valueId: note.beats >= 4 ? 'whole' : note.beats >= 2 ? 'half' : note.beats <= 0.5 ? 'eighth' : 'quarter',
      measure: Math.floor(at / 4),
    };
    at += note.beats;
    return ev;
  });
}

export const songTotalBeats = (song) => song.notes.reduce((s, n) => s + n.beats, 0);

/** 마디(4박)별로 나눈 음들 */
export function songMeasures(song) {
  const out = [];
  let cur = [];
  let beat = 0;
  song.notes.forEach((note) => {
    cur.push(note);
    beat += note.beats;
    if (beat % 4 === 0) { out.push(cur); cur = []; }
  });
  if (cur.length) out.push(cur);
  return out;
}
