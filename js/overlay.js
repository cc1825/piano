/* ============================================================
   overlay.js — 완료 축하 카드
   ============================================================ */

import { h, confetti, ICON } from './ui.js';

export function openOverlay(node) {
  const o = document.getElementById('overlay');
  if (!o) return;
  o.innerHTML = '';
  o.append(node);
  o.hidden = false;
  document.body.style.overflow = 'hidden';
}

export function closeOverlay() {
  const o = document.getElementById('overlay');
  if (!o) return;
  o.hidden = true;
  o.innerHTML = '';
  document.body.style.overflow = '';
}

export function celebrate({ icon = '🎉', title, lines = [], actions = [] }) {
  const card = h('div', { class: 'done-card' });
  const conf = h('div', { class: 'confetti' });
  card.append(conf);
  card.append(h('div', { class: 'done-badge', text: icon }));
  card.append(h('h2', { class: 'done-title', text: title }));
  lines.forEach((l) => card.append(h('p', { class: 'done-sub', text: l })));
  const wrap = h('div', { class: 'done-actions' });
  actions.forEach((a, i) => {
    const b = h('button', {
      class: 'btn ' + (i === 0 ? 'primary' : 'ghost'),
      type: 'button',
    }, a.icon ? h('span', { html: ICON[a.icon] }) : null, a.label);
    b.addEventListener('click', () => { closeOverlay(); if (a.onClick) a.onClick(); });
    wrap.append(b);
  });
  card.append(wrap);
  openOverlay(card);
  confetti(conf, 26);
  return card;
}

export function bindOverlayDismiss() {
  const o = document.getElementById('overlay');
  if (!o) return;
  o.addEventListener('click', (e) => {
    if (e.target === o) closeOverlay();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !o.hidden) closeOverlay();
  });
}
