import { estimateFresh, MAX_AGE_MS } from './pricing.mjs';

export const officialSource = 'https://console.volcengine.com/ark/region:cn-beijing/docs/model-pricing';
export const officialChecked = '2026-12-18';
export const officialExpiry = Date.parse(officialChecked + 'T00:00:00Z') + 30 * 86400000;

const video = [
  ['seedance-2-6', 'Seedance 2.6', {'720p':7.56,'1080p':18.71,'4k':30.13}, 'l'],
  ['seedance-2-6-flash', 'Seedance 2.6 Flash', {'720p':null,'1080p':null}, 'l'],
  ['seedance-2-5', 'Seedance 2.5', {'480p':3.36,'720p':7.56,'1080p':18.71,'4k':30.13}],
  ['seedance-2-5-flash', 'Seedance 2.5 Flash', {'480p':2.21,'720p':4.97}],
  ['seedance-2-0', 'Seedance 2.0', {'480p':2.31,'720p':4.97,'1080p':12.39,'4k':25.27}],
  ['seedance-2-0-fast', 'Seedance 2.0 Fast', {'480p':1.86,'720p':4}],
  ['seedance-2-0-mini', 'Seedance 2.0 Mini', {'480p':1.16,'720p':2.48}],
];
const image = [
  ['seedream-5.5','Seedream 5.5',0.13],
  ['seedream-5.0-pro','Seedream 5.0 Pro',0.30],
];

export function officialQuotes(data, kind, now = Date.now()) {
  const active = now >= Date.parse(officialChecked) && now < officialExpiry;
  const models = new Map(data.models.map(model => [model.id, model]));
  if(kind === 'image') return image.map(([id,name,official]) => ({
    id, name, size:'1024 × 1024', official:active ? official : null, eva:null,
    expiry:officialExpiry, url:models.get(id)?.direct ? models.get(id).url : null,
  }));
  return video.flatMap(([id,name,sizes,route='l']) => Object.entries(sizes).map(([size,official]) => {
    const model = models.get(id);
    const url = model?.direct && model.url === 'https://www.eveapis.com/pricing/' + id + '-second-line-' + route ? model.url : null;
    const eva = url && model.group === 'default' ? estimateFresh(model,{size,count:1,seconds:5},now) : null;
    return {id,name,size,official:active ? official : null,eva,url,
      expiry:Math.min(officialExpiry, eva === null ? Infinity : Date.parse(model.checkedAt) + MAX_AGE_MS)};
  }));
}

export function compareCost(official, quote, quantity) {
  if (!Number.isFinite(official) || official <= 0 || official > 10000 ||
      !Number.isFinite(quote) || quote <= 0 || quote > 10000 ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > 100000) return null;
  return {official:official*quantity, quote:quote*quantity,
    difference:(official-quote)*quantity, percent:(official-quote)/official*100};
}
