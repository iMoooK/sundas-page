// The default-group public quote uses the platform's CNY conversion, documented by EVA.
export const CNY_PER_USD_CREDIT = 7.3;
export const MAX_AGE_MS = 48 * 60 * 60 * 1000;
const tier = (size, rate, extras = {}) => ({ size, rate, ...extras });

const videoPolicies = {
  'seedance-2-6-second-line-l': { sizes:['720p','1080p','4k'], min:4, max:30, reference:'included', ignoreReferenceSeconds:true, unit:'second' },
  'seedance-2-6-flash-second-line-l': { sizes:['720p','1080p'], min:4, max:30, reference:'included', ignoreReferenceSeconds:true, unit:'second' },
  'seedance-2-6-second-line-v': { sizes:['720p','1080p','4k'], min:4, max:30, reference:'tier', referenceSizes:['720p','1080p','4k'], unit:'second' },
  'seedance-2-6-flash-second-line-j': { sizes:['720p','1080p'], min:4, max:30, reference:'seconds', roundReference:true, unit:'second' },
  'seedance-2-5-second-line-v': { sizes: ['480p', '720p', '1080p', '4k'], min: 4, max: 30, reference: 'tier', unit: 'second' },
  'seedance-2-5-second-line-j': { sizes: ['480p', '720p', '1080p'], min: 4, max: 30, reference: 'seconds', unit: 'second' },
  'seedance-2-5-second-line-l': { sizes: ['480p', '720p', '1080p', '4k'], min: 4, max: 30, reference: 'included', referenceSizes:['480p','720p'], unit: 'second' },
  'seedance-2-5-flash-second-line-l': { sizes: ['480p', '720p'], min: 4, max: 30, reference: 'included', unit: 'second' },
  'seedance-2-0-second-line-l': { sizes: ['480p', '720p', '1080p', '4k'], min: 5, max: 15, reference: 'included', referenceSizes:['480p','720p'], unit: 'second' },
  'seedance-2-0-fast-second-line-l': { sizes: ['480p', '720p'], min: 5, max: 15, reference: 'included', unit: 'second' },
  'seedance-2-0-mini-second-line-l': { sizes: ['480p', '720p'], min: 5, max: 15, reference: 'included', unit: 'second' },
  'seedance-2-5-request-line-a': { sizes: ['720p'], min: 4, max: 30, reference: 'included', unit: 'request' },
  happywan: { sizes: ['480p', '720p', '1080p'], min: 4, max: 45, reference: 'seconds', unit: 'second' },
  'happywan-request': { sizes: ['480p', '720p', '1080p'], min: 4, max: 45, reference: 'seconds', unit: 'request' },
  'h3-video': { sizes: ['480p', '720p', '768p', '960p', '1080p'], min: 4, max: 30, reference: 'disabled', unit: 'second' },
  'gemini-omni-1.2-flash': { sizes:['360p','720p','1080p','4k'], min:3, max:15, reference:'included', unit:'request' },
};
const fixedVideo = {
  'veo3.1-fast': { sizes:['720p','1080p'], fixedDuration:true },
  'veo3.1-lite': { sizes:['720p','1080p'], fixedDuration:true },
  'viduq4-preview': { sizes:['480p','720p','1080p'], min:2,max:16 },
};
const imagePolicies = {
  'gpt-image-2-fast': { sizes:['1024x1024','1536x1024','1024x1536'],maxRefs:0,maxBatch:10 },
  'gemini-3-pro-image': { sizes: ['1K','2K','4K'], maxRefs: 14, maxBatch: 1 },
  'gemini-3.1-flash-image': { sizes: ['512','1K','2K','4K'], maxRefs: 14, maxBatch: 1 },
  'gemini-nano-banana-2.1': { sizes: ['1K','2K','4K'], maxRefs: 14, maxBatch: 1 },
  'gemini-3.1-flash-lite-image': { sizes: ['512','1K'], maxRefs: 14, maxBatch: 1 },
};
function onePrice(text) {
  const matches = [...text.matchAll(/¥\s*(\d+(?:\.\d+)?)\s*[／/]\s*张/g)];
  return matches.length === 1 ? Number(matches[0][1]) : null;
}
function amount(value) {
  return Number((Number(value) * CNY_PER_USD_CREDIT).toFixed(7));
}
function validRate(value) {
  return Number.isFinite(value) && value > 0 && value < 10000;
}

