/** Our Stays filters: cards that leave fade out, the ones that stay glide to their new place, new ones fade in. */
export function stays(root, calm) {
  const grid = root.querySelector('.stay-grid'), cards = [...grid.querySelectorAll('.stay')], guide = grid.querySelector('.stay-guide');
  const buttons = [...root.querySelectorAll('[data-stay-filter]')], count = root.querySelector('[data-stays-count]');
  const ease = 'cubic-bezier(.16,.84,.24,1)'; let turn = 0;
  const fits = (c, k) => k === 'all' || c.dataset.kind === k;
  const shown = () => [...cards, guide].filter((c) => c.offsetParent);
  const show = async (k) => {
    const mine = ++turn, n = cards.filter((c) => fits(c, k)).length;
    buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.stayFilter === k));
    count.textContent = `${n} stays to choose from.`;
    const swap = () => { grid.dataset.show = k; cards.forEach((c) => { c.hidden = !fits(c, k); }); };
    if (calm) return swap();
    const leaving = cards.filter((c) => !c.hidden && !fits(c, k)).map((c) => c.animate({ opacity: 0 }, { duration: 160, fill: 'forwards' }));
    // a timer, not the animation's own finish: that can stall while the page is in the background
    if (leaving.length) await new Promise((r) => setTimeout(r, 160));
    if (mine !== turn) return leaving.forEach((a) => a.cancel());
    const was = new Map(shown().map((c) => [c, c.getBoundingClientRect()])), h = grid.offsetHeight;
    grid.getAnimations().forEach((a) => a.cancel());
    swap(); leaving.forEach((a) => a.cancel());
    const now = shown().map((c) => [c, c.getBoundingClientRect()]), h2 = grid.offsetHeight;
    if (h !== h2) grid.animate([{ height: `${h}px` }, { height: `${h2}px` }], { duration: 480, easing: ease });
    now.forEach(([c, r]) => {
      const o = was.get(c);
      if (!o) c.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: ease });
      else if (o.left !== r.left || o.top !== r.top) c.animate([{ transform: `translate(${o.left - r.left}px,${o.top - r.top}px)` }, { transform: 'none' }], { duration: 520, easing: ease });
    });
  };
  buttons.forEach((b) => b.addEventListener('click', () => { if (b.getAttribute('aria-pressed') !== 'true') show(b.dataset.stayFilter); }));
}
