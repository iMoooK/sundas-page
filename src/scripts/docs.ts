// Lonemade 开发指南 · reading, code and API flow interactions.
// No dependency beyond the shared highlighter. All content is already in the
// DOM and stays readable if this module does not run.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function setupHeroRequest() {
  const demo = document.querySelector<HTMLElement>('[data-request-demo]');
  const lines = demo ? [...demo.querySelectorAll<HTMLElement>('.request-line')] : [];
  if (!demo || lines.length < 2 || reduceMotion.matches) return;
  let index = 0;
  let timer: number | undefined;
  let inView = false;
  let hovered = false;
  const paint = () => lines.forEach((line, i) => line.classList.toggle('is-active', i === index));
  const stop = () => { if (timer !== undefined) { window.clearInterval(timer); timer = undefined; } };
  const start = () => {
    if (timer !== undefined || !inView || hovered || document.hidden) return;
    timer = window.setInterval(() => {
      if (document.hidden) return;
      index = (index + 1) % lines.length;
      paint();
    }, 820);
  };
  paint();
  new IntersectionObserver(entries => {
    inView = entries[0]?.isIntersecting ?? false;
    if (inView) start(); else stop();
  }, { threshold: 0.25 }).observe(demo);
  demo.addEventListener('pointerenter', () => { hovered = true; stop(); });
  demo.addEventListener('pointerleave', () => { hovered = false; start(); });
  demo.addEventListener('focusin', () => { hovered = true; stop(); });
  demo.addEventListener('focusout', () => { hovered = false; start(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
}

function setupFlow() {
  const flow = document.querySelector<HTMLElement>('[data-flow]');
  if (!flow) return;
  const buttons = [...flow.querySelectorAll<HTMLButtonElement>('[data-flow-trigger]')];
  const links = [...flow.querySelectorAll<HTMLElement>('.flow-link')];
  if (!buttons.length) return;
  let index = 0;
  let timer: number | undefined;
  let inView = false;
  const paint = () => {
    buttons.forEach((button, i) => {
      const active = i === index;
      button.setAttribute('aria-pressed', String(active));
      button.classList.remove('is-ticking');
      if (active) {
        // Restart the progress bar on every step so it stays in sync with the timer.
        void button.offsetWidth;
        button.classList.add('is-ticking');
      }
    });
    links.forEach((link, i) => link.classList.toggle('is-live', i === index));
  };
  const stop = () => {
    if (timer !== undefined) { window.clearInterval(timer); timer = undefined; }
    flow.classList.remove('is-playing');
  };
  const start = () => {
    if (timer !== undefined || !inView || document.hidden || reduceMotion.matches) return;
    flow.classList.add('is-playing');
    timer = window.setInterval(() => {
      if (document.hidden) return;
      index = (index + 1) % buttons.length;
      paint();
    }, 2100);
  };
  paint();
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    index = i;
    paint();
    stop();
    start();
  }));
  new IntersectionObserver(entries => {
    inView = entries[0]?.isIntersecting ?? false;
    if (inView) start(); else stop();
  }, { threshold: 0.22 }).observe(flow);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  if (reduceMotion.matches) flow.classList.remove('is-playing');
}

