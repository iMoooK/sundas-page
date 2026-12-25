// t2do interaction layer: cursor spotlight, active quote cycling, a fluid tool
// rail pill and a font refit for the big result. The calculator math itself
// remains in Calculator.astro.
export function initTool() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  // Cursor spotlight on the masthead (transform only, rAF-lerped).
  const masthead = document.querySelector<HTMLElement>('[data-tool-masthead]');
  const spotlight = masthead?.querySelector<HTMLElement>('.tool-spotlight');
  if (masthead && spotlight && finePointer && !reduce) {
    let targetX = 0, targetY = 0, currentX = 0, currentY = 0, frame = 0, seen = false;
    const tick = () => {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      spotlight.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`;
      frame = Math.abs(targetX - currentX) > 0.5 || Math.abs(targetY - currentY) > 0.5 ? requestAnimationFrame(tick) : 0;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(tick); };
    masthead.addEventListener('pointermove', event => {
      const box = masthead.getBoundingClientRect();
      targetX = event.clientX - box.left;
      targetY = event.clientY - box.top;
      if (!seen) { seen = true; currentX = targetX; currentY = targetY; spotlight.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`; }
      masthead.classList.add('is-lit');
      schedule();
    }, { passive: true });
    masthead.addEventListener('pointerleave', () => { masthead.classList.remove('is-lit'); }, { passive: true });
  }

  // Cycle a soft highlight across the live quote ribbon rows while idle.
  const ribbon = document.querySelector<HTMLElement>('.rate-ribbon');
  const rows = ribbon ? [...ribbon.querySelectorAll<HTMLElement>('.rate-ribbon-list a')] : [];
  if (ribbon && rows.length > 1 && !reduce) {
    let index = 0;
    let timer: number | undefined;
    let inView = true;
    let paused = false;
    const paint = () => rows.forEach((row, i) => row.classList.toggle('is-hot', i === index));
    const stop = () => { if (timer !== undefined) { window.clearInterval(timer); timer = undefined; } };
    const start = () => {
      if (timer !== undefined || !inView || paused || document.hidden) return;
      timer = window.setInterval(() => {
        if (document.hidden || paused || !inView) return;
        index = (index + 1) % rows.length;
        paint();
      }, 2200);
    };
    const pause = () => { paused = true; stop(); };
    const resume = () => { paused = false; start(); };
    paint();
    ribbon.addEventListener('pointerenter', pause);
    ribbon.addEventListener('pointerleave', resume);
    ribbon.addEventListener('focusin', pause);
    ribbon.addEventListener('focusout', resume);
    new IntersectionObserver(entries => {
      inView = entries[0]?.isIntersecting ?? true;
      if (inView) start(); else stop();
    }, { threshold: 0.2 }).observe(ribbon);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  }

  // Fluid dark pill gliding between tool rail links on hover/focus.
  const rail = document.querySelector<HTMLElement>('.tool-rail');
  const links = rail ? [...rail.querySelectorAll<HTMLAnchorElement>('a')] : [];
  if (rail && links.length) {
    const pill = document.createElement('span');
    pill.className = 'tool-rail-pill';
    pill.setAttribute('aria-hidden', 'true');
    rail.prepend(pill);
    rail.classList.add('rail-ready');
    const current = rail.querySelector<HTMLAnchorElement>('a.tool-current') || links[0];
    const place = (link: HTMLAnchorElement, instant = false) => {
      if (instant) pill.style.transition = 'none';
      pill.style.width = link.offsetWidth + 'px';
      pill.style.height = link.offsetHeight + 'px';
      pill.style.transform = `translate3d(${link.offsetLeft}px, ${link.offsetTop}px, 0)`;
      pill.style.opacity = '1';
      for (const item of links) item.classList.toggle('is-pill-target', item === link);
      if (instant) requestAnimationFrame(() => { pill.style.transition = ''; });
    };
    for (const link of links) {
      link.addEventListener('pointerenter', () => place(link));
      link.addEventListener('focus', () => place(link));
    }
    rail.addEventListener('pointerleave', () => place(current));
    rail.addEventListener('focusout', event => {
      if (!rail.contains(event.relatedTarget as Node)) place(current);
    });
    const reset = () => place(current, true);
    requestAnimationFrame(reset);
    window.addEventListener('resize', reset, { passive: true });
    if (document.fonts?.ready) document.fonts.ready.then(reset).catch(() => {});
  }

  const refit = () => window.dispatchEvent(new Event('resize'));
  if (document.fonts?.ready) document.fonts.ready.then(refit).catch(() => {});
  window.addEventListener('pageshow', refit);
}
