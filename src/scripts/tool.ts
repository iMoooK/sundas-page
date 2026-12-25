// t2do motion is deliberately quiet: the calculator owns the main interaction
// in Calculator.astro. Here we only re-fit the big output after webfonts settle.
export function initTool() {
  const refit = () => window.dispatchEvent(new Event('resize'));
  if (document.fonts?.ready) document.fonts.ready.then(refit).catch(() => {});
  window.addEventListener('pageshow', refit);
}
