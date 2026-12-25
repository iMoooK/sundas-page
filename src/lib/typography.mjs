// SSR-safe word splitting for display headlines. The full sentence remains
// available through aria-label on the heading; spans only control reveal motion.
export function splitWords(text, lang = 'en') {
  // CJK display headlines reveal dictionary words, not single characters:
  // words stay whole (最適 / 合适 / 接入) while line breaks remain natural.
  if (/^(zh|ja)/i.test(lang)) {
    const closing = /^[、。，．！？：；」』）》〉】…ー〜]+$/u;
    const suffix = /^(?:[のかにをはがでともなへやゃゅょっ]|的|地|得|了|着|过|吗|呢|吧|啊|和|与|及|或|而|但|就|都|也|还|很|更|把|被|让|给|まで|より|から|など)$/u;
    const tokens = [];
    for (const { segment } of new Intl.Segmenter(lang, { granularity: 'word' }).segment(text)) {
      if (/^\s+$/.test(segment)) { tokens.push({ text: segment, space: true }); continue; }
      if ((closing.test(segment) || suffix.test(segment)) && tokens.length && !tokens.at(-1).space) {
        tokens[tokens.length - 1].text += segment;
        continue;
      }
      tokens.push({ text: segment, space: false });
    }
    return tokens;
  }
  return text.split(/(\s+)/).filter(Boolean).map(part => ({ text: part, space: /^\s+$/.test(part) }));
}

// Escape a heading and add zero-width break opportunities after punctuation.
// Paired with `word-break: keep-all`, CJK phrases wrap at natural pauses instead
// of splitting a word such as 接入 across two lines. Visible text is unchanged.
export function softBreak(text) {
  return String(text)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    // Only CJK full-width punctuation earns a zero-width break point. ASCII
    // commas/colons are left alone so numbers such as 1,000 stay intact.
    .replace(/([：、，。；！？])/g, '$1\u200b');
}
