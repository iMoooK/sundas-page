export const EVA = 'https://www.eveapis.com';
export const links = {
  video: EVA + '/solutions/video-generation-api',
  image: EVA + '/solutions/image-generation-api',
  pricing: EVA + '/pricing',
  source: EVA + '/api/pricing',
  videoDocs: EVA + '/docs/video-generation',
  videoReference: EVA + '/docs/published/video-generation-api',
  imageDocs: EVA + '/docs/published/image-generation-api',
  async: EVA + '/docs/async-tasks',
  errors: EVA + '/docs/errors',
  signup: EVA + '/sign-up',
  start: EVA + '/docs/getting-started',
};

export const series = {
  seedance: { label:'Seedance', kind:'video', match:/^seedance-/, preferred:'seedance-2-5', topic:'seedance' },
  wan: { label:'Wan / HappyWan', kind:'video', match:/happywan|^wan/, preferred:'happywan', topic:'wan' },
  veo: { label:'Veo 3.1', kind:'video', match:/^veo/, preferred:'veo3.1-fast', topic:'veo' },
  minimax: { label:'MiniMax H3', kind:'video', match:/^h3-video|hailuo|minimax/, preferred:'h3-video', topic:'minimax' },
  midjourney: { label:'Midjourney V8.2', kind:'image', match:/^midjourney/, preferred:'midjourney', topic:'midjourney' },
  seedream: { label:'Seedream', kind:'image', match:/^seedream/, preferred:'seedream-5.5', topic:'seedream' },
  'gpt-image': { label:'GPT Image', kind:'image', match:/^gpt-image/, preferred:'gpt-image-2.6', topic:'gpt-image' },
  'nano-banana': { label:'Nano Banana', kind:'image', match:/gemini.*(banana|image)/, preferred:'gemini-3.1-flash-image', topic:'nano-banana' },
};

export function trackedLink(input, site, lang, page, placement, model) {
  const url = new URL(input);
  if (url.origin !== EVA) throw Error('Unexpected conversion target');
  url.searchParams.set('utm_source', site);
  url.searchParams.set('utm_medium', 'referral');
  url.searchParams.set('utm_campaign', 'eva_generation');
  url.searchParams.set('utm_content', [lang, page || 'home', placement, model].filter(Boolean).join('.'));
  return url.href;
}
