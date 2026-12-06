/* ============================================================
   repertoire.js — 주차별 짧은 레퍼토리 (모두 Public Domain)
   5주차부터는 이미 아는 유명한 곡을 한 주에 하나씩, 여러 날에 걸쳐 반복합니다.
   notes: [{ midi|midis, beats, at, hand:'r'|'l' }]
   ============================================================ */

const n = (midi, beats, at, hand = 'r') => ({ midi, beats, at, hand });
const chord = (midis, beats, at, hand = 'l') => ({ midis, beats, at, hand });

/* 순차 멜로디를 박 위치와 함께 펼칩니다. */
function line(list, { start = 0, hand = 'r' } = {}) {
  let at = start;
  return list.map(([midi, beats]) => {
    const ev = { midi, beats, at, hand };
    at += beats;
    return ev;
  });
}

/* ---------- 5주차 · 메리에게는 어린 양이 (왼손 낮은 음역) ---------- */
const MARY = line([
  [52, 1], [50, 1], [48, 1], [50, 1],
  [52, 1], [52, 1], [52, 2],
  [50, 1], [50, 1], [50, 2],
  [52, 1], [55, 1], [55, 2],
], { hand: 'l' });

/* ---------- 6주차 · 작은 별 (양손) ---------- */
const TWINKLE_RH = line([
  [60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2],
  [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2],
]);
const TWINKLE_LH = [chord([48], 4, 0), chord([53], 4, 4), chord([53], 4, 8), chord([55], 4, 12)];

/* ---------- 7주차 · 나비야 (양손) ---------- */
const NABI_RH = line([
  [67, 1], [64, 1], [64, 2],
  [65, 1], [62, 1], [62, 2],
  [60, 1], [62, 1], [64, 1], [65, 1],
  [67, 1], [67, 1], [67, 2],
]);
const NABI_LH = [chord([48], 4, 0), chord([53], 4, 4), chord([48], 4, 8), chord([55], 4, 12)];

/* ---------- 8주차 · 어메이징 그레이스 (3/4) ---------- */
const AMAZING = line([
  [60, 1], [65, 2],
  [69, 1], [65, 1], [69, 1],
  [71, 3],
  [65, 1], [62, 2],
  [60, 1], [65, 2],
  [69, 1], [65, 1], [69, 1],
  [71, 3],
], { hand: 'r' });
const AMAZING_LH = [chord([48], 3, 0), chord([53], 3, 3), chord([48], 3, 6), chord([55], 3, 9), chord([48], 3, 12), chord([53], 3, 15), chord([48], 3, 18), chord([55], 3, 21)];

/* ---------- 9주차 · 환희의 송가 (음계) ---------- */
const ODE = line([
  [64, 1], [64, 1], [65, 1], [67, 1],
  [67, 1], [65, 1], [64, 1], [62, 1],
  [60, 1], [60, 1], [62, 1], [64, 1],
  [64, 1.5], [62, 0.5], [62, 2],
]);

/* ---------- 10주차 · 런던 브리지 (화음) ---------- */
const LONDON_RH = line([
  [67, 1], [69, 1], [67, 1], [65, 1],
  [64, 1], [65, 1], [67, 2],
  [62, 1], [64, 1], [65, 1],
  [64, 1], [65, 1], [67, 2],
]);
const LONDON_LH = [
  chord([48], 2, 0), chord([55], 2, 2), chord([48], 2, 4), chord([55], 2, 6),
  chord([48], 2, 8), chord([55], 2, 10), chord([48], 2, 12), chord([55], 2, 14),
];

/* ---------- 11주차 · 징글벨 (근음 반주) ---------- */
const JINGLE_RH = line([
  [64, 1], [64, 1], [64, 2],
  [64, 1], [64, 1], [64, 2],
  [64, 1], [67, 1], [60, 1], [62, 1],
  [64, 2], [64, 1], [64, 1],
  [64, 1], [64, 1], [64, 2],
  [64, 1], [64, 1], [64, 2],
  [64, 1], [67, 1], [60, 1], [62, 1],
  [64, 2], [64, 2],
]);
const JINGLE_LH = [chord([48], 4, 0), chord([48], 4, 4), chord([48], 4, 8), chord([48], 4, 12), chord([53], 4, 16), chord([48], 4, 20), chord([55], 4, 24), chord([48], 4, 28)];

