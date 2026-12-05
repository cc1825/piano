/* ============================================================
   screens/home.js — 홈
   ============================================================ */

import { h, ICON, icon } from '../ui.js';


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

export function renderHome(root, ctx) {
  const { store, course } = ctx;
  const week = course.weeks[0];
  const done = store.completedCount(week);
  const total = week.days.length;
  const pct = Math.round((done / total) * 100);
  const inProgress = store.dayInProgress(week);
  const next = store.nextDay(week);
  const focus = inProgress || next;
  const allDone = done === total;
  const name = store.name;

  root.innerHTML = '';

  /* ---------- 히어로 ---------- */
  const hero = h('section', { class: 'hero' });
  hero.append(h('div', { class: 'hero-top' },
    h('span', { class: 'hero-week', text: `${week.number}주차 · ${done}/${total}일` }),
    h('span', { class: 'pill gold', text: name ? `${name}의 피아노` : '첫 한 주' })
  ));
  hero.append(h('h1', { class: 'hero-title', html: allDone
    ? '한 주를 다 채웠어요.<br><em>내가 만든 곡</em>을 들어 봐요.'
    : '소리를 듣고,<br><em>내 첫 곡</em>을 만들어요.' }));
  hero.append(h('p', { class: 'hero-sub', text: allDone
    ? 'Day 1부터 Day 7까지 모두 마쳤어요. 만든 곡과 소감은 학습 기록에 그대로 남아 있어요.'
    : (name ? `${name}야, 오늘은 어디까지 해 볼까요? 하루에 한 번, 15분이면 충분해요.` : '하루에 한 번, 15분이면 충분해요. 옆에 진짜 피아노를 두고 함께해요.')}));

  const prog = h('div', { class: 'hero-progress' });
  const line = h('div', { class: 'progress-line' }, h('div', { class: 'progress-fill', style: { width: pct + '%' } }));
  prog.append(line, h('div', { class: 'progress-meta' },
    h('span', { text: `완료한 수업 ${done}일` }),
    h('span', { text: pct + '%' })
  ));
  hero.append(prog);
  hero.append(h('div', { class: 'hero-art', html: heroArtSvg }));
  root.append(hero);

  /* ---------- 오늘의 수업 ---------- */
  root.append(h('div', { class: 'section-title' }, h('h2', { text: '오늘의 수업' })));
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
    card.append(h('div', { class: 'today-head' },
      h('div', { class: 'day-badge' }, h('b', { text: '✓' }), h('span', { text: 'DONE' })),
      h('div', {},
        h('div', { class: 'today-title', text: '1주차를 모두 마쳤어요' }),
        h('div', { class: 'today-sub', text: '수고했어요. 만든 곡을 다시 들어 보세요.' })
      )
    ));
    const b = h('button', { class: 'btn primary block mt-16', type: 'button' }, icon('play'), '내가 만든 음악 듣기');
    b.addEventListener('click', () => ctx.go('record'));
    card.append(b);
  }
  root.append(card);

  /* ---------- 7일 여정 ---------- */
  root.append(h('div', { class: 'section-title' },
    h('h2', { text: '7일 여정' }),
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
  if (store.achievements.length) {
    root.append(h('div', { class: 'section-title' }, h('h2', { text: '모은 배지' })));
    const badges = h('div', { class: 'row wrap', style: { gap: '8px' } });
    week.days.forEach((d) => {
      const got = store.achievements.some((a) => a.id === d.badge.id);
      if (!got) return;
      badges.append(h('span', { class: 'pill gold', style: { fontSize: '12.5px' }, text: `${d.badge.icon} ${d.badge.title}` }));
    });
    root.append(badges);
  }

  /* ---------- 안내 ---------- */
  root.append(h('div', { class: 'home-tip' },
    h('span', { style: { fontSize: '18px' }, text: '🎹' }),
    h('span', {}, h('b', { text: '이 앱은 소리를 듣고 채점하지 않아요. ' }), '진짜 피아노에서 직접 해 본 뒤 "해봤어요"를 눌러 주세요. 앱의 건반은 연습과 확인을 돕는 도구예요.')
  ));

  root.append(h('p', { class: 'tiny muted center', style: { marginTop: '22px' }, text: `${course.title} · Day 1~7 · 만 8세 첫걸음` }));
}