export function quoteRules(row, defaultMultiplier) {
  if (defaultMultiplier !== 1 || !row.enable_groups?.includes('default')) return null;
  const id = row.model_name;
  const expr = row.billing_expr || '';
  const video = videoPolicies[id];
  if (video) {
    if (row.billing_mode !== 'tiered_expr') return null;
    const number = '([0-9]+(?:\\.[0-9]+)?)';
    const simpleTier = new RegExp('tier\\("([a-z0-9-]+)", u\\("(seconds|videos)"\\) \\* ' + number + '(?: \\+ u\\("input_seconds"\\) \\* ' + number + ')?\\)', 'g');
    const rates = new Map([...expr.matchAll(simpleTier)].map((match) => [match[1], { meter: match[2], rate: amount(match[3]), input: match[4] ? amount(match[4]) : 0 }]));
    const remainder = expr.replace(simpleTier, '').replace(/u\("(resolution|has_reference_video)"\)\s*==\s*(?:"(?:360p|480p|720p|1080p|4k|768p|960p)"|true)/g, '');
    if (!/^[\s?:()]*$/.test(remainder)) return null;
    const tiers = video.sizes.map((size) => {
      const detail = rates.get(size);
      const withRef = rates.get(size + '-ref');
      return tier(size, detail?.rate, { input: detail?.input, refRate: withRef?.rate, meter: detail?.meter });
    });
    if (tiers.some((item) => !validRate(item.rate) || item.meter !== (video.unit === 'second' ? 'seconds' : 'videos') ||
      (video.reference === 'seconds' ? !validRate(item.input) : item.input !== 0))) return null;
    if (video.reference === 'tier' && !(video.referenceSizes || ['1080p','4k']).every(size => validRate(tiers.find(x=>x.size===size)?.refRate))) return null;
    return { kind: 'video', ...video, tiers };
  }
  if (fixedVideo[id] && row.billing_mode==='tiered_expr') {
    const match = /^tier\("video", u\("videos"\) \* ([\d.]+)\)$/.exec(expr);
    if(!match || !validRate(amount(match[1]))) return null;
    return {kind:'video',unit:'request',reference:'disabled',...fixedVideo[id],
      tiers:fixedVideo[id].sizes.map(size=>tier(size,amount(match[1])))};
  }
  if (imagePolicies[id] && !expr) {
    const rate = onePrice(row.description || '');
    if (!validRate(rate)) return null;
    return { kind: 'image', unit: 'image', ...imagePolicies[id],
      tiers: imagePolicies[id].sizes.map((size) => tier(size, rate, { input: 0 })) };
  }
  if (id==='gemini-nano-banana-3' && !expr) {
    const match=/1K[–-]4K\s*¥([\d.]+)[／/]张[、；，]\s*8K\s*¥([\d.]+)[／/]张/.exec(row.description || '');
    if(!match || !match.slice(1).map(Number).every(validRate)) return null;
    return {kind:'image',unit:'image',maxRefs:14,maxBatch:1,
      tiers:['1K','2K','4K','8K'].map(size=>tier(size,Number(size==='8K'?match[2]:match[1]),{input:0}))};
  }
  if (id==='midjourney' && row.billing_mode==='tiered_expr') {
    const matches=[...expr.matchAll(/tier\("relax", u\("tasks"\) \* ([\d.]+)\)/g)];
    const notes=/生图\/变化\/融合\/编辑：Relax\s*¥([\d.]+)/.exec(row.description || '');
    const rate=matches.length===1 ? amount(matches[0][1]) : 0;
    if(!validRate(rate)||!notes||Number(notes[1])!==rate) return null;
    return {kind:'image',unit:'image',maxRefs:4,maxBatch:1,outputsPerRequest:4,
      tiers:[tier('1K',rate,{input:0}),tier('2K',rate,{input:0})]};
  }
  if (/^gpt-image-2(?:\.[56](?:-sunburst|-flare)?)?$/.test(id) && row.billing_mode==='tiered_expr') {
    const tiers = [...expr.matchAll(/tier\("([124]k)", fixed\(([\d.]+)\)\)/g)];
    const syntax = expr.replace(/tier\("[124]k", fixed\([\d.]+\)\)/g,'PRICE');
    const longest = 'max(float(split(param("size"), "x")[0]), float(split(param("size"), "x")[1]))';
    const schema = '(has(param("size"), "x") ? ('+longest+' > 2048 ? PRICE : ('+longest+' > 1536 ? PRICE : PRICE)) : PRICE) * image_count';
    const rates=tiers.map(item=>amount(item[2]));
    const displayRates=[...(row.description||'').matchAll(/¥\s*([\d.]+)[／/]张/g)].map(item=>Number(item[1]));
    if(syntax!==schema||tiers.map(x=>x[1]).join(',')!=='4k,2k,1k,1k'||rates[2]!==rates[3]||
      !rates.every(n=>validRate(n)&&displayRates.includes(n))) return null;
    return {kind:'image',unit:'image',maxRefs:0,maxBatch:10,tiers:[
      tier('≤1536 px',rates[2],{input:0}),
      tier('1537–2048 px',rates[1],{input:0}),
      tier('>2048 px',rates[0],{input:0}),
    ]};
  }
  if (id === 'seedream-5.5' && row.billing_mode === 'tiered_expr') {
    const match = /^tier\("image", u\("input_images"\) \* ([\d.]+) \+ u\("images_1k"\) \* ([\d.]+) \+ u\("images_2k"\) \* ([\d.]+)\)$/.exec(expr);
    if (!match || !match.slice(1).map(amount).every(validRate)) return null;
    // Upstream docs and catalog text differ from the expression. A disagreement hides the estimate.
    const refs = /参考图\s*¥([\d.]+)/.exec(row.description || '');
    const sizes = [...(row.description || '').matchAll(/¥([\d.]+)[／/]张/g)].map(m => Number(m[1]));
    const [input, small, large] = match.slice(1).map(amount);
    if (!refs || Math.abs(Number(refs[1]) - input) > 0.000001 || !sizes.includes(small) || !sizes.includes(large)) return null;
    return { kind:'image', unit:'image', maxRefs:14, maxBatch:16, tiers:[tier('1K',small,{input}),tier('1.5K',small,{input}),tier('2K',large,{input})] };
  }
  return null;
}

