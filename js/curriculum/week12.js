/* ============================================================
   curriculum/week12.js — Day 78~84
   음악적 표현
   ============================================================ */

import { makeWeek } from './builder.js';

const n = (midi, beats = 1) => ({ midi, beats });
const melody = [64, 65, 67, 69];

export const week12 = makeWeek({
  id: 'w12', number: 12,
  title: '음악적 표현',
  subtitle: '강약, 빠르기, 이어짐과 끊김, 프레이즈',
  intro: '같은 음과 멜로디도 어떻게 연주하느냐에 따라 다르게 들려요. 표현 기호를 외우기보다 실제 소리의 차이를 먼저 경험해요.',
  allowSkip: true,
  days: [
    {
      number: 78, title: '강하게와 약하게', summary: '강약 · 다이내믹',
      goal: '같은 음을 강하게·약하게 연주하는 차이를 경험해요.',
      concepts: ['강약', '다이내믹'],
      badge: { id: 'ach-w12-d78', icon: '🔊', title: '강약 친구' },
      introTitle: '소리의 크기를 바꿔보기',
      lead: '같은 건반도 누르는 힘을 조절하면 소리의 크기가 달라질 수 있어.',
      bullets: ['강한 소리와 약한 소리 비교하기', '한 음을 강하게·약하게 연주하기', '한 마디는 약하게, 다음 마디는 강하게'],
      guardian: { intro: '손에 힘을 과도하게 주지 않고 조절합니다.' },
      listen: {
        title: '크게, 작게',
        lead: '같은 멜로디를 크게와 작게 연주해요.',
        items: [
          { label: '강하게', desc: '소리가 크게', tone: 'high', bpm: 78, notes: melody.map((m) => ({ midi: m, beats: 1, vel: 0.95 })) },
          { label: '약하게', desc: '소리가 작게', tone: 'low', bpm: 78, notes: melody.map((m) => ({ midi: m, beats: 1, vel: 0.35 })) },
        ],
        guardian: '두 소리의 크기 차이를 말하게 해 주세요.',
      },
      concept: {
        title: '누르는 힘의 차이',
        visual: 'expression',
        paragraphs: [
          '강약은 소리의 크기예요. 같은 음도 더 세게, 더 약하게 연주할 수 있어요.',
          '손에 힘을 주는 것이 아니라 팔의 무게를 조금씩 더해요.',
          '약하게 연주할 때도 소리는 또렷해야 해요.',
        ],
        points: ['강약 = 소리의 크기', '팔의 무게로 조절', '약해도 또렷하게'],
        guardian: '아이 손목에 힘이 들어가지 않게 살펴보세요.',
      },
      practice: {
        title: '진짜 피아노에서 크게·작게',
        task: '진짜 피아노에서 한 음 또는 짧은 멜로디를 강하게·약하게 연주해 보세요.',
        steps: ['도미솔을 약하게', '같은 음을 강하게', '번갈아 두 번'],
        guardian: '과도한 힘으로 건반을 치지 않게 해 주세요.',
      },
      check: {
        type: 'expressionLab', title: '어느 쪽이 약하게?',
        prompt: '두 소리를 듣고 더 약하게 연주한 쪽을 골라 보세요.',
        rounds: [
          {
            question: '더 약하게 연주한 소리는 어느 쪽인가요?',
            a: { label: '소리 A', desc: '크게', notes: melody.map((m) => n(m, 1)), vel: 0.95, bpm: 78 },
            b: { label: '소리 B', desc: '작게', notes: melody.map((m) => n(m, 1)), vel: 0.32, bpm: 78 },
            options: ['소리 A', '소리 B'], answer: 1, explain: '소리 B가 더 약하게 연주됐어요.',
          },
        ],
        guardian: '크기 차이를 몸으로 느끼게 해 주세요.',
      },
      creative: {
        type: 'composeStudio', title: '약하게 시작, 강하게 끝',
        prompt: '한 마디는 약하게, 다음 마디는 조금 강하게 연주할 곡을 만들어 보세요.',
        palette: [60, 62, 64, 65, 67], defaultTitle: '작았다가 크게',
        guardian: '앱에서는 크기 조절이 어려우니 진짜 피아노에서 표현해 보세요.',
      },
      wrap: {
        summary: ['강한 소리와 약한 소리를 비교했어요', '한 음을 강하게·약하게 연주했어요', '약하게 시작해 강하게 끝나는 곡을 만들었어요'],
        question: '약하게 연주할 때 어떤 점을 조심해야 하나요?',
        next: 'Day 79에서는 빠르기를 바꿔요.',
        guardian: '강약은 소리의 크기이지 세게 치는 것이 아닙니다.',
      },
    },
    {
      number: 79, title: '빠르기와 느리기', summary: '빠르기 · 템포',
      goal: '같은 패턴을 느리게·빠르게 연주해 빠르기의 차이를 경험해요.',
      concepts: ['빠르기', '템포', '일정한 박'],
      badge: { id: 'ach-w12-d79', icon: '🐢', title: '빠르기 조절' },
      introTitle: '음악의 속도 바꾸기',
      lead: '음악은 빠르게도 느리게도 연주할 수 있어. 박이 일정하게 유지되는 것이 중요해.',
      bullets: ['같은 멜로디의 느린 버전과 빠른 버전 듣기', '익숙한 패턴을 느리게, 조금 빠르게 연주하기', '내가 원하는 빠르기 고르기'],
      guardian: { intro: '속도를 높일 때 박이 무너지지 않도록 낮은 속도에서 시작합니다.' },
      listen: {
        title: '느리게, 빠르게',
        lead: '음 순서는 같은데 속도만 달라요.',
        items: [
          { label: '느리게', desc: '한 음씩 천천히', tone: 'low', bpm: 56, notes: melody.map((m) => n(m, 1)) },
          { label: '빠르게', desc: '경쾌하게', tone: 'high', bpm: 112, notes: melody.map((m) => n(m, 1)) },
        ],
        guardian: '손뼉으로 박을 치며 들어 보세요.',
      },
      concept: {
        title: '빠르기만 달라져요',
        visual: 'expression',
        paragraphs: [
          '빠르기는 음악이 흐르는 속도예요. 음의 순서는 그대로이고 간격만 달라져요.',
          '빠르게 연주해도 박은 일정해야 해요.',
          '처음에는 느리게 익히고, 익숙해지면 조금씩 빠르게 해요.',
        ],
        points: ['빠르기 = 흐르는 속도', '음 순서는 그대로', '박은 일정하게'],
        guardian: '빠르기보다 일정한 박을 먼저 보세요.',
      },
      practice: {
        title: '진짜 피아노에서 속도',
        task: '진짜 피아노에서 익숙한 3~5음 패턴을 느리게, 조금 빠르게 연주해 보세요.',
        steps: ['느리게 한 번', '조금 빠르게 한 번', '박이 흔들리면 다시 느리게'],
        guardian: '빠르게 할 때 음이 뭉개지지 않게 해 주세요.',
      },
      check: {
        type: 'expressionLab', title: '느린가요, 빠른가요?',
        prompt: '두 소리를 듣고 더 빠른 쪽을 골라 보세요.',
        rounds: [
          {
            question: '더 빠르게 연주한 소리는 어느 쪽인가요?',
            a: { label: '소리 A', desc: '느리게', notes: melody.map((m) => n(m, 1)), bpm: 54, vel: 0.7 },
            b: { label: '소리 B', desc: '빠르게', notes: melody.map((m) => n(m, 1)), bpm: 116, vel: 0.7 },
            options: ['소리 A', '소리 B'], answer: 1, explain: '소리 B가 더 빠르게 흘러요.',
          },
        ],
        guardian: '음의 순서는 같은지 확인하게 해 주세요.',
      },
      creative: {
        type: 'tapAlong', title: '내가 고른 빠르기',
        prompt: '좋아하는 빠르기로 익숙한 멜로디를 연주해 보세요.',
        sequence: melody.map((m) => ({ midi: m, hand: 'r' })),
        exact: true,
        guardian: '아이가 고른 빠르기를 존중해 주세요.',
      },
      wrap: {
        summary: ['느린 버전과 빠른 버전을 들었어요', '같은 패턴을 두 속도로 연주했어요', '내가 원하는 빠르기를 골랐어요'],
        question: '빠르게 연주할 때 박은 어떻게 되었나요?',
        next: 'Day 80에서는 부드럽게 이어 연주해요.',
        guardian: '속도보다 일정한 박이 먼저입니다.',
      },
    },
    {
      number: 80, title: '부드럽게 이어 연주하기', summary: '레가토',
      goal: '레가토의 소리 느낌을 경험해요.',
      concepts: ['레가토', '이어지는 소리'],
      badge: { id: 'ach-w12-d80', icon: '🌊', title: '레가토' },
      introTitle: '음과 음을 부드럽게 연결하기',
      lead: '음과 음 사이가 끊기지 않고 부드럽게 이어지는 느낌을 레가토라고 해.',
      bullets: ['레가토와 분리된 연주 비교하기', '가까운 음 두세 개를 부드럽게 연결하기', '짧은 멜로디를 부드럽게 연주하기'],
      guardian: { intro: '손가락을 억지로 겹치거나 손목을 고정하지 않습니다.' },
      listen: {
        title: '이어짐과 끊김',
        lead: '어느 쪽이 더 부드럽게 이어지나요?',
        items: [
          { label: '이어서', desc: '레가토', tone: 'mid', bpm: 76, notes: [n(64, 1), n(65, 1), n(67, 1.4)] },
          { label: '끊어서', desc: '짧게 분리', tone: 'low', bpm: 76, notes: [{ midi: 64, beats: 0.5 }, { rest: true, beats: 0.5 }, { midi: 65, beats: 0.5 }, { rest: true, beats: 0.5 }, { midi: 67, beats: 1.2 }] },
        ],
        guardian: '소리 사이의 공간이 있는지 들어 보게 해 주세요.',
      },
      concept: {
        title: '소리가 끊기지 않게',
        visual: 'expression',
        paragraphs: [
          '레가토는 앞 음이 끝나기 전에 다음 음을 시작해 부드럽게 잇는 것이에요.',
          '가까운 음에서는 손가락이 자연스럽게 다음 건반으로 이동해요.',
          '손목을 고정하지 말고 팔의 무게를 이용해 이어 주세요.',
        ],
        points: ['레가토 = 이어지는 소리', '다음 음을 살짝 일찍', '손목은 편안하게'],
        guardian: '손가락을 억지로 겹치지 않게 해 주세요.',
      },
      practice: {
        title: '진짜 피아노에서 레가토',
        task: '진짜 피아노에서 가까운 음 두세 개를 끊기지 않게 이어 연주해 보세요.',
        steps: ['미-파', '파-솔', '미-파-솔'],
        guardian: '소리 사이에 빈틈이 생기지 않게 해 주세요.',
      },
      check: {
        type: 'expressionLab', title: '어느 쪽이 레가토?',
        prompt: '두 소리를 듣고 더 부드럽게 이어지는 쪽을 골라 보세요.',
        rounds: [
          {
            question: '더 부드럽게 이어지는 소리는 어느 쪽인가요?',
            a: { label: '소리 A', desc: '이어서', notes: [n(64, 1), n(65, 1), n(67, 1.4)], bpm: 76, vel: 0.7, gate: 1 },
            b: { label: '소리 B', desc: '끊어서', notes: [n(64, 1), n(65, 1), n(67, 1.4)], bpm: 76, vel: 0.7, gate: 0.45 },
            options: ['소리 A', '소리 B'], answer: 0, explain: '소리 A가 끊기지 않고 이어져요.',
          },
        ],
        guardian: '소리 사이의 빈틈을 들어 보게 해 주세요.',
      },
      creative: {
        type: 'tapAlong', title: '부드러운 멜로디',
        prompt: '짧은 멜로디를 부드럽게 이어서 연주해 보세요.',
        sequence: [{ midi: 64, hand: 'r' }, { midi: 65, hand: 'r' }, { midi: 67, hand: 'r' }, { midi: 69, hand: 'r' }],
        exact: true,
        guardian: '앱 건반으로 누르는 것보다 진짜 피아노에서 이어짐을 느껴 보세요.',
      },
      wrap: {
        summary: ['레가토와 분리된 연주를 비교했어요', '가까운 음을 이어 연주했어요', '짧은 멜로디를 부드럽게 연주했어요'],
        question: '레가토로 연주하면 소리가 어떻게 들리나요?',
        next: 'Day 81에서는 짧고 또렷하게 연주해요.',
        guardian: '이어짐은 손가락보다 팔의 무게로 느껴지게 해 주세요.',
      },
    },
    {
      number: 81, title: '짧고 또렷하게 연주하기', summary: '스타카토',
      goal: '스타카토의 소리 느낌을 경험해요.',
      concepts: ['스타카토', '끊는 소리'],
      badge: { id: 'ach-w12-d81', icon: '✨', title: '스타카토' },
      introTitle: '소리를 짧게 끊어보기',
      lead: '스타카토는 음을 짧고 또렷하게 들려주는 방법이야.',
      bullets: ['레가토와 스타카토 비교하기', '같은 3음 패턴을 이어서, 끊어서 연주하기', '한 멜로디를 두 가지로 바꾸기'],
      guardian: { intro: '손가락을 높이 튀기거나 과장된 동작을 강요하지 않습니다.' },
      listen: {
        title: '짧게 톡톡',
        lead: '음을 짧게 끊어 연주한 소리를 들어 보세요.',
        items: [
          { label: '스타카토', desc: '짧고 또렷하게', tone: 'high', bpm: 80, notes: [{ midi: 64, beats: 0.4 }, { rest: true, beats: 0.6 }, { midi: 65, beats: 0.4 }, { rest: true, beats: 0.6 }, { midi: 67, beats: 0.5 }] },
          { label: '레가토', desc: '부드럽게 이어서', tone: 'mid', bpm: 80, notes: [n(64, 1), n(65, 1), n(67, 1.2)] },
        ],
        guardian: '소리의 길이를 비교하게 해 주세요.',
      },
      concept: {
        title: '짧게, 또렷하게',
        visual: 'expression',
        paragraphs: [
          '스타카토는 음을 짧게 끊어 또렷하게 들려주는 표현이에요.',
          '손가락을 높이 들지 않고 손목의 작은 움직임으로 짧게 떼어요.',
          '같은 음도 길이를 바꾸면 전혀 다른 느낌이 돼요.',
        ],
        points: ['스타카토 = 짧게', '작은 움직임으로', '길이가 느낌을 바꿔요'],
        guardian: '과장된 동작 없이 짧게 떼는 느낌만 알려 주세요.',
      },
      practice: {
        title: '진짜 피아노에서 스타카토',
        task: '진짜 피아노에서 같은 3음 패턴을 이어서, 그리고 짧게 끊어서 연주해 보세요.',
        steps: ['미-파-솔 이어서', '미-파-솔 짧게', '두 가지를 비교'],
        guardian: '손가락을 높이 들지 않게 해 주세요.',
      },
      check: {
        type: 'expressionLab', title: '어느 쪽이 스타카토?',
        prompt: '두 소리를 듣고 짧게 끊어 연주한 쪽을 골라 보세요.',
        rounds: [
          {
            question: '더 짧고 또렷하게 연주한 소리는 어느 쪽인가요?',
            a: { label: '소리 A', desc: '이어서', notes: [n(64, 1), n(65, 1), n(67, 1)], bpm: 80, vel: 0.7, gate: 0.95 },
            b: { label: '소리 B', desc: '짧게', notes: [n(64, 1), n(65, 1), n(67, 1)], bpm: 80, vel: 0.7, gate: 0.35 },
            options: ['소리 A', '소리 B'], answer: 1, explain: '소리 B가 짧게 끊어져요.',
          },
        ],
        guardian: '소리의 길이를 들어 보게 해 주세요.',
      },
      creative: {
        type: 'tapAlong', title: '레가토와 스타카토',
        prompt: '같은 멜로디를 이어서, 그리고 짧게 나누어 연주해 보세요.',
        sequence: [{ midi: 64, hand: 'r' }, { midi: 65, hand: 'r' }, { midi: 67, hand: 'r' }, { midi: 65, hand: 'r' }],
        exact: true,
        guardian: '진짜 피아노에서 두 느낌을 비교해 보세요.',
      },
      wrap: {
        summary: ['레가토와 스타카토를 비교했어요', '같은 패턴을 두 가지로 연주했어요', '멜로디를 두 느낌으로 바꿔 봤어요'],
        question: '스타카토로 연주하면 곡의 느낌이 어떻게 달라지나요?',
        next: 'Day 82에서는 음악의 문장을 느껴요.',
        guardian: '표현은 소리의 차이로 익히는 것이 먼저입니다.',
      },
    },
    {
      number: 82, title: '음악의 문장', summary: '프레이즈',
      goal: '짧은 멜로디를 시작·중간·끝이 있는 하나의 흐름으로 느껴요.',
      concepts: ['프레이즈', '호흡'],
      badge: { id: 'ach-w12-d82', icon: '💬', title: '음악의 문장' },
      introTitle: '멜로디에도 문장이 있어요',
      lead: '멜로디도 말처럼 한 문장으로 이어졌다가 잠깐 쉬어갈 수 있어.',
      bullets: ['멜로디에서 쉬어가는 지점 듣기', '2마디 멜로디를 한 문장처럼 연주하기', '멜로디를 두 문장으로 나누어 연주하기'],
      guardian: { intro: '프레이즈를 기호 암기보다 호흡과 흐름으로 경험시킵니다.' },
      listen: {
        title: '한 문장, 두 문장',
        lead: '어디에서 잠깐 쉬어가나요?',
        items: [
          { label: '한 문장', desc: '이어서', tone: 'mid', bpm: 74, notes: [n(60, 1), n(62, 1), n(64, 1), n(65, 1.4)] },
          { label: '두 문장', desc: '중간에 쉼', tone: 'high', bpm: 74, notes: [n(60, 1), n(62, 1), { rest: true, beats: 0.6 }, n(64, 1), n(65, 1.4)] },
        ],
        guardian: '쉼이 있는 곳을 손으로 표시하게 해 주세요.',
      },
      concept: {
        title: '멜로디의 호흡',
        visual: 'expression',
        paragraphs: [
          '프레이즈는 멜로디가 하나의 문장처럼 이어지는 단위예요.',
          '문장이 끝나는 곳에서 잠깐 쉬면 자연스러워요.',
          '노래를 부를 때 숨을 쉬는 곳과 비슷해요.',
        ],
        points: ['프레이즈 = 음악의 문장', '끝에서 잠깐 쉬어요', '노래의 호흡과 같아요'],
        guardian: '아이에게 “어디서 숨을 쉬고 싶니?”라고 물어보세요.',
      },
      practice: {
        title: '진짜 피아노에서 문장',
        task: '진짜 피아노에서 2마디 멜로디를 한 문장처럼 연주하고 끝에서 자연스럽게 쉬어 보세요.',
        steps: ['도레미파', '끝에서 손을 살짝 들어요', '다시 시작'],
        guardian: '쉼을 과장하지 말고 자연스럽게 하게 해 주세요.',
      },
      check: {
        type: 'expressionLab', title: '쉬어가는 곳',
        prompt: '두 소리를 듣고 중간에 쉬어가는 쪽을 골라 보세요.',
        rounds: [
          {
            question: '중간에 잠깐 쉬어가는 소리는 어느 쪽인가요?',
            a: { label: '소리 A', desc: '이어서', notes: [n(60, 1), n(62, 1), n(64, 1), n(65, 1.2)], bpm: 74, vel: 0.7 },
            b: { label: '소리 B', desc: '중간에 쉼', notes: [n(60, 1), n(62, 1), { rest: true, beats: 0.8 }, n(64, 1), n(65, 1.2)], bpm: 74, vel: 0.7 },
            options: ['소리 A', '소리 B'], answer: 1, explain: '소리 B는 중간에 쉬어가요.',
          },
        ],
        guardian: '쉼이 있는 곳을 함께 세어 보세요.',
      },
      creative: {
        type: 'composeStudio', title: '두 문장으로 만든 곡',
        prompt: '멜로디를 두 문장으로 나누어 짧은 곡을 만들어 보세요.',
        palette: [60, 62, 64, 65, 67], defaultTitle: '두 문장의 노래',
        guardian: '문장 사이에 쉼을 넣어 보게 해 주세요.',
      },
      wrap: {
        summary: ['멜로디에서 쉬어가는 지점을 들었어요', '2마디를 한 문장처럼 연주했어요', '두 문장으로 곡을 만들었어요'],
        question: '음악이 잠시 쉬는 곳은 어디였나요?',
        next: 'Day 83에서는 표현을 조합해요.',
        guardian: '프레이즈는 느낌으로 익히면 충분합니다.',
      },
    },
    {
      number: 83, title: '표현을 조합하기', summary: '표현의 선택',
      goal: '강약·빠르기·레가토·스타카토 중 두 가지를 선택해 표현해요.',
      concepts: ['음악적 표현의 선택'],
      badge: { id: 'ach-w12-d83', icon: '🎛️', title: '표현 조합' },
      introTitle: '나만의 방식으로 연주하기',
      lead: '같은 곡도 네가 어떻게 연주하느냐에 따라 달라져. 오늘은 두 가지만 골라 표현해 보자.',
      bullets: ['같은 멜로디를 다르게 표현한 예시 듣기', '강약·빠르기·이어짐 중 두 가지 고르기', '나만의 표현 버전 만들기'],
      guardian: { intro: '모든 표현을 한 번에 적용하지 말고 두 요소만 선택합니다.' },
      listen: {
        title: '같은 멜로디, 다른 표현',
        lead: '두 연주의 차이를 찾아보세요.',
        items: [
          { label: '부드럽고 느리게', desc: '레가토 + 느린 빠르기', tone: 'mid', bpm: 56, notes: melody.map((m) => ({ midi: m, beats: 1, vel: 0.55 })) },
          { label: '또렷하고 빠르게', desc: '스타카토 + 빠른 빠르기', tone: 'high', bpm: 108, notes: melody.map((m) => ({ midi: m, beats: 1, vel: 0.8 })) },
        ],
        guardian: '어떤 요소가 달라졌는지 말하게 해 주세요.',
      },
      concept: {
        title: '두 가지만 골라요',
        visual: 'expression',
        paragraphs: [
          '강약, 빠르기, 레가토, 스타카토 중 두 가지를 골라 표현할 수 있어요.',
          '두 요소만 바꿔도 곡의 느낌이 크게 달라져요.',
          '고른 표현을 말로 설명해 보면 더 분명해져요.',
        ],
        points: ['두 가지만 선택', '느낌이 크게 달라져요', '말로 설명해 봐요'],
        guardian: '아이가 고른 조합을 그대로 인정해 주세요.',
      },
      practice: {
        title: '진짜 피아노에서 표현',
        task: '진짜 피아노에서 익숙한 멜로디에 강약 또는 이어짐 변화를 넣어 연주해 보세요.',
        steps: ['먼저 그대로 연주', '두 가지 표현을 골라요', '표현을 넣어 다시 연주'],
        guardian: '한 번에 하나씩 바꿔 보게 해 주세요.',
      },
      check: {
        type: 'expressionLab', title: '표현 찾기',
        prompt: '두 소리를 듣고 어떤 표현이 다른지 골라 보세요.',
        rounds: [
          {
            question: '두 소리에서 달라진 것은 무엇인가요?',
            a: { label: '소리 A', desc: '부드럽게', notes: melody.map((m) => n(m, 1)), bpm: 70, vel: 0.6, gate: 1 },
            b: { label: '소리 B', desc: '짧게', notes: melody.map((m) => n(m, 1)), bpm: 70, vel: 0.6, gate: 0.35 },
            options: ['강약', '이어짐(레가토/스타카토)'], answer: 1, explain: '소리의 길이, 즉 이어짐이 달라졌어요.',
          },
        ],
        guardian: '크기인지 길이인지 구분하게 해 주세요.',
      },
      creative: {
        type: 'composeStudio', title: '내 표현 버전',
        prompt: '좋아하는 멜로디에 두 가지 표현을 골라 나만의 버전으로 만들어 보세요.',
        palette: [60, 62, 64, 65, 67], defaultTitle: '나만의 표현',
        guardian: '앱에서는 표현을 말로 기록하고, 진짜 피아노에서 표현해 보세요.',
      },
      wrap: {
        summary: ['같은 멜로디의 다른 표현을 들었어요', '두 가지 표현을 골라 연주했어요', '나만의 표현 버전을 만들었어요'],
        question: '어떤 두 가지 표현을 골랐나요?',
        next: 'Day 84에서는 표현이 있는 미니곡을 완성해요.',
        guardian: '표현의 선택을 존중해 주세요.',
      },
    },
    {
      number: 84, title: '표현이 있는 미니곡', summary: '표현과 곡의 완성',
      goal: '짧은 곡에 표현 요소를 적용해 완성해요.',
      concepts: ['표현과 곡의 완성'],
      badge: { id: 'ach-w12-d84', icon: '🎭', title: '표현 음악가' },
      introTitle: '음악에 표정 더하기',
      lead: '음표를 맞게 연주하는 것뿐 아니라 어떤 느낌으로 들려줄지도 선택할 수 있어.',
      bullets: ['완성곡에서 표현 요소 찾아 듣기', '강약·빠르기·아티큘레이션 중 선택해 연주하기', '곡의 한 부분을 내 방식으로 바꾸기'],
      guardian: { intro: '아이가 선택한 표현을 존중하고 과도한 감정 해석을 유도하지 않습니다.' },
      listen: {
        title: '표현이 있는 곡',
        lead: '곡에서 강약과 이어짐을 찾아보세요.',
        items: [
          { label: '표현 없이', desc: '평평하게', tone: 'mid', bpm: 76, notes: melody.map((m) => ({ midi: m, beats: 1, vel: 0.6 })) },
          { label: '표현하며', desc: '약→강, 이어서', tone: 'high', bpm: 76, notes: [{ midi: 64, beats: 1, vel: 0.35 }, { midi: 65, beats: 1, vel: 0.5 }, { midi: 67, beats: 1, vel: 0.75 }, { midi: 69, beats: 1.4, vel: 0.95 }] },
        ],
        guardian: '어떤 부분이 달라졌는지 말하게 해 주세요.',
      },
      concept: {
        title: '곡에 표정을 더해요',
        visual: 'expression',
        paragraphs: [
          '곡의 구간마다 다른 표현을 넣으면 이야기처럼 들려요.',
          '처음은 약하게, 중간은 조금 강하게, 끝은 부드럽게 등으로 정할 수 있어요.',
          '표현은 정답이 없어요. 아이가 고른 느낌이 곧 음악이에요.',
        ],
        points: ['구간마다 다른 표현', '이야기처럼 들려요', '정답은 없어요'],
        guardian: '아이의 선택을 그대로 들어 주세요.',
      },
      practice: {
        title: '진짜 피아노에서 표현 미니곡',
        task: '진짜 피아노에서 짧은 곡을 강약·빠르기·이어짐 중 선택해 연주해 보세요.',
        steps: ['곡을 먼저 그대로', '표현할 구간을 정해요', '표현을 넣어 다시'],
        guardian: '표현을 바꾸기 전과 후를 비교해 들려주세요.',
      },
      check: {
        type: 'expressionLab', title: '표현이 있는 연주',
        prompt: '두 연주를 듣고 어떤 표현이 들어갔는지 골라 보세요.',
        rounds: [
          {
            question: '두 번째 연주에서 달라진 것은 무엇인가요?',
            a: { label: '첫 연주', desc: '평평하게', notes: melody.map((m) => n(m, 1)), bpm: 76, vel: 0.6 },
            b: { label: '두 번째', desc: '점점 크게', notes: [{ midi: 64, beats: 1, vel: 0.3 }, { midi: 65, beats: 1, vel: 0.5 }, { midi: 67, beats: 1, vel: 0.8 }, { midi: 69, beats: 1.4, vel: 1 }], bpm: 76 },
            options: ['강약', '빠르기'], answer: 0, explain: '소리가 점점 커지는 강약 변화가 있어요.',
          },
        ],
        guardian: '강약과 빠르기를 구분해 말하게 해 주세요.',
      },
      creative: {
        type: 'composeStudio', title: '표현이 있는 내 미니곡',
        prompt: '표현할 구간을 정한 짧은 곡을 만들고 저장해 보세요.',
        palette: [60, 62, 64, 65, 67], defaultTitle: '표정 있는 노래',
        guardian: '12주차를 마치며 만든 곡을 학습 기록에서 다시 들어 보세요.',
      },
      wrap: {
        summary: ['표현이 있는 곡을 들었어요', '선택한 표현으로 곡을 연주했어요', '표현이 있는 미니곡을 만들었어요'],
        question: '표현을 바꾸기 전과 후의 차이는 무엇이었나요?',
        next: '13주차에서는 악보를 보고 곡을 완성해요.',
        guardian: '표현은 기호보다 소리로 먼저 익히면 좋습니다.',
      },
    },
  ],
});
