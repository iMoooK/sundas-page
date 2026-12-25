// Lonemade real-video playback. No GSAP here: hero and showcase clips are
// loaded from data-src only when eligible, paused off-screen, and every
// autoplaying loop can be paused with a real button. Reduced motion never
// autoplays; the user can still start a clip manually.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(pointer: fine)').matches;

function prepare(video: HTMLVideoElement) {
  if (video.dataset.videoReady === '1') return true;
  // Gallery clips may offer a 1600px desktop encode and a lighter mobile one.
  const sources = [...video.querySelectorAll<HTMLSourceElement>('source[data-src]')];
  const source = sources.find(item => !item.media || window.matchMedia(item.media).matches) || sources[0];
  const src = source?.dataset.src;
  if (!source || !src) return false;
  source.src = src;
  source.removeAttribute('data-src');
  video.muted = true;
  video.preload = 'auto';
  video.load();
  video.dataset.videoReady = '1';
  // Optional loop window: the couture hero skips its soft-focus close-up and
  // loops the sharper scenic / ink-vortex section instead.
  const loopStart = Number(video.dataset.loopStart || 0);
  const loopEnd = Number(video.dataset.loopEnd || 0);
  if (loopEnd > loopStart && video.dataset.loopBound !== '1') {
    video.dataset.loopBound = '1';
    let primed = false;
    video.addEventListener('loadedmetadata', () => {
      if (!primed) { primed = true; video.currentTime = loopStart; }
    }, { once: true });
    video.addEventListener('timeupdate', () => {
      if (primed && video.currentTime >= loopEnd) video.currentTime = loopStart;
    });
  }
  return true;
}

function bindToggle(button: HTMLButtonElement, video: HTMLVideoElement, options: { hiddenUntilPlaying?: boolean; userPaused?: () => boolean; setUserPaused?: (value: boolean) => void } = {}) {
  const label = button.querySelector<HTMLElement>('[data-video-toggle-label]');
  const paint = () => {
    const paused = video.paused;
    button.setAttribute('aria-pressed', String(!paused));
    button.classList.toggle('is-playing', !paused);
    if (label) label.textContent = paused ? (button.dataset.playLabel || '') : (button.dataset.pauseLabel || '');
    if (options.hiddenUntilPlaying) button.hidden = video.dataset.videoPlaying !== '1';
  };
  button.addEventListener('click', () => {
    if (video.paused) {
      options.setUserPaused?.(false);
      if (prepare(video)) video.play().catch(() => {});
    } else {
      options.setUserPaused?.(true);
      video.pause();
    }
  });
  video.addEventListener('playing', () => {
    video.dataset.videoPlaying = '1';
    paint();
  });
  video.addEventListener('play', paint);
  video.addEventListener('pause', paint);
  paint();
  return paint;
}

function setupHeroVideo() {
  const stage = document.querySelector<HTMLElement>('[data-studio-stage]');
  const video = stage?.querySelector<HTMLVideoElement>('[data-hero-video]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-hero-toggle]');
  if (!stage || !video || !toggle || reduceMotion.matches) return;
  if (!window.matchMedia('(min-width: 901px)').matches) return;

  let inView = true;
  let userPaused = false;
  let loaded = false;

  const paint = bindToggle(toggle, video, {
    hiddenUntilPlaying: true,
    setUserPaused: value => { userPaused = value; },
  });
  video.addEventListener('playing', () => { stage.classList.add('video-live'); paint(); });
  const start = () => {
    if (userPaused || !inView || document.hidden) return;
    if (!loaded) { if (!prepare(video)) return; loaded = true; }
    video.play().catch(() => {});
  };
  new IntersectionObserver(entries => {
    inView = entries[0]?.isIntersecting ?? true;
    if (inView) start(); else video.pause();
  }, { threshold: 0.12 }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); else start(); });
  // The element already shows its real video poster from first paint. Fetch
  // and play immediately so the poster hands off to live video seamlessly.
  const fail = () => stage.classList.add('video-failed');
  video.addEventListener('error', fail);
  for (const source of video.querySelectorAll('source')) source.addEventListener('error', fail);
  start();
  // Keep the button state accurate if narration or OS pauses playback.
  video.addEventListener('pause', () => { if (!userPaused) paint(); });
}

