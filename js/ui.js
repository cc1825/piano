/* ============================================================
   ui.js — 작은 DOM/표현 도우미
   ============================================================ */

export function h(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) node.setAttribute(k, '');
    else node.setAttribute(k, String(v));
  }
  const add = (kid) => {
    if (kid == null || kid === false) return;
    node.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  };
  kids.forEach((k) => Array.isArray(k) ? k.forEach(add) : add(k));
  return node;
}

export function guardianBlock(text) {
  if (!text) return null;
  return h('details', { class: 'guardian' },
    h('summary', {},
      h('span', { class: 'badge-guardian', text: '보호자' }),
      ' 지도 팁',
      h('span', { class: 'chev', html: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>' })
    ),
    h('div', { class: 'guardian-body', text })
  );
}

export const ICON = {
  play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.4L12 18V6L7.4 9.5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.2 6a8.5 8.5 0 0 1 0 12"/></svg>',
  spark: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2.5l2.2 6.1 6.1 2.2-6.1 2.2L12 19.1l-2.2-6.1L3.7 10.8l6.1-2.2z"/></svg>',
};

export function icon(name, size) {
  return h('span', {
    html: ICON[name] || '',
    style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' },
    'aria-hidden': 'true',
  });
}

export function fmtDateKo(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameYear = d.getFullYear() === now.getFullYear();
  const md = `${d.getMonth() + 1}월 ${d.getDate()}일`;
  return sameYear ? md : `${d.getFullYear()}년 ${md}`;
}

export function prefersReducedMotion() {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
}

export function confetti(host, count = 22) {
  if (prefersReducedMotion()) return;
  const colors = ['#D9954F', '#B4855B', '#7F9C82', '#E9C99B', '#5D6B78'];
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('i');
    bit.style.left = Math.random() * 100 + '%';
    bit.style.top = '-10px';
    bit.style.background = colors[i % colors.length];
    bit.style.animationDelay = (Math.random() * 0.5).toFixed(2) + 's';
    bit.style.transform = `rotate(${Math.random() * 180}deg)`;
    host.appendChild(bit);
    setTimeout(() => bit.remove(), 3400);
  }
}
