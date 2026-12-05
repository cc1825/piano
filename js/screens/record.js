/* ============================================================
   screens/record.js — 학습 기록
   ============================================================ */

import { h, ICON, fmtDateKo } from '../ui.js';
import { audio, noteLabel } from '../audio.js';
import { week2Preview } from '../curriculum/week1.js';

export function renderRecord(root, ctx) {
  const { store, course } = ctx;
  const week = course.weeks[0];
  const stats = store.stats(week);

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
  const statGrid = h('div', { class: 'stat-grid' });
  const stat = (v, unit, label) => h('div', { class: 'stat' },
    h('div', { class: 'sv' }, String(v), h('small', { text: unit })),
    h('div', { class: 'sl', text: label })
  );
  statGrid.append(
    stat(stats.daysDone, `/ ${stats.daysTotal}일`, '완료한 수업'),
    stat(stats.concepts, '개', '배운 개념'),
    stat(stats.practices, '번', '피아노에서 해 본 활동'),
    stat(stats.songs, '곡', '내가 만든 음악')
  );
  root.append(statGrid);

  /* ---------- 완료한 수업 ---------- */
  root.append(h('div', { class: 'section-title' }, h('h2', { text: '완료한 수업' })));
  const doneDays = week.days.filter((d) => store.isDayComplete(d.id));
  if (doneDays.length) {
    const list = h('div', { class: 'rec-list' });
    doneDays.forEach((d) => {
      const p = store.dayState(d.id);
      const item = h('div', { class: 'rec-item' },
        h('span', { class: 'ri-ic', text: d.badge.icon }),
        h('span', {}, h('span', { class: 'ri-t', text: `Day ${d.number} · ${d.title}` }),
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
  const concepts = store.learnedConcepts(week);
  if (concepts.length) {
    const chips = h('div', { class: 'concept-chips' });
    concepts.forEach((c) => chips.append(h('span', { class: 'concept-chip learned', text: c })));
    root.append(chips);
  } else {
    root.append(h('div', { class: 'empty-state' }, '수업을 마치면 오늘 배운 개념이 여기에 모여요.'));
  }

  /* ---------- 직접 해 본 활동 ---------- */
  root.append(h('div', { class: 'section-title' }, h('h2', { text: '피아노에서 직접 해 본 활동' })));
  if (store.data.practices.length) {
    const list = h('div', { class: 'rec-list' });
    store.data.practices.slice().reverse().forEach((p) => {
      const day = week.days.find((d) => d.id === p.dayId);
      list.append(h('div', { class: 'rec-item' },
        h('span', { class: 'ri-ic', text: '🎹' }),
        h('span', {}, h('span', { class: 'ri-t', text: p.text }),
          h('span', { class: 'ri-s', text: `${day ? `Day ${day.number}` : ''} · ${fmtDateKo(p.at)}` }))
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
    store.compositions.forEach((comp) => {
      let playing = false;
      const playBtn = h('button', { class: 'song-play', type: 'button', 'aria-label': '재생' }, h('span', { html: ICON.play }));
      const titleEl = h('div', { class: 'song-title', text: comp.title });
      const meta = h('div', { class: 'song-meta', text: `${fmtDateKo(comp.at)} · ${comp.notes.length}개 소리` });
      const delBtn = h('button', { class: 'song-del', type: 'button', text: '삭제' });
      const card = h('div', { class: 'song-card' },
        h('div', { class: 'song-top' }, playBtn, h('div', { style: { flex: '1', minWidth: '0' } }, titleEl, meta), delBtn)
      );
      const notesRow = h('div', { class: 'song-notes' });
      comp.notes.forEach((n) => {
        notesRow.append(h('span', { class: 'song-note' + (n.rest ? ' rest' : ''), text: n.rest ? '쉼' : noteLabel(n.midi, store.settings.noteStyle) }));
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
        const steps = comp.notes.map((n) => ({ midi: n.rest ? null : n.midi, beats: n.beats, rest: n.rest }));
        audio.sequence(steps, {
          bpm: 92,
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
    root.append(h('p', { class: 'tiny muted mt-8', text: '곡을 누르면 ▶ 로 다시 들을 수 있어요.' }));
  } else {
    root.append(h('div', { class: 'empty-state' }, h('div', { class: 'es-ic', text: '🎵' }), '아직 만든 곡이 없어요.', h('br'), 'Day 7에서 첫 곡을 만들면 여기에 저장돼요.'));
  }

  /* ---------- 마무리 소감 ---------- */
  root.append(h('div', { class: 'section-title' }, h('h2', { text: '마무리 소감' })));
  if (store.reflections.length) {
    const list = h('div', { class: 'rec-list' });
    store.reflections.forEach((r) => {
      const day = week.days.find((d) => d.id === r.dayId);
      list.append(h('div', { class: 'reflect-item' },
        h('div', { class: 'reflect-q', text: `${day ? `Day ${day.number}` : ''} · ${r.question}` }),
        h('div', { class: 'reflect-a', text: r.answer }),
        h('div', { class: 'tiny muted', style: { marginTop: '6px' }, text: fmtDateKo(r.at) })
      ));
    });
    root.append(list);
  } else {
    root.append(h('div', { class: 'empty-state' }, '수업 마지막에 적은 소감이 여기에 남아요.'));
  }

  /* ---------- 다음에 배울 내용 ---------- */
  root.append(h('div', { class: 'section-title' }, h('h2', { text: '다음에 배울 내용' })));
  const next = h('div', { class: 'next-card' });
  next.append(h('span', { class: 'pill sage', text: `${week2Preview.number}주차 예고` }));
  next.append(h('h3', { style: { marginTop: '10px' }, text: week2Preview.title }));
  const list = h('ul', { class: 'next-list' });
  week2Preview.days.forEach((d) => {
    list.append(h('li', {}, h('span', { class: 'nd', text: `D${d.day}` }), h('span', {}, h('b', { text: d.title + ' · ' }), d.desc)));
  });
  next.append(list);
  next.append(h('p', { class: 'tiny', style: { marginTop: '12px', color: '#4F6653' }, text: week2Preview.note }));
  root.append(next);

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
