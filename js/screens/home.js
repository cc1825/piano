/* ============================================================
   screens/home.js — 홈 (1주차 · 2주차 전환)
   ============================================================ */

import { h, icon, ICON } from '../ui.js';
import { repertoireForWeek } from '../repertoire.js';

const heroArtSvg = `
<svg viewBox="0 0 340 210" role="img" aria-label="피아노 건반 그림">
  <ellipse cx="176" cy="188" rx="132" ry="14" fill="rgba(139,95,59,.16)"/>
  <g transform="rotate(-5 170 110)">
    <rect x="30" y="36" width="280" height="136" rx="16" fill="#3E4A55"/>
    <rect x="42" y="48" width="256" height="110" rx="7" fill="#FFFDF8"/>
    ${[0,1,2,3,4,5,6,7].map(i=>`<line x1="${42+32*i}" y1="48" x2="${42+32*i}" y2="158" stroke="#E6DCCA" stroke-width="1.4"/>`).join('')}
    ${[0,1,3,4,5].map(i=>`<rect x="${42+32*(i+1)-9.4}" y="48" width="18.8" height="66" rx="3" fill="#2C2823"/>`).join('')}
    <rect x="42" y="48" width="256" height="10" fill="rgba(255,255,255,.55)" opacity=".5"/>
    <rect x="30" y="150" width="280" height="22" rx="10" fill="#B4855B"/>
  </g>
  <circle cx="292" cy="54" r="17" fill="#E9C99B" opacity=".55"/>
  <circle cx="44" cy="44" r="11" fill="#8FA98F" opacity=".45"/>
</svg>`;

