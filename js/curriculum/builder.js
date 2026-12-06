/* ============================================================
   curriculum/builder.js — 5~14주차 공통 7단계 빌더
   ① 소개 · ② 소리 듣기 · ③ 개념 · ④ 진짜 피아노
   ⑤ 이해 확인 · ⑥ 창작/응용 · ⑦ 정리 (+ 모든 단계 보호자 팁)
   ============================================================ */

export function makeDay(d, weekNumber) {
  const id = `w${weekNumber}-d${d.number}`;
  const badge = d.badge || { id: `ach-${id}`, icon: '🎵', title: d.summary || '오늘의 배지' };
  const steps = [
    {
      id: 's1', type: 'intro', kicker: '오늘의 수업',
      title: d.introTitle || d.title,
      lead: d.lead || d.goal,
      bullets: d.bullets || [],
      guardian: d.guardian && d.guardian.intro,
    },
    {
      id: 's2', type: 'listen', kicker: '2단계 · 소리 듣기',
      title: d.listen.title,
      lead: d.listen.lead,
      items: d.listen.items,
      guardian: d.listen.guardian || (d.guardian && d.guardian.listen),
    },
    {
      id: 's3', type: 'concept', kicker: '3단계 · 개념',
      title: d.concept.title,
      visual: d.concept.visual,
      paragraphs: d.concept.paragraphs,
      points: d.concept.points,
      guardian: d.concept.guardian || (d.guardian && d.guardian.concept),
    },
    {
      id: 's4', type: 'practice', kicker: '4단계 · 진짜 피아노',
      title: d.practice.title,
      task: d.practice.task,
      steps: d.practice.steps,
      note: d.practice.note || '앱은 소리를 듣고 채점하지 않아요. 진짜 피아노에서 해 본 뒤 아래 버튼을 눌러 주세요.',
      guardian: d.practice.guardian || (d.guardian && d.guardian.practice),
    },
    {
      id: 's5', kicker: '5단계 · 이해 확인',
      ...d.check,
      title: (d.check && d.check.title) || '오늘 배운 것 확인하기',
    },
    {
      id: 's6', kicker: '6단계 · 창작·응용',
      ...d.creative,
      title: (d.creative && d.creative.title) || '내 소리로 만들어 보기',
    },
    {
      id: 's7', type: 'wrap', kicker: '7단계 · 오늘의 정리',
      title: '오늘 배운 것',
      summary: d.wrap.summary,
      question: d.wrap.question,
      placeholder: d.wrap.placeholder || '예: 오늘 해 보니 어땠나요?',
      next: d.wrap.next,
      guardian: d.wrap.guardian,
    },
  ];
  return {
    id,
    number: d.number,
    weekNumber,
    title: d.title,
    summary: d.summary,
    goal: d.goal,
    minutes: d.minutes || 18,
    badge,
    concepts: d.concepts || [],
    steps,
  };
}

export function makeWeek({ id, number, title, subtitle, intro, allowSkip = false, days }) {
  return {
    id, number, title, subtitle, intro, allowSkip,
    days: days.map((d) => makeDay({ ...d, number: d.number }, number)),
  };
}