/* ---------- 12주차 · 브람스 자장가 (3/4, 표현) ---------- */
const BRAHMS = line([
  [64, 1], [64, 1], [67, 2],
  [64, 1], [64, 1], [67, 2],
  [64, 1], [67, 1], [72, 1], [71, 1], [69, 1], [67, 1],
  [64, 1], [62, 1], [60, 2],
], { hand: 'r' });
const BRAHMS_LH = [chord([48], 3, 0), chord([48], 3, 3), chord([48], 3, 6), chord([53], 3, 9), chord([55], 3, 12), chord([48], 3, 15)];

/* ---------- 13주차 · 바흐 미뉴엣 G장조 (도입부) ---------- */
const MINUET_RH = line([
  [62, 1], [67, 1], [69, 1],
  [71, 1], [72, 1], [71, 1],
  [69, 1], [67, 1], [62, 1],
  [67, 2], [67, 1],
], { hand: 'r' });
const MINUET_LH = [chord([55], 3, 0), chord([62], 3, 3), chord([55], 3, 6), chord([50], 3, 9)];

/* ---------- 14주차 · 환희의 송가 양손 (졸업 연주) ---------- */
const ODE_RH = line([
  [64, 1], [64, 1], [65, 1], [67, 1],
  [67, 1], [65, 1], [64, 1], [62, 1],
  [60, 1], [60, 1], [62, 1], [64, 1],
  [64, 1.5], [62, 0.5], [62, 2],
], { hand: 'r' });
const ODE_LH = [chord([48], 4, 0), chord([53], 4, 4), chord([48], 4, 8), chord([55], 4, 12)];


/* ---------- 1~4주차 (기존 레퍼토리 유지) ---------- */
const BIHANGI = line([
  [64, 1], [62, 1], [60, 1], [62, 1],
  [64, 1], [64, 1], [64, 2],
  [62, 1], [62, 1], [62, 2],
  [64, 1], [67, 1], [67, 2],
]);
const NABIYA = line([
  [67, 1], [64, 1], [64, 2],
  [65, 1], [62, 1], [62, 2],
  [60, 1], [62, 1], [64, 1], [65, 1],
  [67, 1], [67, 1], [67, 2],
]);
const JAGEUN_RHYTHM = line([
  [60, 1], [60, 1], [60, 1], [60, 1], [60, 1], [60, 1], [60, 2],
  [60, 1], [60, 1], [60, 1], [60, 1], [60, 1], [60, 1], [60, 2],
]);

const merge = (...tracks) => tracks.flat().sort((a, b) => a.at - b.at || (a.hand === 'l' ? 1 : -1));

