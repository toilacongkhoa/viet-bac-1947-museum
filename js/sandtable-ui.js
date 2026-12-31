// Bảng điều khiển sa bàn. Chỉ nói chuyện với sa bàn qua API của js/sandtable.js.
const el = (tag, cls, attrs = {}, ...kids) => {
  const n = document.createElement(tag); if (cls) n.className = cls;
  for (const [k, v] of Object.entries(attrs)) k.startsWith('on') ? n.addEventListener(k.slice(2), v) : n.setAttribute(k, v);
  n.append(...kids); return n;
};
const icon = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<path d="${d}"/>`; return s; };
const PLAY = 'M7 4.5v15l13-7.5z', PAUSE = 'M6 5h4v14H6zM14 5h4v14h-4z', CLOSE = 'M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z', PREV = 'M15.5 5 8 12l7.5 7 1.4-1.5L11 12l5.9-5.5z', NEXT = 'M8.5 5 16 12l-7.5 7-1.4-1.5L13 12 7.1 6.5z';
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const LEGEND = [['french', 'Pháp tiến công'], ['retreat', 'Pháp rút lui'], ['viet', 'Ta tiến công'], ['battle', 'Trận đánh'], ['chute', 'Pháp nhảy dù'], ['atk', 'An toàn khu (ATK)']];

export function createSandTableUI({ table, root, onClose }) {
  const SPEEDS = [.5, 1, 2]; let speed = 1, step = -1, shown = false;
  const chip = el('span', 'st-phase'), date = el('span', 'st-date'), title = el('h2', 'st-title'), text = el('p', 'st-text');
  const story = el('div', 'st-story', { 'aria-live': 'polite', 'aria-atomic': 'true' }, el('div', 'st-meta', {}, chip, date), title, text);
  const playBtn = el('button', 'st-btn st-play', { type: 'button', onclick: () => (table.playing ? table.pause() : table.play()) }, icon(PLAY));
  const range = el('input', 'st-range', { type: 'range', min: 0, max: table.duration, step: .1, 'aria-label': 'Thời gian diễn biến', oninput: () => table.seek(range.value) });
  const ticks = el('div', 'st-ticks', { 'aria-hidden': 'true' }, ...table.steps.map((s) => { const i = el('i'); i.style.left = `${s.t / table.duration * 100}%`; return i; }));
  const time = el('span', 'st-time');
  const go = (i) => table.seek(table.steps[Math.min(table.steps.length - 1, Math.max(0, i))].t + .01);
  const prev = el('button', 'st-btn', { type: 'button', 'aria-label': 'Mốc trước', onclick: () => go(step - 1) }, icon(PREV));
  const next = el('button', 'st-btn', { type: 'button', 'aria-label': 'Mốc sau', onclick: () => go(step + 1) }, icon(NEXT));
  const speedBtns = SPEEDS.map((v) => el('button', 'st-btn st-speed', { type: 'button', 'aria-label': `Tốc độ ${String(v).replace('.', ',')} lần`, onclick: () => { speed = v; syncSpeed(); } }, `${String(v).replace('.', ',')}×`));
  const cycle = el('button', 'st-btn st-cycle', { type: 'button', onclick: () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; syncSpeed(); } });
  const steps = table.steps.map((s, i) => el('button', 'st-step', { type: 'button', 'aria-label': `Mốc ${i + 1}: ${s.title}`, title: s.title, onclick: () => go(i) }, el('span', '', {}, String(i + 1))));
  const names = el('button', 'st-btn st-names', { type: 'button', onclick: () => table.setLabels(!table.labels) }, 'Địa danh');
  const legendBox = el('ul', 'st-legend', { id: 'st-legend', 'aria-label': 'Chú giải' }, ...LEGEND.map(([k, t]) => el('li', '', {}, el('i', `st-key st-key-${k}`, { 'aria-hidden': 'true' }), t)), el('li', 'st-credit', {}, 'Bản đồ: © OpenStreetMap contributors, Terrain Tiles. Mũi tên đỏ chỉ hướng đánh tượng trưng.'));
  const legendBtn = el('button', 'st-btn st-legend-btn', { type: 'button', 'aria-controls': 'st-legend', 'aria-expanded': 'false', onclick: () => { const on = panel.classList.toggle('st-legend-open'); legendBtn.setAttribute('aria-expanded', on); } }, 'Chú giải');
  const close = el('button', 'st-btn st-close', { type: 'button', 'aria-label': 'Đóng sa bàn', onclick: () => { hide(); onClose?.(); } }, icon(CLOSE));
  const panel = el('section', 'st-panel', { 'aria-label': 'Sa bàn diễn biến chiến dịch', hidden: '' },
    legendBox, story,
    el('div', 'st-controls', {}, prev, playBtn, next, el('div', 'st-track', {}, range, ticks), time),
    el('div', 'st-extra', {}, el('div', 'st-steps', { role: 'group', 'aria-label': 'Chọn mốc' }, ...steps), el('div', 'st-tools', {}, el('div', 'st-speeds', { role: 'group', 'aria-label': 'Tốc độ' }, ...speedBtns), cycle, names, legendBtn)), close);
  root.append(panel);

  // Sa bàn nhận thời gian thật; tốc độ do bảng này nhân vào
  const baseUpdate = table.update;
  table.update = (dt) => baseUpdate.call(table, dt * speed);
  function syncSpeed() {
    speedBtns.forEach((b, i) => b.setAttribute('aria-pressed', SPEEDS[i] === speed));
    const s = `${String(speed).replace('.', ',')}×`; cycle.textContent = s; cycle.setAttribute('aria-label', `Tốc độ ${s}, bấm để đổi`);
  }
  let wasPlaying = null, sec = -1;
  function sync() {
    const t = table.time; let i = table.steps.length - 1; while (i > 0 && table.steps[i].t > t) i--;
    if (i !== step) {
      step = i; const s = table.steps[i];
      chip.textContent = s.phase; date.textContent = s.date; title.textContent = s.title; text.textContent = s.text; story.scrollTop = 0;
      steps.forEach((b, k) => { k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); b.classList.toggle('st-done', k < i); });
      prev.disabled = i === 0; next.disabled = i === table.steps.length - 1;
      range.setAttribute('aria-valuetext', `Mốc ${i + 1}, ${s.date}, ${s.title}`);
    }
    range.value = t; range.style.setProperty('--st-at', `${t / table.duration * 100}%`);
    if (Math.floor(t) !== sec) { sec = Math.floor(t); time.textContent = `${clock(t)} / ${clock(table.duration)}`; }
    if (table.playing !== wasPlaying) { wasPlaying = table.playing; playBtn.replaceChildren(icon(wasPlaying ? PAUSE : PLAY)); playBtn.setAttribute('aria-label', wasPlaying ? 'Tạm dừng' : 'Phát diễn biến'); story.setAttribute('aria-live', wasPlaying ? 'off' : 'polite'); }
    names.setAttribute('aria-pressed', table.labels);
  }
  const before = table.onchange, listen = (a) => { before?.(a); sync(); };
  table.onchange = listen;
  syncSpeed(); sync();

  function show() {
    if (shown) return; shown = true; panel.hidden = false;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) table.play();
    playBtn.focus({ preventScroll: true });
  }
  function hide() { if (!shown) return; shown = false; panel.hidden = true; table.pause(); }
  return { element: panel, show, hide, destroy() { hide(); if (table.onchange === listen) table.onchange = before; table.update = baseUpdate; panel.remove(); } };
}
