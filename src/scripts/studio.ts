import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Lonemade is the only publication that loads GSAP, and only when the visitor
// has not asked for reduced motion. Everything below is transform/opacity based
// (plus one clip-path reveal) and reads server-rendered content in place.
export function initStudio() {
  const mm = gsap.matchMedia();
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2;

  // 1 · Cinematic hero: gentle pointer depth and scroll parallax.
  const stage = document.querySelector<HTMLElement>('[data-studio-stage]');
  if (stage) {
    mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
      const image = stage.querySelector<HTMLElement>('.hero-art .hero-media');
      const content = stage.querySelector<HTMLElement>('.studio-stage-content');
      if (!image) return;
      const cleanups: Array<() => void> = [];

      if (!coarse && !lowCores && content) {
        const imageX = gsap.quickTo(image, 'x', { duration: 1.1, ease: 'power3.out' });
        const imageY = gsap.quickTo(image, 'y', { duration: 1.1, ease: 'power3.out' });
        const copyX = gsap.quickTo(content, 'x', { duration: 1.3, ease: 'power3.out' });
        const copyY = gsap.quickTo(content, 'y', { duration: 1.3, ease: 'power3.out' });
        const onMove = (event: PointerEvent) => {
          const box = stage.getBoundingClientRect();
          const nx = (event.clientX - box.left) / box.width - 0.5;
          const ny = (event.clientY - box.top) / box.height - 0.5;
          imageX(nx * -18);
          imageY(ny * -14);
          copyX(nx * 7);
          copyY(ny * 5);
        };
        const onLeave = () => { imageX(0); imageY(0); copyX(0); copyY(0); };
        stage.addEventListener('pointermove', onMove, { passive: true });
        stage.addEventListener('pointerleave', onLeave, { passive: true });
        cleanups.push(() => {
          stage.removeEventListener('pointermove', onMove);
          stage.removeEventListener('pointerleave', onLeave);
        });
      }

      const scrollTween = gsap.to(image, {
        yPercent: 8,
        scale: 1.13,
        ease: 'none',
        scrollTrigger: { trigger: stage, start: 'top top', end: 'bottom top', scrub: true },
      });
      cleanups.push(() => {
        scrollTween.scrollTrigger?.kill();
        scrollTween.kill();
        gsap.set(image, { clearProps: 'transform' });
      });
      return () => cleanups.forEach(cleanup => cleanup());
    });
  }

  // 2 · Featured model reel: vertical scroll drives the horizontal film strip.
  const reel = document.querySelector<HTMLElement>('[data-reel]');
  const track = reel?.querySelector<HTMLElement>('[data-reel-track]');
  const progress = reel?.querySelector<HTMLElement>('[data-reel-progress]');
  if (reel && track) {
    mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      // Skip pinning if the reel fits without scrolling.
      const probe = distance();
      if (probe < 40) return;
      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: reel,
          start: 'top top',
          end: () => '+=' + Math.max(1, distance()),
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: self => {
            if (progress) progress.style.transform = `scaleX(${self.progress.toFixed(4)})`;
          },
          onLeave: () => { if (progress) progress.style.transform = 'scaleX(1)'; },
          onLeaveBack: () => { if (progress) progress.style.transform = 'scaleX(0)'; },
        },
      });
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        gsap.set(track, { clearProps: 'transform' });
        if (progress) progress.style.transform = '';
      };
    });
  }

  // 3 · Image mask reveals for editorial workflow cards.
  const revealItems = gsap.utils.toArray<HTMLElement>('[data-reveal="clip"]');
  for (const item of revealItems) {
    gsap.fromTo(item,
      { clipPath: 'inset(0 0 100% 0)', y: 26 },
      {
        clipPath: 'inset(0 0 0% 0)', y: 0, duration: 1.05, ease: 'power3.out',
        clearProps: 'clipPath,transform',
        scrollTrigger: { trigger: item, start: 'top 88%', once: true },
      });
  }

  // Recalculate once webfonts and images settle so pin spacing is exact.
  const refresh = () => ScrollTrigger.refresh();
  if (document.fonts?.ready) document.fonts.ready.then(() => requestAnimationFrame(refresh)).catch(() => {});
  window.addEventListener('load', () => requestAnimationFrame(refresh), { once: true });
  window.addEventListener('pagehide', () => mm.revert(), { once: true });
}