export const REPERTOIRE = [
  {
    week: 1,
    title: '비행기',
    subtitle: '미·레·도·솔로 만든 노래',
    kind: 'keyboard', meter: 4, tempo: 84,
    notes: BIHANGI,
    phraseLabels: ['미레도레', '미미미', '레레레', '미솔솔'],
    solfege: '미레도레 미미미 · 레레레 · 미솔솔',
    tip: '미·레·도·솔 네 음만 써요. 처음에는 한 마디씩 천천히 연주해 보세요.',
    focus: '도~솔 네 음',
  },
  {
    week: 2,
    title: '나비야',
    subtitle: '솔·미·파·레·도로 만든 독일 민요',
    kind: 'keyboard', meter: 4, tempo: 84,
    notes: NABIYA,
    phraseLabels: ['솔미미', '파레레', '도레미파', '솔솔솔'],
    solfege: '솔미미 파레레 · 도레미파 솔솔솔',
    tip: '도~솔 안에서 움직여요. 두 번째 마디는 첫 마디보다 조금 낮게 시작해요.',
    focus: '음의 위치와 순차',
  },
  {
    week: 3,
    title: '나비야 (오선 악보)',
    subtitle: 'C4~G4 오선 악보로 보며 치기',
    kind: 'staff', clef: 'treble', meter: 4, tempo: 76,
    notes: NABIYA,
    phraseLabels: ['1마디', '2마디', '3마디', '4마디'],
    solfege: '솔미미 파레레 · 도레미파 솔솔솔',
    tip: '오선의 음표를 하나씩 건반에서 찾아보세요. 첫 음은 솔, 마지막 음은 솔이에요.',
    focus: '높은음자리표 읽기',
  },
  {
    week: 4,
    title: '작은 별 (리듬)',
    subtitle: '4/4박자 · 2분음표와 4분음표 리듬',
    kind: 'rhythm', meter: 4, tempo: 76,
    notes: JAGEUN_RHYTHM,
    phraseLabels: ['1마디', '2마디', '3마디', '4마디'],
    solfege: '도 하나로 리듬만 연주해요 · 4분음표와 2분음표',
    tip: '한 음(도)으로 리듬만 연주해요. 2분음표는 두 박을 꾹, 4분음표는 한 박씩 또박또박.',
    focus: '리듬 읽기',
  },
  {
    week: 5,
    title: '메리에게는 어린 양이',
    subtitle: '왼손 낮은 도~솔로 만든 동요',
    kind: 'staff', clef: 'bass', meter: 4, tempo: 84,
    notes: MARY,
    phraseLabels: ['미레도레', '미미미', '레레레', '미솔솔'],
    solfege: '미레도레 · 미미미 · 레레레 · 미솔솔 (왼손)',
    tip: '왼손만으로 연주해요. C3(낮은 도)부터 G3(솔)까지만 움직여요.',
    focus: '낮은음자리표와 왼손 C3~G3',
  },
  {
    week: 6,
    title: '작은 별',
    subtitle: '오른손 멜로디 + 왼손 낮은 도 (양손)',
    kind: 'grand', meter: 4, tempo: 80,
    notes: merge(TWINKLE_RH, TWINKLE_LH),
    phraseLabels: ['도도솔솔', '라라솔', '파파미미', '레레도'],
    solfege: '도도솔솔 라라솔 · 파파미미 레레도',
    tip: '왼손은 마디마다 낮은 음 하나만 눌러요. 오른손 멜로디가 노래해요.',
    focus: '양손 함께, 왼손 마디 첫 박',
  },
  {
    week: 7,
    title: '나비야',
    subtitle: '오른손 멜로디 + 왼손 근음 (양손)',
    kind: 'grand', meter: 4, tempo: 84,
    notes: merge(NABI_RH, NABI_LH),
    phraseLabels: ['솔미미', '파레레', '도레미파', '솔솔솔'],
    solfege: '솔미미 파레레 · 도레미파 솔솔솔',
    tip: '도~솔 안에서 움직여요. 왼손은 마디 첫 박에 한 번씩.',
    focus: '도약과 순차, 양손 역할',
  },
  {
    week: 8,
    title: '어메이징 그레이스',
    subtitle: '3/4박자 · 검은 건반을 곁들여도 좋은 곡',
    kind: 'staff', clef: 'treble', meter: 3, tempo: 72,
    notes: merge(AMAZING, AMAZING_LH),
    phraseLabels: ['도 파', '라 파 라', '솔', '파 레'],
    solfege: '도—파 · 라파라 · 솔—— · 파레',
    tip: '3박자 곡이에요. 셋을 세며 천천히. 검은 건반으로 살짝 장식해도 좋아요.',
    focus: '3/4박자와 긴 음',
  },
  {
    week: 9,
    title: '환희의 송가',
    subtitle: '베토벤 · C장조 음계로 만든 멜로디',
    kind: 'staff', clef: 'treble', meter: 4, tempo: 80,
    notes: ODE,
    phraseLabels: ['미미파솔', '솔파미레', '도도레미', '미레레'],
    solfege: '미미파솔 솔파미레 · 도도레미 미레레',
    tip: '음계의 순서를 따라가요. 미-파처럼 반음으로 붙는 곳을 잘 들어 보세요.',
    focus: 'C장조 음계의 순서와 반음',
  },
  {
    week: 10,
    title: '런던 브리지',
    subtitle: 'C·G 화음으로 반주하는 곡',
    kind: 'grand', meter: 4, tempo: 80,
    notes: merge(LONDON_RH, LONDON_LH),
    phraseLabels: ['솔라솔파', '미파솔', '레미파', '미파솔'],
    solfege: '솔라솔파 미파솔 · 레미파 미파솔',
    tip: '왼손은 도와 솔을 오가며 화음의 바탕을 만들어요. 오른손은 그 위에서 노래해요.',
    focus: '화음의 바탕과 멜로디',
  },
  {
    week: 11,
    title: '징글벨',
    subtitle: '왼손 근음 반주가 있는 곡',
    kind: 'grand', meter: 4, tempo: 88,
    notes: merge(JINGLE_RH, JINGLE_LH),
    phraseLabels: ['미미미', '미미미', '미솔도레', '미'],
    solfege: '미미미 · 미미미 · 미솔도레 · 미—',
    tip: '왼손은 마디 첫 박에 근음 하나. 오른손 멜로디가 경쾌하게 움직여요.',
    focus: '근음 반주와 멜로디',
  },
  {
    week: 12,
    title: '브람스 자장가',
    subtitle: '3/4박자 · 부드럽게 이어 연주하기',
    kind: 'grand', meter: 3, tempo: 66,
    notes: merge(BRAHMS, BRAHMS_LH),
    phraseLabels: ['미미솔', '미미솔', '미솔도시라', '미레도'],
    solfege: '미미솔 · 미미솔 · 미솔도시라 · 미레도',
    tip: '레가토로 부드럽게 이어요. 마지막 음은 조금 약하게 여며 주세요.',
    focus: '레가토와 강약',
  },
  {
    week: 13,
    title: '바흐 미뉴엣 G장조 (도입부)',
    subtitle: '큰보표로 읽는 첫 번째 클래식',
    kind: 'grand', meter: 3, tempo: 76,
    notes: merge(MINUET_RH, MINUET_LH),
    phraseLabels: ['레솔라', '시도시', '라솔레', '솔'],
    solfege: '레솔라 · 시도시 · 라솔레 · 솔',
    tip: '위 단은 오른손, 아래 단은 왼손이에요. 첫 음과 마지막 음을 먼저 찾아보세요.',
    focus: '양손 악보 읽기와 곡의 구조',
  },
  {
    week: 14,
    title: '환희의 송가 (양손)',
    subtitle: '졸업 연주회 · 양손으로 완성하는 곡',
    kind: 'grand', meter: 4, tempo: 76,
    notes: merge(ODE_RH, ODE_LH),
    phraseLabels: ['미미파솔', '솔파미레', '도도레미', '미레레'],
    solfege: '미미파솔 솔파미레 · 도도레미 미레레',
    tip: '9주차에 배운 멜로디를 양손으로 완성해요. 왼손 근음이 곡을 받쳐 줘요.',
    focus: '양손 연주와 졸업 연주',
  },
];

