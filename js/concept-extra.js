/* ============================================================
   concept-extra.js — 2~4주차 개념 그림
   옥타브 · 오선 · 높은음자리표 · 악보 읽기 · 박/마디 · 음표 길이
   ============================================================ */

import { h } from './ui.js';
import { noteGlyph, createRhythmLine, patternToEvents } from './rhythm.js';
import { createStaff } from './staff.js';

function bars(rows) {
  const box = h('div', { class: 'cl-bars' });
  rows.forEach(([label, pct, cls]) => {
    box.append(h('div', { class: 'cl-bar-row' },
      h('span', { class: 'cl-bar-lb', text: label }),
      h('span', { class: 'cl-bar-track' }, h('i', { style: { width: pct + '%' }, class: cls || '' }))
    ));
  });
  return box;
}

export function extraConceptVisual(kind) {
  if (kind === 'octave') {
    const wrap = h('div', { class: 'cv-octave' });
    const row = h('div', { class: 'cv-oct-row' });
    [{ m: 48, label: '낮은 도', sub: 'C3' }, { m: 60, label: '가운데 도', sub: 'C4' }, { m: 72, label: '높은 도', sub: 'C5' }].forEach((c, i) => {
      row.append(h('div', { class: 'cv-oct-card' + (i === 2 ? ' high' : '') },
        h('b', { text: c.label }), h('span', { text: c.sub })
      ));
      if (i < 2) row.append(h('span', { class: 'cv-oct-arrow', text: '→' }));
    });
    wrap.append(row);
    wrap.append(bars([['낮은 도', 30, 'short'], ['가운데 도', 58, ''], ['높은 도', 86, 'long']]));
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '이름은 같아요' }),
      h('span', { text: '높이는 점점 높아져요' })
    ));
    return wrap;
  }

  if (kind === 'staffLines') {
    const wrap = h('div', { class: 'cv-staff-lines' });
    wrap.append(h('div', { class: 'cv-sl-row' },
      h('span', { class: 'cv-sl-lb', text: '오선 = 다섯 줄' }),
      h('span', { class: 'cv-sl-dots' }, [0, 1, 2, 3, 4].map(() => h('i')))
    ));
    wrap.append(h('div', { class: 'cv-sl-row' },
      h('span', { class: 'cv-sl-lb', text: '칸 = 네 곳' }),
      h('span', { class: 'cv-sl-dots spaces' }, [0, 1, 2, 3].map(() => h('i')))
    ));
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '↑ 위로 갈수록 높은 소리' }),
      h('span', { text: '↓ 아래로 갈수록 낮은 소리' })
    ));
    return wrap;
  }

  if (kind === 'clef') {
    const wrap = h('div', { class: 'cv-clef' });
    const withClef = createStaff({ notes: [60, 62, 64], labels: false, interactive: false, compact: true, maxNotes: 3, ariaLabel: '높은음자리표가 있는 오선' });
    const noClef = createStaff({ notes: [60, 62, 64], labels: false, interactive: false, compact: true, maxNotes: 3, showClef: false, ariaLabel: '높은음자리표가 없는 오선' });
    wrap.append(h('div', { class: 'cv-clef-pair' },
      h('div', { class: 'cv-clef-col' }, h('span', { class: 'cv-clef-cap', text: '기호가 있어요' }), withClef.el),
      h('div', { class: 'cv-clef-col' }, h('span', { class: 'cv-clef-cap', text: '기호가 없어요' }), noClef.el)
    ));
    wrap.append(h('div', { class: 'arrow-strip' }, h('span', { text: '높은음자리표 = 음이름을 읽는 기준' })));
    return wrap;
  }

  if (kind === 'staffKeyDE' || kind === 'staffKeyFG' || kind === 'miniSong') {
    const conf = {
      staffKeyDE: { notes: [60, 62, 64], labels: true, text: '도(덧줄) · 레(칸) · 미(첫째 줄)' },
      staffKeyFG: { notes: [60, 62, 64, 65, 67], labels: true, text: '도 → 레 → 미 → 파 → 솔, 한 자리씩' },
      miniSong: { notes: [67, 64, 64, 65, 62, 62, 60, 62], labels: true, text: '첫 음과 마지막 음을 먼저 찾아요' },
    }[kind];
    const wrap = h('div');
    const staff = createStaff({ notes: conf.notes, labels: conf.labels, interactive: false, compact: true, maxNotes: conf.notes.length, ariaLabel: '음표가 그려진 오선' });
    wrap.append(staff.el);
    wrap.append(h('div', { class: 'arrow-strip' }, h('span', { text: conf.text })));
    return wrap;
  }

  if (kind === 'scoreRead') {
    const wrap = h('div');
    const staff = createStaff({ notes: [60, 60, 64, 67], labels: true, interactive: false, compact: true, maxNotes: 4, ariaLabel: '반복과 이동을 보여 주는 오선' });
    wrap.append(staff.el);
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '같은 자리 = 같은 음 반복' }),
      h('span', { text: '위 자리 = 높은 음' })
    ));
    return wrap;
  }

  if (kind === 'pulse') {
    const wrap = h('div', { class: 'cv-pulse' });
    const row = h('div', { class: 'cv-pulse-row' });
    ['톡', '쉿', '톡', '쉿', '톡', '쉿', '톡', '쉿'].forEach((t, i) => {
      row.append(h('span', { class: 'cv-pulse-dot' + (t === '톡' ? ' on' : '') + (i % 4 === 0 ? ' strong' : ''), text: t }));
    });
    wrap.append(row);
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '소리가 없어도 박은 계속' }),
      h('span', { text: '일정한 간격으로 걸어요' })
    ));
    return wrap;
  }

  if (kind === 'measure') {
    const wrap = h('div', { class: 'cv-measure' });
    const m = h('div', { class: 'cv-measure-box' });
    [1, 2, 3, 4].forEach((b) => m.append(h('i', { class: b === 1 ? 'strong' : '', text: String(b) })));
    wrap.append(h('span', { class: 'cv-barline', text: '|' }), m, h('span', { class: 'cv-barline', text: '|' }));
    wrap.append(h('div', { class: 'arrow-strip' }, h('span', { text: '네 박 = 한 마디 (4/4 연습)' })));
    return wrap;
  }

  if (kind === 'rhythmPlan') {
    const wrap = h('div', { class: 'cv-plan' });
    [1, 2, 3, 4].forEach((n) => {
      wrap.append(h('div', { class: 'cv-plan-m' }, h('b', { text: `${n}마디` }), h('span', { text: '4박' })));
    });
    wrap.append(h('div', { class: 'arrow-strip' }, h('span', { text: '마디마다 4박 · 반복과 변화를 넣어요' })));
    return wrap;
  }

  if (kind === 'noteValues') {
    const row = h('div', { class: 'cv-values' });
    [['whole', '온음표', '4박'], ['half', '2분음표', '2박'], ['quarter', '4분음표', '1박']].forEach(([id, name, len]) => {
      row.append(h('div', { class: 'cv-value-card' },
        h('div', { class: 'cv-fig' }, noteGlyph(id, { height: 56 })),
        h('b', { text: name }),
        h('span', { text: `${len} · 4/4 연습 기준` })
      ));
    });
    const wrap = h('div');
    wrap.append(row);
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '4분음표 4개 = 4박' }),
      h('span', { text: '2분음표 2개 = 4박' }),
      h('span', { text: '온음표 1개 = 4박' })
    ));
    return wrap;
  }

  if (kind === 'eighthSplit') {
    const wrap = h('div');
    wrap.append(h('div', { class: 'cv-beatboxes' },
      [1, 2, 3, 4].map((b) => h('div', { class: 'cv-beatbox' },
        h('span', { class: 'cv-bb-num', text: `${b}박` }),
        h('div', { class: 'cv-bb-cells' }, h('i', { class: 'on' }), h('i', { class: 'on' }))
      ))
    ));
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '한 칸 = 8분음표(반 박)' }),
      h('span', { text: '두 칸을 채우면 1박' })
    ));
    return wrap;
  }

  if (kind === 'rests') {
    const wrap = h('div');
    const line = createRhythmLine({
      events: patternToEvents(['quarter', 'quarterRest', 'quarter', 'halfRest']),
      measures: 2, beatsPerMeasure: 2, labels: true, showBeats: true, showMeter: '4/4',
    });
    wrap.append(h('div', { class: 'cv-line' }, line.el));
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '쉼표에서는 소리를 내지 않아요' }),
      h('span', { text: '그래도 박자는 계속 흘러요' })
    ));
    return wrap;
  }

  if (kind === 'meter') {
    const wrap = h('div', { class: 'cv-meters' });
    [[2, '2/4'], [3, '3/4']].forEach(([n, label]) => {
      const row = h('div', { class: 'cv-meter' },
        h('span', { class: 'cv-meter-lb', text: label }),
        h('div', { class: 'cv-meter-dots' }, Array.from({ length: n }, (_, i) => h('i', { class: i === 0 ? 'strong' : '' })))
      );
      wrap.append(row);
    });
    wrap.append(h('div', { class: 'arrow-strip' }, h('span', { text: '첫 박을 조금 더 강하게 — 묶음의 느낌이 달라져요' })));
    return wrap;
  }

  if (kind === 'soundLength') {
    const wrap = h('div');
    wrap.append(bars([['짧게 눌렀다가 떼기', 26, 'short'], ['길게 누르고 있기', 88, 'long']]));
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '누르는 시간이 길면 소리도 더 오래 이어져요' }),
      h('span', { text: '오래 눌러도 점점 커지지는 않아요' })
    ));
    return wrap;
  }

  if (kind === 'rhythmScore') {
    const wrap = h('div');
    const line = createRhythmLine({
      events: patternToEvents(['quarter', 'eighth', 'eighth', 'half', 'quarter', 'quarterRest', 'quarter']),
      measures: 2, beatsPerMeasure: 4, labels: true, showBeats: true, showMeter: '4/4',
    });
    wrap.append(h('div', { class: 'cv-line' }, line.el));
    wrap.append(h('div', { class: 'arrow-strip' },
      h('span', { text: '음높이는 도 하나 — 길이만 읽어요' }),
      h('span', { text: '8분음표 2개 = 1박' })
    ));
    return wrap;
  }

  return null;
}