export function estimate(rule, input) {
  if (!rule) return null;
  const { count, size, attempts = 1, seconds = 0, referenceSeconds = 0, referenceImages = 0, batch = 1 } = input;
  const selected = rule.tiers.find(item => item.size === size);
  if (!selected || !Number.isInteger(count) || count < 0 || count > 100000 ||
    !Number.isInteger(attempts) || attempts < 1 || attempts > 20) return null;
  if (count === 0) return 0;
  let result;
  if (rule.kind === 'video') {
    if ((!rule.fixedDuration && (!Number.isInteger(seconds) || seconds < rule.min || seconds > rule.max)) ||
      !Number.isFinite(referenceSeconds) || referenceSeconds < 0 ||
      (!rule.ignoreReferenceSeconds && referenceSeconds > (rule.max || 0)) ||
      (referenceSeconds > 0 && (rule.reference==='disabled' || (rule.referenceSizes && !rule.referenceSizes.includes(size))))) return null;
    if (rule.roundReference && referenceSeconds > 0 && referenceSeconds < 2) return null;
    const billedReference = rule.roundReference ? Math.round(referenceSeconds) : referenceSeconds;
    const rate = referenceSeconds > 0 ? selected.refRate ?? selected.rate : selected.rate;
    const units = rule.unit === 'second' ? seconds : 1;
    result = (rate * units + billedReference * (selected.input || 0)) * count * attempts;
  } else {
    if (!Number.isInteger(referenceImages) || referenceImages < 0 || referenceImages > rule.maxRefs ||
      !Number.isInteger(batch) || batch < 1 || batch > rule.maxBatch) return null;
    const requests = Math.ceil(count / (rule.outputsPerRequest || batch));
    result = (selected.rate * (rule.outputsPerRequest ? requests : count) + selected.input * referenceImages * requests) * attempts;
  }
  return Number.isFinite(result) ? Number(result.toFixed(7)) : null;
}

export function estimateFresh(record, input, now = Date.now()) {
  const checkedAt = Date.parse(record.checkedAt);
  return Number.isFinite(checkedAt) && now - checkedAt >= 0 && now - checkedAt <= MAX_AGE_MS
    ? estimate(record.rule, input) : null;
}

export function estimateSequence(record, input, sequence, now = Date.now()) {
  if(!sequence) return estimateFresh(record,input,now);
  if(record.rule?.fixedDuration) return null;
  const shots=sequence.trim().split(/[\s,，、]+/).map(piece=>{
    const match=/^(\d{1,3})(?:[x×*](\d{1,2}))?$/.exec(piece);
    return match ? [Number(match[1]), match[2] ? Number(match[2]) : input.attempts] : null;
  });
  if(shots.length!==input.count || shots.length>200 || shots.some(shot=>!shot)) return null;
  let sum=0;
  for (const [seconds,attempts] of shots) {
    const estimate=estimateFresh(record,{...input,count:1,seconds,attempts},now);
    if(estimate===null) return null;
    sum+=estimate;
  }
  return Number(sum.toFixed(7));
}