const COPY = {
  1: {
    titleDone: '한 주를 다 채웠어요.<br><em>내가 만든 곡</em>을 들어 봐요.',
    title: '소리를 듣고,<br><em>내 첫 곡</em>을 만들어요.',
    doneSub: 'Day 1부터 Day 7까지 모두 마쳤어요. 만든 곡과 소감은 학습 기록에 그대로 남아 있어요.',
    sub: '하루에 한 번, 15분이면 충분해요. 옆에 진짜 피아노를 두고 함께해요.',
  },
  2: {
    titleDone: '2주차도 다 채웠어요.<br><em>내 멜로디</em>를 들어 봐요.',
    title: '건반에서 음의<br><em>위치와 관계</em>를 찾아요.',
    doneSub: 'Day 8부터 Day 14까지 모두 마쳤어요. 만든 멜로디는 학습 기록에서 다시 들을 수 있어요.',
    sub: '도 찾기, 음의 계단, 순차·도약, 옥타브, 멜로디 정리. 하루 15~20분이면 충분해요.',
  },
  3: {
    titleDone: '3주차도 다 채웠어요.<br><em>내 악보</em>를 다시 읽어 봐요.',
    title: '오선 위에서<br><em>음을 읽어요</em>.',
    doneSub: 'Day 15부터 Day 21까지 모두 마쳤어요. 만든 악보는 학습 기록에서 다시 볼 수 있어요.',
    sub: '오선·높은음자리표·가운데 도부터 솔까지, 악보 읽기의 첫걸음이에요. 하루 15~20분이면 충분해요.',
  },
  4: {
    titleDone: '4주차도 다 채웠어요.<br><em>내 리듬곡</em>을 들어 봐요.',
    title: '박자와 리듬으로<br><em>내 리듬곡</em>을 만들어요.',
    doneSub: 'Day 22부터 Day 28까지 모두 마쳤어요. 만든 리듬곡은 학습 기록에서 다시 들을 수 있어요.',
    sub: '박·음표 길이·쉼표·마디를 익히고, 나만의 4마디 리듬곡을 완성해요. 하루 15~20분이면 충분해요.',
  },
  5: {
    titleDone: '5주차도 다 채웠어요.<br><em>왼손의 도</em>를 다시 찾아봐요.',
    title: '왼손으로<br><em>낮은 소리</em>를 만나요.',
    doneSub: 'Day 29부터 Day 35까지 모두 마쳤어요. 낮은음자리표와 C3가 학습 기록에 남아 있어요.',
    sub: '왼손의 자리, C3, 낮은음자리표, C3–D3, 양손 음역 비교. 하루 15~20분이면 충분해요.',
  },
  6: {
    titleDone: '6주차도 다 채웠어요.<br><em>두 손</em>이 함께 노래해요.',
    title: '두 손이 함께<br><em>음악을 만들어요</em>.',
    doneSub: 'Day 36부터 Day 42까지 모두 마쳤어요. 양손 미니곡은 학습 기록에서 다시 들을 수 있어요.',
    sub: '번갈아 연주, 함께 누르기, 유지음, 같은 박, 멜로디와 바탕. 하루 15~20분이면 충분해요.',
  },
  7: {
    titleDone: '7주차도 다 채웠어요.<br><em>다섯 음</em>으로 노래해요.',
    title: '손가락으로<br><em>다섯 음</em>을 이어요.',
    doneSub: 'Day 43부터 Day 49까지 모두 마쳤어요. 만든 5음 멜로디는 학습 기록에 있어요.',
    sub: '손가락 번호와 운지, 5음 패턴, 손 위치 이동, 순차·도약·반복. 하루 15~20분이면 충분해요.',
  },
  8: {
    titleDone: '8주차도 다 채웠어요.<br><em>검은 건반</em>도 내 친구예요.',
    title: '검은 건반으로<br><em>반음과 온음</em>을 찾아요.',
    doneSub: 'Day 50부터 Day 56까지 모두 마쳤어요. 검은 건반 곡은 학습 기록에서 다시 들을 수 있어요.',
    sub: '검은 건반 그룹, 반음·온음, 샵과 플랫, 검은 건반 창작. 하루 15~20분이면 충분해요.',
  },
  9: {
    titleDone: '9주차도 다 채웠어요.<br><em>음계</em>를 따라 노래해요.',
    title: '도레미파솔라시도<br><em>음계</em>를 걸어요.',
    doneSub: 'Day 57부터 Day 63까지 모두 마쳤어요. 음계로 만든 멜로디가 학습 기록에 있어요.',
    sub: '5음 패턴과 7음 음계, C장조 음계, 반음 위치, 엄지 이동. 하루 15~20분이면 충분해요.',
  },
  10: {
    titleDone: '10주차도 다 채웠어요.<br><em>화음</em>이 울려요.',
    title: '여러 음이 함께<br><em>화음</em>을 만들어요.',
    doneSub: 'Day 64부터 Day 70까지 모두 마쳤어요. 화음이 있는 곡은 학습 기록에서 다시 들을 수 있어요.',
    sub: '단음과 화음, 도·미·솔, 화음의 울림, 분산화음, 끝맺음. 하루 15~20분이면 충분해요.',
  },
  11: {
    titleDone: '11주차도 다 채웠어요.<br><em>왼손 반주</em>가 들려요.',
    title: '왼손이<br><em>멜로디를 받쳐요</em>.',
    doneSub: 'Day 71부터 Day 77까지 모두 마쳤어요. 반주가 있는 곡은 학습 기록에서 다시 들을 수 있어요.',
    sub: '근음 반주, C·F·G 화음, 화음 변화, 반주 패턴, 두 손의 역할. 하루 15~20분이면 충분해요.',
  },
  12: {
    titleDone: '12주차도 다 채웠어요.<br><em>내 표현</em>으로 연주해요.',
    title: '강약과 빠르기로<br><em>표현</em>해요.',
    doneSub: 'Day 78부터 Day 84까지 모두 마쳤어요. 표현이 있는 곡은 학습 기록에 있어요.',
    sub: '강약, 빠르기, 레가토·스타카토, 프레이즈, 표현의 조합. 하루 15~20분이면 충분해요.',
  },
  13: {
    titleDone: '13주차도 다 채웠어요.<br><em>한 곡</em>을 완성했어요.',
    title: '악보를 보고<br><em>한 곡</em>을 완성해요.',
    doneSub: 'Day 85부터 Day 91까지 모두 마쳤어요. 완성한 곡은 학습 기록에서 다시 들을 수 있어요.',
    sub: '악보 관찰, 오른손·왼손 읽기, 양손 파트, 부분 연습, 곡의 구조. 하루 15~20분이면 충분해요.',
  },
  14: {
    titleDone: '14주 과정을 모두 마쳤어요.<br><em>나의 첫 연주회</em>예요.',
    title: '나만의 음악을 만들고<br><em>들려줘요</em>.',
    doneSub: 'Day 92부터 Day 98까지 모두 마쳤어요. 만든 곡과 연주 기록이 학습 기록에 남아 있어요.',
    sub: '창작 재료, 멜로디·리듬·반주, 수정, 연습 계획, 연주와 기록. 하루 15~20분이면 충분해요.',
  },
};