function setupLazyGallery() {
  const controllers: Array<{
    card: HTMLElement; video: HTMLVideoElement; toggle: HTMLButtonElement;
    ratio: number; loaded: boolean; userPaused: boolean; paint: () => void; ensurePlay: () => boolean;
  }> = [];
  let quiet = false;
  let manual: (typeof controllers)[number] | null = null;

  // Only one gallery clip autoplays at a time; leaving the viewport or
  // pressing pause stops it. A manual Play always wins until it is paused.
  const updateActive = () => {
    if (reduceMotion.matches) return;
    if (document.hidden || quiet) {
      if (document.hidden) for (const c of controllers) c.video.pause();
      return;
    }
    if (manual && manual.ratio <= 0.05) manual = null;
    const candidates = controllers.filter(c => c.ratio > 0.25 && !c.userPaused);
    const active = manual && manual.ratio > 0.05 && !manual.userPaused
      ? manual
      : [...candidates].sort((a, b) => b.ratio - a.ratio)[0] || null;
    for (const c of controllers) {
      if (c === active) c.ensurePlay();
      else if (!c.video.paused) c.video.pause();
    }
  };

  for (const card of document.querySelectorAll<HTMLElement>('.motion-card')) {
    const video = card.querySelector<HTMLVideoElement>('video[data-lazy-video]');
    const toggle = card.querySelector<HTMLButtonElement>('[data-video-toggle]');
    if (!video || !toggle) continue;
    const item = {
      card, video, toggle, ratio: 0, loaded: false, userPaused: false,
      paint: () => {},
      ensurePlay: () => { return false; },
    };
    item.paint = bindToggle(toggle, video, {
      setUserPaused: value => { item.userPaused = value; if (value) manual = null; },
    });
    item.ensurePlay = () => {
      if (item.userPaused || reduceMotion.matches) return false;
      if (!item.loaded) {
        if (!prepare(item.video)) return false;
        item.loaded = true;
      }
      item.video.play().catch(() => {});
      return true;
    };
    // Runs after bindToggle's own click listener.
    toggle.addEventListener('click', () => requestAnimationFrame(() => {
      item.paint();
      if (!item.video.paused) {
        quiet = false;
        manual = item;
        for (const other of controllers) if (other !== item) other.video.pause();
      } else {
        quiet = true;
        manual = null;
        for (const other of controllers) other.video.pause();
      }
      updateActive();
    }));
    controllers.push(item);
  }
  if (!controllers.length || reduceMotion.matches) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const item = controllers.find(c => c.card === entry.target);
      if (item) item.ratio = entry.isIntersecting ? entry.intersectionRatio : 0;
    }
    updateActive();
  }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
  for (const item of controllers) observer.observe(item.card);
  document.addEventListener('visibilitychange', updateActive);
}

function setupHoverVideos() {
  if (reduceMotion.matches || !finePointer) return;
  for (const video of document.querySelectorAll<HTMLVideoElement>('video[data-hover-video]')) {
    const link = video.closest<HTMLElement>('.reel-card-link');
    if (!link) continue;
    const start = () => {
      if (!prepare(video)) return;
      video.addEventListener('playing', () => link.classList.add('is-video-live'), { once: true });
      video.play().catch(() => {});
    };
    const stop = () => { video.pause(); };
    link.addEventListener('pointerenter', start);
    link.addEventListener('pointerleave', stop);
    link.addEventListener('focusin', start);
    link.addEventListener('focusout', stop);
  }
}

export function initStudioVideos() {
  setupHeroVideo();
  setupLazyGallery();
  setupHoverVideos();
}