function setupReading() {
  const articles = [...document.querySelectorAll<HTMLElement>('[data-doc-body]')];
  if (!articles.length) return;
  const bar = document.createElement('div');
  bar.className = 'reading-progress';
  bar.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('span');
  bar.append(fill);
  document.body.append(bar);
  let raf = 0;
  const update = () => {
    raf = 0;
    const article = articles[0];
    const rect = article.getBoundingClientRect();
    const span = window.innerHeight * 0.55;
    const total = Math.max(1, rect.height - span);
    // How far the reading line (slightly above the optical centre) has moved
    // through the article. Reaches 1 when the footer of the article arrives.
    const passed = Math.min(1, Math.max(0, (span * 0.45 - rect.top) / total));
    fill.style.transform = `scaleX(${passed.toFixed(4)})`;
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('load', schedule, { once: true });
  update();
}

function setupGuideToc() {
  const layout = document.querySelector<HTMLElement>('.docs-layout');
  const article = layout?.querySelector<HTMLElement>('[data-doc-body]');
  const sidebar = layout?.querySelector<HTMLElement>('.docs-sidebar');
  if (!layout || !article || !sidebar) return;

  const headings = [...article.querySelectorAll<HTMLElement>('h2')].filter(heading => {
    const text = heading.textContent?.trim();
    if (!text) return false;
    return !heading.closest('.doc-cta, .doc-sources, .seedance-sources, .lab, .guide-pager');
  });
  if (headings.length < 2) return;

  const items = headings.map((heading, index) => {
    const label = heading.textContent?.trim() || '';
    if (!heading.id) heading.id = `section-${index + 1}`;
    const anchor = document.createElement('a');
    anchor.className = 'heading-anchor';
    anchor.href = `#${heading.id}`;
    anchor.setAttribute('aria-label', '链接到本节');
    anchor.textContent = '#';
    heading.append(anchor);
    return { id: heading.id, label };
  });

  const buildLinks = (container: HTMLElement) => {
    for (const item of items) {
      const link = document.createElement('a');
      link.href = `#${item.id}`;
      link.dataset.toc = item.id;
      link.textContent = item.label;
      container.append(link);
    }
  };

  const nav = document.createElement('nav');
  nav.className = 'docs-toc';
  nav.setAttribute('aria-label', '本页目录');
  const title = document.createElement('strong');
  title.textContent = '本页目录';
  nav.append(title);
  buildLinks(nav);
  sidebar.prepend(nav);

  const mobile = document.createElement('details');
  mobile.className = 'docs-toc-mobile';
  const summary = document.createElement('summary');
  summary.textContent = '本页目录';
  const mobileNav = document.createElement('nav');
  mobileNav.setAttribute('aria-label', '本页目录');
  buildLinks(mobileNav);
  mobile.append(summary, mobileNav);
  article.before(mobile);

  const allTocLinks = [...layout.querySelectorAll<HTMLAnchorElement>('[data-toc]')];
  let active = '';
  const setActive = (id: string) => {
    if (!id || id === active) return;
    active = id;
    for (const link of allTocLinks) link.classList.toggle('is-active', link.dataset.toc === id);
  };

  let raf = 0;
  const update = () => {
    raf = 0;
    let current = items[0]?.id;
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top <= 148) current = heading.id;
      else break;
    }
    if (current) setActive(current);
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('hashchange', schedule);
  update();
}

// Reading progress is independent of TOC; only the first article on the page
// drives the bar (guide or story templates never share a page).
function setupStageDepth() {
  const stage = document.querySelector<HTMLElement>('[data-docs-stage]');
  const consoleBox = stage?.querySelector<HTMLElement>('.docs-console');
  const trace = stage?.querySelector<HTMLElement>('.docs-stage-trace');
  if (!stage || !consoleBox || reduceMotion.matches || !window.matchMedia('(pointer: fine)').matches) return;
  let targetX = 0, targetY = 0, currentX = 0, currentY = 0;
  let frame = 0;
  const tick = () => {
    currentX += (targetX - currentX) * 0.085;
    currentY += (targetY - currentY) * 0.085;
    consoleBox.style.transform = `translate3d(${(currentX * -9).toFixed(2)}px, ${(currentY * -6).toFixed(2)}px, 0)`;
    if (trace) trace.style.transform = `translate3d(${(currentX * 16).toFixed(2)}px, ${(currentY * 9).toFixed(2)}px, 0)`;
    frame = Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001 ? requestAnimationFrame(tick) : 0;
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(tick); };
  stage.addEventListener('pointermove', event => {
    const box = stage.getBoundingClientRect();
    targetX = (event.clientX - box.left) / box.width - 0.5;
    targetY = (event.clientY - box.top) / box.height - 0.5;
    schedule();
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { targetX = 0; targetY = 0; schedule(); }, { passive: true });
}

export function setupDocs() {
  setupHeroRequest();
  setupStageDepth();
  setupFlow();
  setupReading();
  setupGuideToc();
}

export function initDocs() {
  setupDocs();
  if (document.fonts?.ready) document.fonts.ready.then(() => window.dispatchEvent(new Event('resize'))).catch(() => {});
}