export function renderHome(root, ctx) {
  const { store, course } = ctx;
  const wi = Math.max(0, Math.min(course.weeks.length - 1, ctx.getWeekIndex()));
  const week = course.weeks[wi];
  const copy = COPY[week.number] || COPY[1];
  const done = store.completedCount(week);
  const total = week.days.length;
  const pct = Math.round((done / total) * 100);
  const inProgress = store.dayInProgress(week);
  const next = store.nextDay(week);
  const focus = inProgress || next;
  const allDone = done === total;
  const name = store.name;

  const totalDone = course.weeks.reduce((s, w) => s + store.completedCount(w), 0);
  const totalDays = course.weeks.reduce((s, w) => s + w.days.length, 0);
  const totalPct = Math.round((totalDone / totalDays) * 100);
  const firstDay = course.weeks[0].days[0].number;
  const lastDay = course.weeks[course.weeks.length - 1].days.slice(-1)[0].number;

  root.innerHTML = '';

  /* ---------- 히어로 ---------- */
  const hero = h('section', { class: 'hero' });

  const sw = h('div', { class: 'week-switch', role: 'group', 'aria-label': '주차 선택' });
  course.weeks.forEach((w, i) => {
    const b = h('button', {
      type: 'button', class: 'ws-btn' + (i === wi ? ' on' : ''),
      'aria-pressed': i === wi ? 'true' : 'false',
      dataset: { week: String(i) },
    },
      h('b', { text: `${w.number}주차` }),
      h('span', { text: w.title })
    );
    b.addEventListener('click', () => {
      if (i === wi) return;
      ctx.setWeek(i);
      renderHome(root, ctx);
    });
    sw.append(b);
  });
  hero.append(h('div', { class: 'hero-top' },
    sw,
    h('span', { class: 'pill gold', text: name ? `${name}의 피아노` : '피아노 첫걸음' })
  ));

  requestAnimationFrame(() => {
    const on = sw.querySelector('.ws-btn.on');
    if (on) {
      const target = on.offsetLeft - (sw.clientWidth - on.offsetWidth) / 2;
      sw.scrollTo({ left: Math.max(0, target), behavior: 'auto' });
    }
  });
  hero.append(h('h1', { class: 'hero-title', html: allDone ? copy.titleDone : copy.title }));
  hero.append(h('p', { class: 'hero-sub', text: allDone
    ? copy.doneSub
    : (name ? `${name}야, 오늘은 어디까지 해 볼까요? ${copy.sub}` : copy.sub) }));

  const prog = h('div', { class: 'hero-progress' });
  prog.append(h('div', { class: 'hprog-head' },
    h('span', { text: '전체 진행' }),
    h('b', { text: `${totalDone} / ${totalDays}일 · ${totalPct}%` })
  ));
  prog.append(h('div', { class: 'progress-line' },
    h('div', { class: 'progress-fill', style: { width: totalPct + '%' } })));
  prog.append(h('div', { class: 'hprog-head week-head' },
    h('span', { text: `${week.number}주차 진행` }),
    h('b', { text: `${done} / ${total}일 · ${pct}%` })
  ));
  prog.append(h('div', { class: 'progress-line week-line' },
    h('div', { class: 'progress-fill', style: { width: pct + '%' } })));
  hero.append(prog);
  hero.append(h('div', { class: 'hero-art', html: heroArtSvg }));
  root.append(hero);

  /* ---------- 오늘의 수업 ---------- */
  root.append(h('div', { class: 'section-title' },
    h('h2', { text: '오늘의 수업' }),
    h('span', { class: 'link', text: `${week.number}주차` })
  ));
  const card = h('div', { class: 'today-card' });

  if (focus) {
    const d = focus;
    const p = store.dayState(d.id);
    const stepNo = Math.min(p.stepsDone.length + 1, d.steps.length);
    card.append(h('div', { class: 'today-head' },
      h('div', { class: 'day-badge' }, h('b', { text: 'D' + d.number }), h('span', { text: 'DAY' })),
      h('div', {},
        h('div', { class: 'today-title', text: d.title }),
        h('div', { class: 'today-sub', text: `${d.summary} · 약 ${d.minutes}분` })
      )
    ));
    card.append(h('div', { class: 'today-goal' }, h('b', { text: '오늘의 목표 · ' }), d.goal));

    const label = p.startedAt || p.stepsDone.length ? '이어서 하기' : '시작하기';
    const startBtn = h('button', { class: 'btn primary', type: 'button' },
      icon('play'), `${label} · ${stepNo} / ${d.steps.length}`);
    startBtn.addEventListener('click', () => ctx.openLesson(d.id));
    card.append(h('div', { class: 'today-actions' }, startBtn));

    if (p.stepsDone.length) {
      card.append(h('p', { class: 'tiny muted mt-8', text: '진행한 곳부터 이어서 열려요.' }));
    }
  } else {
    const otherWeek = course.weeks.find((w) => store.completedCount(w) < w.days.length);
    card.append(h('div', { class: 'today-head' },
      h('div', { class: 'day-badge' }, h('b', { text: '✓' }), h('span', { text: 'DONE' })),
      h('div', {},
        h('div', { class: 'today-title', text: `${week.number}주차를 모두 마쳤어요` }),
        h('div', { class: 'today-sub', text: otherWeek ? `${otherWeek.number}주차도 이어서 해 볼까요?` : '수고했어요. 만든 곡과 악보를 다시 들어 보세요.' })
      )
    ));
    const b = h('button', { class: 'btn primary block mt-16', type: 'button' },
      icon('play'), otherWeek ? `${otherWeek.number}주차 보기` : '내가 만든 음악 듣기');
    b.addEventListener('click', () => {
      if (otherWeek) {
        const idx = course.weeks.indexOf(otherWeek);
        ctx.setWeek(idx);
        renderHome(root, ctx);
      } else {
        ctx.go('record');
      }
    });
    card.append(b);
  }
  root.append(card);

  /* ---------- 이번 주 연습곡 ---------- */
  const song = repertoireForWeek(week.number);
  root.append(h('div', { class: 'section-title' },
    h('h2', { text: '이번 주 연습곡' }),
    h('span', { class: 'link', text: '여러 날에 걸쳐' })
  ));
  const songCard = h('button', { class: 'song-week-card', type: 'button' },
    h('span', { class: 'swc-art', text: '🎵' }),
    h('span', { class: 'swc-body' },
      h('span', { class: 'swc-title', text: song.title }),
      h('span', { class: 'swc-sub', text: song.solfege }),
      h('span', { class: 'swc-tip', text: song.tip })
    ),
    h('span', { class: 'swc-go', html: ICON.arrow })
  );
  songCard.addEventListener('click', () => ctx.openSong(week.number));
  root.append(songCard);

  /* ---------- 그 주의 여정 ---------- */
  root.append(h('div', { class: 'section-title' },
    h('h2', { text: `${week.number}주차 · ${week.title}` }),
    h('span', { class: 'link', text: `${done}일 완료` })
  ));
  const journey = h('div', { class: 'journey' });
  week.days.forEach((d) => {
    const p = store.dayState(d.id);
    const isDone = !!p.completedAt;
    const isActive = focus && focus.id === d.id;
    const started = !isDone && (p.stepsDone.length > 0 || p.startedAt);
    const cls = 'journey-item ' + (isDone ? 'is-done' : isActive ? 'is-active' : 'is-todo');
    const stateText = isDone ? '완료' : (isActive ? (started ? '진행 중' : '오늘') : '예정');
    const item = h('button', { class: cls, type: 'button' },
      h('span', { class: 'jmark', text: isDone ? '✓' : String(d.number) }),
      h('span', { class: 'jbody' },
        h('span', { class: 'jday', text: `DAY ${d.number}` }),
        h('span', { class: 'jtitle', text: d.title }),
        h('span', { class: 'jmeta', text: d.summary + (isDone ? '' : ` · ${d.steps.length}단계`) })
      ),
      h('span', { class: 'jstate', text: stateText })
    );
    item.addEventListener('click', () => ctx.openLesson(d.id));
    journey.append(item);
  });
  root.append(journey);

  /* ---------- 배지 ---------- */
  const earned = [];
  course.weeks.forEach((w) => w.days.forEach((d) => {
    if (d.badge && store.achievements.some((a) => a.id === d.badge.id)) earned.push({ d, w });
  }));
  if (earned.length) {
    root.append(h('div', { class: 'section-title' }, h('h2', { text: '모은 배지' })));
    const badges = h('div', { class: 'row wrap', style: { gap: '8px' } });
    earned.forEach(({ d }) => {
      badges.append(h('span', { class: 'pill gold', style: { fontSize: '12.5px' }, text: `${d.badge.icon} ${d.badge.title}` }));
    });
    root.append(badges);
  }

  /* ---------- 안내 ---------- */
  root.append(h('div', { class: 'home-tip' },
    h('span', { style: { fontSize: '18px' }, text: '🎹' }),
    h('span', {}, h('b', { text: '이 앱은 소리를 듣고 채점하지 않아요. ' }), '진짜 피아노에서 직접 해 본 뒤 "해봤어요"를 눌러 주세요. 앱의 건반과 오선은 연습과 확인을 돕는 도구예요.')
  ));

  root.append(h('p', { class: 'tiny muted center', style: { marginTop: '22px' }, text: `${course.title} · Day ${firstDay}~${lastDay}` }));
  root.append(h('p', { class: 'tiny muted center', style: { marginTop: '4px', opacity: '.75' }, text: '사운드 · Salamander Grand Piano (Alexander Holm, CC BY 3.0)' }));
}
