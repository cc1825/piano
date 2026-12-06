/* ============================================================
   screens/record.js — 학습 기록 (1·2주차 전체)
   ============================================================ */

import { h, ICON, fmtDateKo } from '../ui.js';
import { audio, noteLabel, fullNoteName } from '../audio.js';
import { staffPreview } from '../staff.js';

export function renderRecord(root, ctx) {
  const { store, course } = ctx;
  const entries = [];
  course.weeks.forEach((w) => w.days.forEach((d) => entries.push({ week: w, day: d })));
  const allDays = entries.map((e) => e.day);
  const findDay = (id) => entries.find((e) => e.day.id === id);

  const daysDone = allDays.filter((d) => store.isDayComplete(d.id)).length;
  const daySpan = `${course.weeks[0].days[0].number}~${allDays[allDays.length - 1].number}`;

  root.innerHTML = '';
  root.append(h('div', { class: 'screen-head' },
    h('div', { class: 'eyebrow', text: '쌓여 가는 것들' }),
    h('h1', { class: 'screen-title', text: '학습 기록' }),
    h('p', { class: 'screen-sub', text: '점수가 아니라, 해 본 것과 만든 것이 쌓이는 곳이에요.' })
  ));

  /* ---------- 이름 ---------- */
  const nameCard = h('div', { class: 'card' });
  nameCard.append(h('div', { class: 'card-title', text: '이름' }));
  nameCard.append(h('p', { class: 'card-desc', text: '이름을 넣어 두면 홈 인사말에 나와요. 비워 두어도 괜찮아요.' }));
  const nameRow = h('div', { class: 'name-row' });
  const nameInput = h('input', { class: 'name-input', type: 'text', maxlength: '16', placeholder: '예: 은서', value: store.name });
  const nameSave = h('button', { class: 'btn btn-sm', type: 'button' }, '저장');
  nameSave.addEventListener('click', () => {
    store.setName(nameInput.value);
    nameSave.textContent = '저장했어요 ✓';
    setTimeout(() => { nameSave.textContent = '저장'; }, 1500);
  });
  nameRow.append(nameInput, nameSave);
  nameCard.append(nameRow);
  root.append(nameCard);

  /* ---------- 요약 ---------- */
  const conceptSet = [];
  course.weeks.forEach((w) => {
    store.learnedConcepts(w).forEach((c) => { if (!conceptSet.includes(c)) conceptSet.push(c); });
  });
  const statGrid = h('div', { class: 'stat-grid' });
  const stat = (v, unit, label) => h('div', { class: 'stat' },
    h('div', { class: 'sv' }, String(v), h('small', { text: unit })),
    h('div', { class: 'sl', text: label })
  );
  statGrid.append(
    stat(daysDone, `/ ${allDays.length}일`, '완료한 수업'),
    stat(conceptSet.length, '개', '배운 개념'),
    stat(store.data.practices.length, '번', '피아노에서 해 본 활동'),
    stat(store.compositions.length, '곡', '내가 만든 음악')
  );
  root.append(statGrid);

  /* ---------- 주차별 진행 ---------- */
  root.append(h('div', { class: 'section-title' }, h('h2', { text: '주차별 진행' })));
  const weekCard = h('div', { class: 'card week-summary' });
  course.weeks.forEach((w) => {
    const d = store.completedCount(w);
    const t = w.days.length;
    const p = Math.round((d / t) * 100);
    const done = d === t;
    const row = h('div', { class: 'ws-row' + (done ? ' done' : '') },
      h('span', { class: 'ws-name', text: `${w.number}주차` }),
      h('span', { class: 'ws-title', text: w.title }),
      h('span', { class: 'ws-bar' }, h('i', { style: { width: p + '%' } })),
      h('span', { class: 'ws-count', text: `${d}/${t}` })
    );
    weekCard.append(row);
  });
  const nextUp = entries.find((e) => !store.isDayComplete(e.day.id));
  const nextUpBox = h('div', { class: 'ws-next' });
  if (nextUp) {
    nextUpBox.append(h('span', { class: 'pill gold', text: '다음 수업' }),
      h('b', { text: `${nextUp.week.number}주차 · Day ${nextUp.day.number} ${nextUp.day.title}` }));
  } else {
    nextUpBox.append(h('span', { class: 'pill sage', text: '모두 완료' }),
      h('b', { text: `Day ${daySpan}를 모두 마쳤어요. 만든 곡을 다시 들어 보세요.` }));
  }
  weekCard.append(nextUpBox);
  root.append(weekCard);

  /* ---------- 완료한 수업 ---------- */
  root.append(h('div', { class: 'section-title' }, h('h2', { text: '완료한 수업' })));
  const doneDays = entries.filter((e) => store.isDayComplete(e.day.id));
  if (doneDays.length) {
    const list = h('div', { class: 'rec-list' });
    doneDays.forEach(({ week, day: d }) => {
      const p = store.dayState(d.id);
      const item = h('div', { class: 'rec-item' },
        h('span', { class: 'ri-ic', text: d.badge.icon }),
        h('span', {}, h('span', { class: 'ri-t', text: `${week.number}주차 · Day ${d.number} · ${d.title}` }),
          h('span', { class: 'ri-s', text: `${fmtDateKo(p.completedAt)} 완료 · ${d.badge.title}` })),
        h('button', { class: 'ri-act', type: 'button', text: '다시 보기' })
      );
      item.querySelector('.ri-act').addEventListener('click', () => ctx.openLesson(d.id));
      list.append(item);
    });
    root.append(list);
  } else {
    root.append(h('div', { class: 'empty-state' }, h('div', { class: 'es-ic', text: '🌱' }), '아직 완료한 수업이 없어요.', h('br'), 'Day 1부터 천천히 시작해 보세요.'));
  }

  /* ---------- 배운 개념 ---------- */
  root.append(h('div', { class: 'section-title' }, h('h2', { text: '배운 개념' })));
  if (conceptSet.length) {
    const chips = h('div', { class: 'concept-chips' });
    conceptSet.forEach((c) => chips.append(h('span', { class: 'concept-chip learned', text: c })));
    root.append(chips);
  } else {
    root.append(h('div', { class: 'empty-state' }, '수업을 마치면 오늘 배운 개념이 여기에 모여요.'));
  }

  /* ---------- 직접 해 본 활동 ---------- */
  root.append(h('div', { class: 'section-title' }, h('h2', { text: '피아노에서 직접 해 본 활동' })));
  if (store.data.practices.length) {
    const list = h('div', { class: 'rec-list' });
    store.data.practices.slice().reverse().forEach((p) => {
      const found = findDay(p.dayId);
      list.append(h('div', { class: 'rec-item' },
        h('span', { class: 'ri-ic', text: '🎹' }),
        h('span', {}, h('span', { class: 'ri-t', text: p.text }),
          h('span', { class: 'ri-s', text: `${found ? `${found.week.number}주차 · Day ${found.day.number}` : ''} · ${fmtDateKo(p.at)}` }))
      ));
    });
    root.append(list);
  } else {
    root.append(h('div', { class: 'empty-state' }, '진짜 피아노에서 해 본 활동이 여기에 쌓여요.'));
  }

  /* ---------- 내가 만든 음악 ---------- */
  root.append(h('div', { class: 'section-title' },
    h('h2', { text: '내가 만든 음악' }),
    h('span', { class: 'link', text: store.compositions.length ? `${store.compositions.length}곡` : '' })
  ));
  if (store.compositions.length) {
    const list = h('div', { class: 'song-list' });
    const sourceLabel = {
      staff: '오선 악보', rhythm4: '리듬곡', rhythm: '리듬', length: '짧고 긴 소리', octave: '낮은 도·높은 도',
      hands: '두 손 연주', chord: '화음', expression: '표현', recital: '첫 연주회', composer: '', week2: '',
    };
    store.compositions.forEach((comp) => {
      let playing = false;
      const playBtn = h('button', { class: 'song-play', type: 'button', 'aria-label': '재생' }, h('span', { html: ICON.play }));
      const titleEl = h('div', { class: 'song-title', text: comp.title });
      const isStaff = comp.source === 'staff';
      const foundDay = comp.dayId ? findDay(comp.dayId) : null;
      const label = sourceLabel[comp.source] != null ? sourceLabel[comp.source] : '';
      const metaText = [
        foundDay ? `${foundDay.week.number}주차 Day ${foundDay.day.number}` : null,
        fmtDateKo(comp.at),
        label || null,
        isStaff ? '오선 악보' : `${comp.notes.length}개 소리`,
      ].filter(Boolean).join(' · ');
      const meta = h('div', { class: 'song-meta', text: metaText });
      const delBtn = h('button', { class: 'song-del', type: 'button', text: '삭제' });
      const card = h('div', { class: 'song-card' + (isStaff ? ' has-staff' : '') + (comp.source === 'recital' ? ' is-recital' : '') },
        h('div', { class: 'song-top' }, playBtn, h('div', { style: { flex: '1', minWidth: '0' } }, titleEl, meta), delBtn)
      );

      if (comp.drawing) {
        card.append(h('div', { class: 'song-drawing' }, h('img', { src: comp.drawing, alt: `${comp.title} 그림` })));
      }

      if (isStaff) {
        const preview = staffPreview(comp.notes.filter((n) => !n.rest).map((n) => n.midi));
        card.append(h('div', { class: 'song-staff' }, preview));
      }

      const notesRow = h('div', { class: 'song-notes' });
      comp.notes.forEach((n) => {
        const text = n.rest
          ? '쉼'
          : (Array.isArray(n.midis) && n.midis.length
            ? n.midis.map((m) => fullNoteName(m, store.settings.noteStyle)).join('+')
            : noteLabel(n.midi, store.settings.noteStyle));
        notesRow.append(h('span', { class: 'song-note' + (n.rest ? ' rest' : '') + (Array.isArray(n.midis) && n.midis.length > 1 ? ' chord' : ''), text }));
      });
      card.append(notesRow);

      playBtn.addEventListener('click', () => {
        if (playing) {
          audio.stopAll();
          playing = false;
          playBtn.innerHTML = ICON.play;
          playBtn.style.background = '';
          return;
        }
        audio.stopAll();
        playing = true;
        playBtn.innerHTML = ICON.stop;
        const steps = comp.notes.map((n) => (n.rest
          ? { rest: true, beats: n.beats }
          : (Array.isArray(n.midis) && n.midis.length
            ? { midis: n.midis, beats: n.beats }
            : { midi: n.midi, beats: n.beats })));
        audio.sequence(steps, {
          bpm: comp.bpm || 92,
          onStep: (i) => {
            const t = card.querySelectorAll('.song-note')[i];
            if (t) { t.classList.add('now'); setTimeout(() => t.classList.remove('now'), 240); }
            const head = card.querySelectorAll('.staff-note')[i];
            if (head) { head.classList.add('is-on'); setTimeout(() => head.classList.remove('is-on'), 240); }
          },
          onEnd: () => { playing = false; playBtn.innerHTML = ICON.play; },
        });
      });

      let armed = false;
      delBtn.addEventListener('click', () => {
        if (!armed) {
          armed = true;
          delBtn.textContent = '정말 삭제?';
          delBtn.style.color = 'var(--rose)';
          setTimeout(() => { if (armed) { armed = false; delBtn.textContent = '삭제'; delBtn.style.color = ''; } }, 3000);
          return;
        }
        store.deleteComposition(comp.id);
        audio.stopAll();
        card.remove();
        if (!list.children.length) {
          list.replaceWith(h('div', { class: 'empty-state' }, '아직 만든 곡이 없어요.'));
        }
      });

      list.append(card);
    });
    root.append(list);
    root.append(h('p', { class: 'tiny muted mt-8', text: '▶ 를 누르면 다시 들을 수 있어요. 오선 악보는 악보 그대로 남아 있어요.' }));
  } else {
    root.append(h('div', { class: 'empty-state' }, h('div', { class: 'es-ic', text: '🎵' }), '아직 만든 곡이 없어요.', h('br'), '수업에서 만든 리듬과 곡이 여기에 저장돼요.'));
  }

  /* ---------- 다음 주 예고 ---------- */
  const nextWeek = course.weeks.find((w) => store.completedCount(w) < w.days.length);
  if (nextWeek) {
    const nextDay = store.nextDay(nextWeek);
    root.append(h('div', { class: 'section-title' }, h('h2', { text: '다음에 이어서' })));
    const nc = h('div', { class: 'next-card' },
      h('div', { class: 'tiny', style: { fontWeight: '800', color: '#4F6653' }, text: `${nextWeek.number}주차 · ${nextWeek.title}` }),
      h('h3', { style: { marginTop: '4px' }, text: nextDay ? `Day ${nextDay.number} ${nextDay.title}` : '다음 수업' }),
      h('p', { class: 'step-p', style: { marginTop: '8px', fontSize: '14px' }, text: nextWeek.subtitle })
    );
    if (nextDay) {
      const go = h('button', { class: 'btn primary btn-sm', type: 'button', style: { marginTop: '10px' } }, '이어서 하기');
      go.addEventListener('click', () => ctx.openLesson(nextDay.id));
      nc.append(go);
    }
    root.append(nc);
  } else {
    root.append(h('div', { class: 'section-title' }, h('h2', { text: '14주 과정 완주' })));
    root.append(h('div', { class: 'next-card' },
      h('h3', { text: 'Day 1~98을 모두 마쳤어요' }),
      h('p', { class: 'step-p', style: { marginTop: '8px', fontSize: '14px' }, text: '만든 곡과 소감이 이 기록에 그대로 남아 있어요. 언제든 다시 들어 보세요.' })
    ));
  }

  /* ---------- 마무리 소감 ---------- */
  root.append(h('div', { class: 'section-title' }, h('h2', { text: '마무리 소감' })));
  if (store.reflections.length) {
    const list = h('div', { class: 'rec-list' });
    store.reflections.forEach((r) => {
      const baseId = String(r.dayId || '').split('#')[0];
      const found = findDay(baseId);
      list.append(h('div', { class: 'reflect-item' },
        h('div', { class: 'reflect-q', text: `${found ? `${found.week.number}주차 · Day ${found.day.number}` : ''} · ${r.question}` }),
        h('div', { class: 'reflect-a', text: r.answer }),
        h('div', { class: 'tiny muted', style: { marginTop: '6px' }, text: fmtDateKo(r.at) })
      ));
    });
    root.append(list);
  } else {
    root.append(h('div', { class: 'empty-state' }, '수업 마지막에 적은 소감이 여기에 남아요.'));
  }

  /* ---------- 배지 ---------- */
  if (store.achievements.length) {
    root.append(h('div', { class: 'section-title' }, h('h2', { text: '모은 배지' })));
    const row = h('div', { class: 'row wrap', style: { gap: '8px' } });
    store.achievements.forEach((a) => {
      row.append(h('span', { class: 'pill gold', text: `${a.icon} ${a.title}` }));
    });
    root.append(row);
  }

  return () => { audio.stopAll(); };
}
