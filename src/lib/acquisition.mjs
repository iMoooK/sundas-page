// Only recognized channels can override the browser referrer.
const sources = new Map(Object.entries({
  github:'github.com', chatgpt:'chatgpt.com', 'chat.openai.com':'chatgpt.com',
  gemini:'gemini.google.com', perplexity:'perplexity.ai', claude:'claude.ai',
  copilot:'copilot.microsoft.com', deepseek:'chat.deepseek.com',
  google:'google.com', bing:'bing.com', baidu:'baidu.com', reddit:'reddit.com',
  dev:'dev.to', medium:'medium.com', juejin:'juejin.cn', zhihu:'zhihu.com',
  youtube:'youtube.com', x:'x.com', budget_share:'budget.share'
}));
for (const host of [...sources.values()]) sources.set(host,host);

export function acquisition(search, referrer) {
  const params=new URLSearchParams(search);
  const channel=sources.get((params.get('utm_source')||'').toLowerCase());
  let host='';
  try { host=new URL(referrer).hostname; } catch { /* absent referrer */ }
  const via=channel || host;
  const tag=params.get('utm_content')||'';
  const slot=via==='github.com' && params.get('utm_campaign')==='sundas_page' &&
    /^(en|zh-cn)_(home|delivery|limits|seedance_prices|image_prices|guard|pricing|video_builder|image_builder|video_docs|image_docs|compare|video|python|node|products|batch|edit|story|minute|comic|retakes|resolution|recovery|(models|images)_(en|zh-cn|zh-tw|fr|ru|ja|vi))$/.test(tag) ? tag : '';
  return {via,slot};
}

export function budgetURL(location,fields){
  const url=new URL(location.pathname,location.origin);
  for(const [key,val] of fields){
    if(!/^(?:(?:image|video)(?:Model|Size|Count|Attempts|Seconds|ReferenceSeconds|ReferenceImages|Batch|Sequence)|items|imagesEach|clipsEach)$/.test(key)) continue;
    if(key.endsWith('Sequence') && !/^[\d\s,x×*，、]{0,1200}$/.test(val)) continue;
    url.searchParams.set(key,val);
  }
  url.searchParams.set('utm_source','budget_share');
  return url.href;
}
