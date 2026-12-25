import {offers} from './budget.mjs';
import {questions} from '../../content/questions.mjs';
import { locales, translate, fromRow } from './i18n.mjs';
import { series, links } from './catalog.mjs';
import { guides } from '../../content/guides.mjs';
import { editorialDate, searchCopy } from '../../content/search-content.mjs';
import { guideDetails } from '../../content/workflows.mjs';

export const sites = {
  'lonemade.com': { type:'studio', brand:'Lonemade', defaultLang:'en', home:'/en/', locales:Object.keys(locales), domain:'lonemade.com' },
  't2do.cc': { type:'tool', brand:'t2do', defaultLang:'en', home:'/en/', locales:Object.keys(locales), domain:'t2do.cc' },
  'lonemade.cn': { type:'docs', brand:'Lonemade 开发指南', defaultLang:'zh-cn', home:'/', locales:['zh-cn'], domain:'lonemade.cn' },
};
export function currentSite() {
  const site = sites[import.meta.env.SITE_DOMAIN || 'lonemade.com'];
  if (!site) throw Error('Unrecognized SITE_DOMAIN');
  return site;
}
export const tools = [
  { key:'videoTool', slug:'tools/video-cost', mode:'video', kind:'video' },
  { key:'imageTool', slug:'tools/image-cost', mode:'image', kind:'image' },
  { key:'compare', slug:'tools/compare', mode:'compare', kind:'video' },
  { key:'comicTool', slug:'tools/ai-comic-cost', mode:'comic' },
  { key:'commerceTool', slug:'tools/ecommerce-cost', mode:'commerce' },
  { key:'usageTool', slug:'tools/usage-cost', mode:'usage' },
];
export const promptLibraryTool = { key:'promptLibrary', slug:'tools/prompts', type:'promptLibrary' };
export const toolNavigation = [...tools, promptLibraryTool];

export function topics(site) {
  return [...offers.filter(o=>o.site===site.type),...regularTopics(site)];
}
function regularTopics(site) {
  if (site.type === 'studio') return [
    ...questions.filter(q=>q.site==='studio'),
    { key:'home', slug:'', type:'studioHome' },
    { key:'video', slug:'models/video', type:'catalog', kind:'video' },
    { key:'image', slug:'models/image', type:'catalog', kind:'image' },
    ...Object.entries(series).map(([slug, info])=>({ title:info.label, slug:'models/'+slug, type:'model', model:slug, kind:info.kind })),
    { key:'videoCompare', slug:'compare/video', type:'compare', kind:'video' },
    { key:'imageCompare', slug:'compare/image', type:'compare', kind:'image' },
    { key:'comic', slug:'guides/ai-comics', type:'scenario', mode:'comic', modified:editorialDate, published:editorialDate },
    { key:'commerce', slug:'guides/ecommerce', type:'scenario', mode:'commerce', modified:editorialDate, published:editorialDate },
  ];
  if (site.type === 'tool') return [
    { key:'home', slug:'', type:'toolHome' },
    ...questions.filter(q=>q.site==='tool'),
    ...tools.map(tool => ({ ...tool, type:'calculator' })),
    promptLibraryTool,
  ];
  return [
    { key:'home', slug:'', type:'docsHome' },
    { slug:'video', key:'video', type:'docIndex', kind:'video' },
    { slug:'image', key:'image', type:'docIndex', kind:'image' },
    ...guides.map(guide=>({ slug:'guides/'+guide.slug, title:guide.title, desc:guide.desc, type:'guide', guide,
      published:guide.published||editorialDate, modified:guide.modified || (guideDetails[guide.slug] ? editorialDate : undefined) })),
  ];
}

export function pathFor(site, lang, route = '') {
  const segments = [site.type === 'docs' ? '' : lang, route].filter(Boolean);
  return segments.length ? '/' + segments.join('/') + '/' : '/';
}
export function titleFor(page, site, lang) {
  if(page.question)return fromRow(lang,page.question);
  if (page.title) return page.title;
  if (page.type === 'studioHome') return translate(lang, 'hero');
  if (page.type === 'toolHome') return translate(lang, 'toolHero');
  if (page.type === 'promptLibrary') return translate(lang, 'promptLibrary');
  if (page.type === 'docsHome') return '生视频与生图 API 开发实战';
  return translate(lang, page.key);
}
const firstSentence = text => text.split(/(?<=[.!?。！？])\s*/u)[0];
export function descFor(page, site, lang) {
  if(page.summary)return fromRow(lang,page.summary);
  if (page.desc) return page.desc;
  const editorial=searchCopy[page.model || page.mode];
  if (editorial && (page.type==='model'||page.type==='scenario')) return fromRow(lang,editorial.desc);
  if (page.type==='studioHome') return translate(lang,'heroDesc');
  if (page.type==='toolHome') return translate(lang,'toolDesc');
  if (page.type==='promptLibrary') return translate(lang,'promptLibraryMeta');
  if (page.type==='docsHome') return '文生图、图生视频、参考素材、异步轮询与失败恢复。通过可复制的示例接入 EVA API。';
  if (page.type==='docIndex') return page.kind==='video'
    ? '视频模型接入教程：Seedance 文生视频、图生视频与首尾帧、异步任务轮询与超时恢复，以及计费排查。含可复制的 Python、Node.js 与 cURL 示例。'
    : '图像模型接入教程：GPT Image 文生图、参考图与局部修改、电商商品图批量生成，以及报价排查。含可复制的请求示例与参数说明。';
  if (page.type==='calculator') return titleFor(page,site,lang)+' · '+(page.mode==='usage'?translate(lang,'usageNote'):firstSentence(translate(lang,'assumptions')));
  return titleFor(page,site,lang)+' · '+translate(lang,page.type==='compare'?'compareDesc':'catalogDesc');
}

export function searchTitleFor(page, site, lang) {
  const editorial=searchCopy[page.model || page.mode];
  if (editorial && (page.type==='model'||page.type==='scenario')) return fromRow(lang,editorial.title);
  if(page.type==='studioHome') return translate(lang,'studioMeta');
  if(page.type==='toolHome') return translate(lang,'toolMeta');
  const title=titleFor(page,site,lang);
  return page.type==='model'?title+' API · '+translate(lang,page.kind):title;
}

export function shareImageFor(page,site) {
  const topic=page.mode || page.guide?.slug;
  if(topic==='comic'||topic==='ai-comics') return '/media/storyboard.webp';
  if(topic==='commerce'||topic==='ecommerce'||topic==='image'||page.kind==='image'||page.guide?.kind==='image') return '/media/studio.webp';
  return '/media/canyon.webp';
}

export function targetFor(page, data) {
  if (page.type === 'guide') return page.guide.target;
  if (page.type === 'model') {
    const item=series[page.model];
    const example=data.models.find(model=> model.id===item.preferred);
    return example?.url || links[item.kind];
  }
  return links[page.kind] || links.pricing;
}
