import { highlightCode, inferLanguage } from '../lib/highlight.mjs';

let installed = false;

function languageFor(pre: HTMLElement, code: HTMLElement) {
  const explicit = pre.dataset.codeKind;
  if (explicit) return explicit;
  const terminal = pre.closest('.terminal');
  const label = terminal?.querySelector<HTMLElement>('.terminal-head > span:nth-of-type(4)')?.textContent?.trim() || '';
  return inferLanguage(label, code.textContent || '');
}

function enhance(pre: HTMLElement) {
  const code = pre.querySelector<HTMLElement>('code');
  if (!code) return;
  // The homepage hero is already server-rendered line by line for its scan motion.
  if (code.querySelector('.request-line')) return;
  if (pre.closest('.prompt-copybox')) return;
  const language = languageFor(pre, code);
  if (!language || language === 'plain') return;
  const source = code.textContent || '';
  code.innerHTML = highlightCode(source, language);
}

export function setupCode() {
  if (installed) return;
  installed = true;
  document.querySelectorAll<HTMLElement>('.terminal pre, .worked-example pre, .limits pre, .seedance-prompt-note pre').forEach(enhance);
  document.addEventListener('sundas:code', event => {
    const target = event.target instanceof Element ? event.target.closest('pre') : null;
    if (target) enhance(target as HTMLElement);
  });
}