export const repertoireForWeek = (weekNumber) => REPERTOIRE.find((r) => r.week === weekNumber) || REPERTOIRE[0];

/** 곡의 절대 박 위치 이벤트 */
export function songEvents(song) {
  return song.notes.map((note) => {
    const beats = note.beats || 1;
    return {
      at: note.at || 0,
      beats,
      midi: note.midi,
      midis: note.midis,
      hand: note.hand || 'r',
      valueId: beats >= 4 ? 'whole' : beats >= 2 ? 'half' : beats <= 0.5 ? 'eighth' : 'quarter',
      measure: Math.floor((note.at || 0) / (song.meter || 4)),
    };
  }).sort((a, b) => a.at - b.at);
}

export const songTotalBeats = (song) => Math.max(...(song.notes || []).map((n) => (n.at || 0) + (n.beats || 1)), 0);

/** 마디별로 나눈 음들 (쉼표 없이 onset 기준) */
export function songMeasures(song) {
  const meter = song.meter || 4;
  const total = Math.ceil(songTotalBeats(song) / meter);
  const out = Array.from({ length: Math.max(1, total) }, () => []);
  (song.notes || []).forEach((note) => {
    const mi = Math.floor((note.at || 0) / meter);
    if (out[mi]) out[mi].push(note);
  });
  return out;
}
