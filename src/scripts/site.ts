import { setupCode } from './code';

const site = document.documentElement.dataset.site;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Language menus behave like real popovers: close on outside click and Escape.
for (const details of document.querySelectorAll<HTMLDetailsElement>('.language')) {
  document.addEventListener('pointerdown', event => {
    if (details.open && event.target instanceof Node && !details.contains(event.target)) details.open = false;
  });
  details.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      details.open = false;
      details.querySelector('summary')?.focus();
    }
  });
}

setupCode();

// Progressive enhancement: each publication loads only the interaction code it
// needs. GSAP is fetched only on Lonemade, never on the tool or docs sites.
if (site === 'tool') {
  import('./tool').then(module => module.initTool()).catch(() => {});
} else if (site === 'docs') {
  import('./docs').then(module => module.initDocs()).catch(() => {});
} else if (site === 'studio') {
  // Video playback is independent of GSAP and works on phones (lazy, muted,
  // off-screen paused). GSAP itself stays desktop-only and motion-safe.
  if (document.querySelector('[data-hero-video], [data-lazy-video], [data-hover-video]')) {
    import('./videos').then(module => module.initStudioVideos()).catch(() => {});
  }
  if (!reduceMotion.matches && window.matchMedia('(min-width: 901px)').matches && document.querySelector('[data-studio-stage], [data-reel], [data-reveal]')) {
    // Phones never download GSAP or the scroll module; they use native scroll.
    // Inner pages without motion targets never pay for the animation library.
    import('./studio').then(module => module.initStudio()).catch(() => {});
  }
}
