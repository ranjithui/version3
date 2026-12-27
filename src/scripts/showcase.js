/** Our Stays showcase. One selected stay drives the slider, the details, the photos and the 3D model. */
export function showcase(root, calm) {
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const track = $('.slider-track'), cards = $$('.acc'), plan = $('[data-plan]'), still = $('.plan-still');
  const mod = (a, n) => ((a % n) + n) % n;
  let list = cards, cur = root.dataset.showcase, scene = null;
  root.classList.add('on');

  /* ---- photos ---- */
  const panelOf = (slug) => $(`[data-panel="${slug}"]`), labelsOf = (slug) => $(`[data-labels="${slug}"]`);
  const mark = (id) => {
    let key = null;
    $$('[data-area]', labelsOf(cur)).forEach((b) => { const is = b.dataset.photos.split(' ').includes(id); b.setAttribute('aria-pressed', is); if (is) key = b.dataset.area; });
    scene?.highlight(key);
  };
  const photo = (panel, to) => {
    const all = $$('[data-photo]', panel), was = all.findIndex((p) => p.classList.contains('on'));
    const i = typeof to === 'string' ? all.findIndex((p) => p.dataset.photo === to) : mod(was + to, all.length);
    if (i !== was) { all.forEach((p, k) => { p.classList.toggle('on', k === i); p.classList.toggle('was', k === was); }); $('[data-photo-at]', panel).textContent = i + 1; }
    $$('img', all[mod(i + 1, all.length)]).forEach((m) => { m.loading = 'eager'; });
    mark(all[i].dataset.photo);
  };
  $$('[data-panel]').forEach((p) => {
    $('[data-photo-prev]', p).addEventListener('click', () => photo(p, -1)); $('[data-photo-next]', p).addEventListener('click', () => photo(p, 1));
    const box = $('.sp-photos', p); let x = null, y = 0;
    box.addEventListener('touchstart', (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    box.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) photo(p, dx < 0 ? 1 : -1); }, { passive: true });
  });
  $$('[data-area]').forEach((b) => b.addEventListener('click', () => photo(panelOf(cur), b.dataset.photos.split(' ')[0])));

  /* ---- slider: `pos` glides to `goal`; every card is placed from its distance to `pos` ---- */
  let pos = 0, goal = 0, raf = 0, last = 0, W = 0, cw = 0, step = 0, fits = false;
  const near = (i) => { const n = list.length, d = i - pos; return n > 3 ? mod(d + n / 2, n) - n / 2 : d; };
  const place = () => {
    const n = list.length;
    list.forEach((c, i) => {
      const d = near(i), a = Math.abs(d), front = Math.max(0, 1 - a);
      const x = fits && n < 4 ? (i - (n - 1) / 2) * step : d * step + Math.sign(d) * Math.min(1, a) * cw * 0.035;
      c.style.transform = `translate3d(${(x - cw / 2).toFixed(1)}px,0,0) scale(${(0.93 + front * 0.11 - Math.max(0, a - 1) * 0.025).toFixed(3)})`;
      c.style.opacity = n > 3 ? Math.min(1, Math.max(0, (n / 2 - a) / 0.4)).toFixed(2) : 1;
      c.style.zIndex = Math.round(10 - a * 2);
    });
  };
  const frame = (t) => {
    const dt = Math.min(50, t - last || 16); last = t; pos += (goal - pos) * (1 - Math.exp(-dt * 0.0095));
    if (Math.abs(goal - pos) < 0.002) { pos = goal = mod(goal, list.length); raf = 0; } else raf = requestAnimationFrame(frame);
    place();
  };
  const glide = () => { if (calm) { pos = goal = mod(goal, list.length); return place(); } if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  const measure = () => {
    W = track.clientWidth; const gap = W < 620 ? 10 : 16;
    cw = W < 620 ? Math.min(310, W * 0.8) : Math.max(248, Math.min(310, (W - gap * 4) / 5 - 4)); step = cw + gap; fits = list.length * step <= W + gap;
    track.style.setProperty('--cw', `${cw}px`); place();
  };
  new ResizeObserver(measure).observe(track);

  /* ---- selection ---- */
  const select = (slug, { focus = false, instant = false } = {}) => {
    const i = list.findIndex((c) => c.dataset.slug === slug), changed = slug !== cur; cur = slug;
    goal = pos + near(i); if (instant) { pos = goal = i; place(); } else glide();
    cards.forEach((c) => { const is = c.dataset.slug === slug; c.setAttribute('aria-selected', is); c.tabIndex = is ? 0 : -1; if (is && focus) c.focus({ preventScroll: true }); });
    $$('[data-dot]').forEach((d) => d.classList.toggle('on', d.dataset.dot === slug));
    $$('[data-panel]').forEach((p) => p.classList.toggle('on', p.dataset.panel === slug));
    if (!changed) return;
    $$('[data-labels]').forEach((l) => { l.hidden = !scene || l.dataset.labels !== slug; });
    if (scene) scene.show(slug, labelsOf(slug)); else still.src = `${still.dataset.base}${slug}.webp`;
    mark($('[data-photo].on', panelOf(slug)).dataset.photo);
  };
  const move = (by, o) => { const i = list.findIndex((c) => c.dataset.slug === cur); select(list[mod(i + by, list.length)].dataset.slug, o); };
  $('[data-prev-stay]').addEventListener('click', () => move(-1)); $('[data-next-stay]').addEventListener('click', () => move(1));
  track.addEventListener('keydown', (e) => {
    const go = { ArrowLeft: () => move(-1, { focus: true }), ArrowRight: () => move(1, { focus: true }), Home: () => select(list[0].dataset.slug, { focus: true }), End: () => select(list.at(-1).dataset.slug, { focus: true }) }[e.key];
    if (go) { e.preventDefault(); go(); }
  });

  /* mouse drag and touch swipe; a drag never counts as a click */
  let from = null, start = 0, dragged = false, vx = 0, px = 0;
  track.addEventListener('pointerdown', (e) => { if (e.button) return; from = px = e.clientX; start = pos; dragged = false; vx = 0; });
  track.addEventListener('pointermove', (e) => {
    if (from === null) return; const dx = e.clientX - from;
    if (!dragged) { if (Math.abs(dx) < 7) return; dragged = true; track.setPointerCapture(e.pointerId); track.classList.add('dragging'); cancelAnimationFrame(raf); raf = 0; start = pos; from = e.clientX; px = e.clientX; return; }
    vx = 0.7 * vx + 0.3 * (e.clientX - px); px = e.clientX; pos = start - dx / step;
    if (list.length < 4) pos = Math.min(list.length - 0.7, Math.max(-0.3, pos)); goal = pos; place();
  });
  const drop = () => {
    if (from === null) return; from = null; if (!dragged) return; track.classList.remove('dragging'); track.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    let i = Math.round(pos - (vx / step) * 6); const at = list.findIndex((c) => c.dataset.slug === cur);
    if (list.length < 4) i = Math.min(list.length - 1, Math.max(0, i)); else if (mod(i, list.length) === at && Math.abs(pos - start) > 0.18) i += Math.sign(pos - start);
    select(list[mod(i, list.length)].dataset.slug); setTimeout(() => { dragged = false; }, 0);
  };
  track.addEventListener('pointerup', drop); track.addEventListener('pointercancel', drop); track.addEventListener('dragstart', (e) => e.preventDefault());
  cards.forEach((c) => c.addEventListener('click', () => { if (!dragged) select(c.dataset.slug); }));

  /* ---- category filter ---- */
  const filters = $$('[data-kind-filter]');
  filters.forEach((b) => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') return; const k = b.dataset.kindFilter;
    filters.forEach((x) => x.setAttribute('aria-pressed', x === b));
    list = cards.filter((c) => k === 'all' || c.dataset.kind === k);
    cards.forEach((c) => { c.hidden = !list.includes(c); }); $$('[data-dot]').forEach((d) => { d.hidden = !list.some((c) => c.dataset.slug === d.dataset.dot); });
    cancelAnimationFrame(raf); raf = 0; if (!calm) track.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,.84,.24,1)' });
    const next = list.some((c) => c.dataset.slug === cur) ? cur : list[0].dataset.slug;
    pos = goal = list.findIndex((c) => c.dataset.slug === next); measure(); select(next, { instant: true });
  }));

  pos = goal = list.findIndex((c) => c.dataset.slug === cur); measure();

  /* ---- slides move on by themselves until the guest does something; hovering or tabbing only holds them ---- */
  if (!calm) {
    const EVERY = 5000, TICK = 250, btn = $('[data-stay-pause]'), body = $('.show-body'); let off = false, seen = false, over = false, since = 0;
    const set = (v) => { off = v; since = 0; btn.classList.toggle('still', off); btn.setAttribute('aria-label', off ? 'Play the slides' : 'Pause the slides'); };
    btn.hidden = false; btn.addEventListener('click', () => set(!off));
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.7 }).observe($('.slider'));
    body.addEventListener('pointerenter', (e) => { over = e.pointerType === 'mouse'; }); body.addEventListener('pointerleave', () => { over = false; });
    const took = (e) => { if (!off && !e.target.closest('[data-stay-pause]') && e.target.closest('button, a, canvas, .slider-track, .sp-photos')) set(true); };
    root.addEventListener('click', took); root.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') took(e); }); track.addEventListener('keydown', (e) => { if (/^(Arrow(Left|Right)|Home|End)$/.test(e.key)) set(true); });
    setInterval(() => {
      if (off || !seen || dragged || document.hidden || document.querySelector('dialog[open]') || document.documentElement.classList.contains('intro-on')) return;
      const tabbing = $(':focus-visible'); if ((over && !btn.matches(':hover')) || (tabbing && tabbing !== btn)) return;
      since += TICK; if (since >= EVERY) { since = 0; move(1); }
    }, TICK);
  }

  /* ---- 3D: fetched only when the visitor gets near; the still picture stays if it cannot run ---- */
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return; o.disconnect();
    import('./plan3d.js').then((m) => m.createPlan(plan, calm)).then((s) => {
      scene = s; plan.classList.add('ready'); labelsOf(cur).hidden = false; scene.show(cur, labelsOf(cur)); mark($('[data-photo].on', panelOf(cur)).dataset.photo);
    }).catch(() => {});
  }, { rootMargin: '700px 0px' }).observe(plan);
}
