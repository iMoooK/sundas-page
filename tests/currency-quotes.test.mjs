import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';
import { datasets, priceFingerprint, snapshot } from '../scripts/prices.mjs';
import { normalize } from '../scripts/sync.mjs';
import { amountFromCny, cnyFromAmount, formatCny, formatInputAmount, siteCurrency } from '../src/lib/currency.mjs';
import { CNY_PER_USD_CREDIT, displayQuote, estimate, modelQuote, quoteRules } from '../src/lib/pricing.mjs';

const request=(rate,label='video')=>`tier("${label}", u("videos") * ${rate})`;
const second=(rate,label)=>`tier("${label}", u("seconds") * ${rate})`;
const fx=(id,kind,expression,amount,unit,size)=>[id,kind,expression,amount,unit,size];

// Public /api/pricing rows that had no calculator rule. Prices in this fixture
// are assertions only; production reads each rate from billing_expr/description.
const fixtures=[
  ['gemini-2.5-flash-image','image',null,0.03,'image','1 image','Google Gemini 2.5 Flash Image 生图，每次 1 张；按张计费，¥0.03／张。'],
  ['grok-imagine-image','image',null,0.04,'image','1K','文生图与图片编辑，每次输出 1 张。1K、2K 均为 ¥0.04/张，编辑另收 ¥0.01/张参考图。'],
  ['grok-imagine-image-2.0','image',null,0.07,'image','1K low','1K、1.5K、2K 的 low 档为 ¥0.07、¥0.07、¥0.09。每张参考图另收 ¥0.02。'],
  ['grok-imagine-video','video',null,0.07,'second','720p','480p ¥0.05/秒，720p ¥0.07/秒。参考图不额外收费。'],
  ['grok-imagine-video-1.5','video',null,0.09,'second','720p','480p ¥0.07/秒，720p ¥0.09/秒，1080p ¥0.22/秒。参考图不额外收费。'],
  ['grok-imagine-video-1.5-lite','video',null,0.08,'second','720p','480p ¥0.06/秒，720p ¥0.08/秒，1080p ¥0.13/秒。'],
  ['grok-imagine-video-1.5-xai','video',null,0.13,'second','720p','480p ¥0.09/秒，720p ¥0.13/秒，1080p ¥0.22/秒。参考图不额外收费。'],
  fx('tj-happywan-1080p','video',request(1.3616438356164384,'1080p'),9.94,'request','1080p'),
  fx('tj-happywan-480p','video',request(0.4410958904109589,'480p'),3.22,'request','480p'),
  fx('tj-happywan-720p','video',request(0.7671232876712328,'720p'),5.6,'request','720p'),
  fx('kling-4-5-second-line-l','video','u("resolution") == "480p" ? tier("480p", u("seconds") * 0.030136986301369864) : tier("1080p", u("seconds") * 0.08767123287671233)',0.64,'second','1080p'),
  fx('kling-4.5-preview','video','u("resolution") == "1080p" ? tier("1080p", u("seconds") * 0.09589041095890411) : tier("480p", u("seconds") * 0.036986301369863014)',0.7,'second','1080p'),
  fx('o-magi-2','video',request(0.5753424657534246,'1080p'),4.2,'request','1080p'),
  ...['h3-15s-landscape','h3-15s-portrait','h3-20s-landscape','h3-20s-portrait','h3-30s-landscape','h3-30s-portrait','h3-action','h3-atmosphere','h3-dialogue','h3-enhance','h3-enhance-fast','h3-keyframes','h3-lip-sync','h3-reference'].map(id=>fx(id,'video',request(0.0410958904109589),0.3,'request','video')),
  fx('h3-text-2k','video',request(0.06164383561643836),0.45,'request','video'),
  fx('muse-video-10s','video',request(0.080136986301369863),0.585,'request','video'),
  fx('muse-video-20s','video',request(0.160273972602739726),1.17,'request','video'),
  fx('muse-video-30s','video',request(0.231506849315068493),1.69,'request','video'),
  fx('muse-video-40s','video',request(0.302739726027397260),2.21,'request','video'),
  fx('muse-video-50s','video',request(0.373972602739726027),2.73,'request','video'),
  fx('muse-video-60s','video',request(0.445205479452054795),3.25,'request','video'),
  fx('muse-video-2','video',second(0.010958904109589041,'video'),0.08,'second','video'),
  fx('muse-video-v2-1080p','video',second(0.010958904109589041,'video'),0.08,'second','video'),
  fx('muse-video-v2-720p','video',second(0.008219178082191781,'video'),0.06,'second','video'),
  fx('pixverse-v7','video','u("resolution") == "480p" ? tier("480p", u("seconds") * 0.01643835616438356 + u("input_seconds") * 0.01643835616438356) : (u("resolution") == "720p" ? tier("720p", u("seconds") * 0.024657534246575342 + u("input_seconds") * 0.024657534246575342) : (u("resolution") == "1080p" ? tier("1080p", u("seconds") * 0.0410958904109589 + u("input_seconds") * 0.0410958904109589) : (tier("2k", u("seconds") * 0.0726027397260274 + u("input_seconds") * 0.0726027397260274))))',0.18,'second','720p'),
  fx('tj-sd2.0-1080p','video',second(0.03452054794520548,'1080p'),0.252,'second','1080p'),
  fx('tj-sd2.0-480p','video',second(0.021095890410958905,'480p'),0.154,'second','480p'),
  fx('tj-sd2.0-4k','video',second(0.04794520547945205,'4k'),0.35,'second','4k'),
  fx('tj-sd2.0-720p','video',second(0.028767123287671233,'720p'),0.21,'second','720p'),
  fx('tj-sd2.5-1080p','video',second(0.044109589041095895,'1080p'),0.322,'second','1080p'),
  fx('tj-sd2.5-480p','video',second(0.02493150684931507,'480p'),0.182,'second','480p'),
  fx('tj-sd2.5-4k','video',second(0.04986301369863014,'4k'),0.364,'second','4k'),
  fx('tj-sd2.5-720p','video',second(0.0326027397260274,'720p'),0.238,'second','720p'),
  fx('tj-sd2.5-flash-480p','video',second(0.023013698630136987,'480p'),0.168,'second','480p'),
  fx('tj-sd2.5-flash-720p','video',second(0.02684931506849315,'720p'),0.196,'second','720p'),
  fx('seedream-5.0-pro','image','u("layer_decomposition") == true ? tier("layer", u("extra_input_images") * 0.00210958904109589 + u("images_1k") * 0.01582191780821918 + u("images_2k") * 0.031643835616438361) : tier("image", u("extra_input_images") * 0.00210958904109589 + u("images_1k") * 0.031643835616438361 + u("images_2k") * 0.063287671232876722)',0.231,'image','1K'),
  fx('seedream-5.5','image','tier("image", u("input_images") * 0.004452054794520548 + u("images_1k") * 0.012465753424657534 + u("images_2k") * 0.02136986301369863)',0.091,'image','1K'),
  fx('seedream-5.5-overseas','image','u("quality") == "1K" ? tier("1K", u("image_count") * 0.010958904109589041) : tier("2K", u("image_count") * 0.01643835616438356)',0.08,'image','1K'),
  fx('wan3-720p-ac','video',request(0.4794520547945206),3.5,'request','video'),
  fx('wan3.0-video','video','u("resolution") == "480P" ? tier("480P", u("seconds") * 0.027216) : u("resolution") == "720P" ? tier("720P", u("seconds") * 0.054432) : tier("1080P", u("seconds") * 0.10880325)',0.3973536,'second','720P'),
  fx('wan3.0-video-prime','video','u("resolution") == "480P" ? tier("480P", u("seconds") * 0.0543996) : u("resolution") == "720P" ? tier("720P", u("seconds") * 0.1088073) : tier("1080P", u("seconds") * 0.2176146)',0.7942933,'second','720P'),
].map(row=>row.length===6?[...row,'']:row);

const publicRow=([id,kind,expression,amount,unit,size,description])=>({
  model_name:id,
  supported_endpoint_types:[kind==='video'?'openai_video':'openai_image'],
  enable_groups:['default'],billing_mode:expression?'tiered_expr':'description',
  billing_expr:expression,description,expected:{amount,unit,size},
});

// Exact public fields (reduced to the pricing-relevant subset) for the three
// Seedream rows whose top-level expressions must not be guessed from labels.
const seedreamRows = [
  {
    model_name:'seedream-5.5-overseas',
    description:'Seedream 5.5 海外版（BytePlus ModelArk），按张计费：1K ¥0.08/张、2K ¥0.12/张（默认 2K）。支持文生图与最多 10 张参考图生图，支持 1:1、4:3、3:4、16:9、9:16、3:2、2:3、21:9 画幅，不支持图层拆分。',
    billing_expr:'u("quality") == "1K" ? tier("1K", u("image_count") * 0.010958904109589041) : tier("2K", u("image_count") * 0.01643835616438356)',
    billing_plugin_variants:[],
  },
  {
    model_name:'seedream-5.0-pro',
    description:'Seedream 5.0 Pro 专业生图与透明图层拆解：支持 1K／1.5K／2K 及自定义宽x高像素（921,600–4,624,220 px），最多 14 张公网参考图（首张免费，第 2 张起 ¥0.0154／张）。普通生图 1K／1.5K ¥0.231／张、2K ¥0.462／张；开启图层拆解（provider_options.layer: true，自动层数）单价减半：1K／1.5K ¥0.1155／层、2K ¥0.231／层，多退少补。',
    billing_expr:'tier("image", fixed(0.07875)) * image_count',
    billing_plugin_variants:[{
      billing_expr:'u("layer_decomposition") == true ? tier("layer", u("extra_input_images") * 0.00210958904109589 + u("images_1k") * 0.01582191780821918 + u("images_2k") * 0.031643835616438361) : tier("image", u("extra_input_images") * 0.00210958904109589 + u("images_1k") * 0.031643835616438361 + u("images_2k") * 0.063287671232876722)',
    }],
  },
  {
    model_name:'seedream-5.5',
    description:'Seedream 5.5 官方生图与原生透明图层拆解：支持 1K／1.5K／2K 及自定义宽x高像素（921,600–4,624,220 px，宽高比 1:16–16:1），单次 1–16 张，支持最多 14 张公网参考图编辑与图层拆解（provider_options.layer: true，支持 layer_max_count 2–30，多退少补）。参考图 ¥0.025／张；输出 1K／1.5K ¥0.07／张、2K ¥0.12／张（普通生图与图层拆解同价）。',
    billing_expr:'tier("image", u("input_images") * 0.004452054794520548 + u("images_1k") * 0.012465753424657534 + u("images_2k") * 0.02136986301369863)',
    billing_plugin_variants:[{
      billing_expr:'tier("image", u("input_images") * 0.004452054794520548 + u("images_1k") * 0.012465753424657534 + u("images_2k") * 0.02136986301369863)',
    }],
  },
];

// Supplied verbatim from a real EVA public pricing response. Keep this as the
// direct input to displayQuote so tests exercise the fields production sees.
const realEvaRows = [
  {"model_name": "grok-imagine-image", "description": "文生图与图片编辑，每次输出 1 张。1K、2K 均为 ¥0.04/张，编辑另收 ¥0.01/张参考图，最多 5 张参考图。", "enable_groups": ["生图", "default"], "supported_endpoint_types": ["openai", "openai_image"], "tags": "图片,生图,Grok,catalog-name=Grok Imagine Image", "billing_plugin_variants": [{"billing_expr": "u(\"resolution\") == \"1k\" ? tier(\"1k\", u(\"image_count\") * 0.005479452054794520547945 + u(\"input_images\") * 0.001369863013698630136986) : tier(\"2k\", u(\"image_count\") * 0.005479452054794520547945 + u(\"input_images\") * 0.001369863013698630136986)", "billing_mode": "tiered_expr"}, {"billing_expr": "", "billing_mode": "ratio"}]},
  {"model_name": "wan3.0-video", "description": "通义万相 Wan 3.0 NSFW 标准版（DashScope 协议，按输出+参考输入总秒数计费）：480P ¥0.1987/秒（$0.027216/s）、720P ¥0.3974/秒（$0.054432/s）、1080P ¥0.7943/秒（$0.10880325/s）。支持 2–30 整数秒（支持 -1 智能时长，含参考视频时输入+输出合计 ≤30 秒），16:9 / 9:16 / 1:1 / 4:3 / 3:4 / adaptive 画幅；支持文生视频、首尾帧、多模态参考（最多 10 张参考图、5 段参考视频、5 段参考音频，音视频各合计 ≤15 秒，首尾帧与参考互斥）、文件/网页转视频及视频编辑与延长。", "billing_expr": "u(\"resolution\") == \"480P\" ? tier(\"480P\", u(\"seconds\") * 0.027216) : u(\"resolution\") == \"720P\" ? tier(\"720P\", u(\"seconds\") * 0.054432) : tier(\"1080P\", u(\"seconds\") * 0.10880325)", "billing_mode": "tiered_expr", "enable_groups": ["视频按秒", "default"], "supported_endpoint_types": ["openai", "openai-response", "openai-response-compact", "anthropic", "gemini", "openai-alpha-search", "openai_video"], "tags": "视频,NSFW,Wan,catalog-name=Wan 3.0 · NSFW · 标准版", "billing_plugin_variants": [{"billing_expr": "u(\"resolution\") == \"480P\" ? tier(\"480P\", u(\"seconds\") * 0.027216) : u(\"resolution\") == \"720P\" ? tier(\"720P\", u(\"seconds\") * 0.054432) : tier(\"1080P\", u(\"seconds\") * 0.10880325)", "billing_mode": "tiered_expr"}, {"billing_expr": "u(\"resolution\") == \"480p\" ? tier(\"480p\", (u(\"seconds\") + u(\"input_seconds\")) * 0.04) : u(\"resolution\") == \"720p\" ? tier(\"720p\", (u(\"seconds\") + u(\"input_seconds\")) * 0.08) : tier(\"1080p\", (u(\"seconds\") + u(\"input_seconds\")) * 0.16)", "billing_mode": "tiered_expr"}, {"billing_expr": "u(\"resolution\") == \"480P\" ? tier(\"480P\", u(\"seconds\") * 0.027216) : u(\"resolution\") == \"720P\" ? tier(\"720P\", u(\"seconds\") * 0.054432) : tier(\"1080P\", u(\"seconds\") * 0.10880325)", "billing_mode": "tiered_expr"}, {"billing_expr": "u(\"resolution\") == \"480P\" ? tier(\"480P\", u(\"seconds\") * 0.027216) : u(\"resolution\") == \"720P\" ? tier(\"720P\", u(\"seconds\") * 0.054432) : tier(\"1080P\", u(\"seconds\") * 0.10880325)", "billing_mode": "tiered_expr"}, {"billing_expr": "u(\"resolution\") == \"480p\" ? tier(\"480p\", u(\"seconds\") * 0.019767123287671233 + u(\"input_seconds\") * 0.019767123287671233) : (u(\"resolution\") == \"720p\" ? tier(\"720p\", u(\"seconds\") * 0.039534246575342466 + u(\"input_seconds\") * 0.039534246575342466) : tier(\"1080p\", u(\"seconds\") * 0.07906849315068493 + u(\"input_seconds\") * 0.07906849315068493))", "billing_mode": "tiered_expr"}]},
  {"model_name": "seedream-5.5", "description": "Seedream 5.5 官方生图与原生透明图层拆解：支持 1K／1.5K／2K 及自定义宽x高像素（921,600–4,624,220 px，宽高比 1:16–16:1），单次 1–16 张，支持最多 14 张公网参考图编辑与图层拆解（provider_options.layer: true，支持 layer_max_count 2–30，多退少补）。参考图 ¥0.025／张；输出 1K／1.5K ¥0.07／张、2K ¥0.12／张（普通生图与图层拆解同价）。", "billing_expr": "tier(\"image\", u(\"input_images\") * 0.004452054794520548 + u(\"images_1k\") * 0.012465753424657534 + u(\"images_2k\") * 0.02136986301369863)", "billing_mode": "tiered_expr", "enable_groups": ["生图", "default"], "supported_endpoint_types": ["openai", "openai_image", "image-generation"], "tags": "图片,catalog-name=Seedream 5.5 · 分档/图层拆解", "billing_plugin_variants": [{"billing_expr": "", "billing_mode": "tiered_expr"}, {"billing_expr": "tier(\"image\", u(\"input_images\") * 0.004452054794520548 + u(\"images_1k\") * 0.012465753424657534 + u(\"images_2k\") * 0.02136986301369863)", "billing_mode": "tiered_expr"}, {"billing_expr": "", "billing_mode": "tiered_expr"}, {"billing_expr": "", "billing_mode": "tiered_expr"}]},
  {"model_name": "wan3.0-video-prime", "description": "通义万相 Wan 3.0 Prime NSFW 高速版（DashScope 协议，按输出+参考输入总秒数计费）：480P ¥0.3971/秒（$0.0543996/s）、720P ¥0.7943/秒（$0.1088073/s）、1080P ¥1.5886/秒（$0.2176146/s）。支持 2–30 整数秒（支持 -1 智能时长，含参考视频时输入+输出合计 ≤30 秒），16:9 / 9:16 / 1:1 / 4:3 / 3:4 / adaptive 画幅；支持文生视频、首尾帧、多模态参考（最多 10 张参考图、5 段参考视频、5 段参考音频，音视频各合计 ≤15 秒，首尾帧与参考互斥）、文件/网页转视频及视频编辑与延长。", "billing_expr": "u(\"resolution\") == \"480P\" ? tier(\"480P\", u(\"seconds\") * 0.0543996) : u(\"resolution\") == \"720P\" ? tier(\"720P\", u(\"seconds\") * 0.1088073) : tier(\"1080P\", u(\"seconds\") * 0.2176146)", "billing_mode": "tiered_expr", "enable_groups": ["视频按秒", "default"], "supported_endpoint_types": ["openai", "openai-response", "openai-response-compact", "anthropic", "gemini", "openai-alpha-search", "openai_video"], "tags": "视频,NSFW,Wan,catalog-name=Wan 3.0 Prime · NSFW · 高速版", "billing_plugin_variants": [{"billing_expr": "u(\"resolution\") == \"480P\" ? tier(\"480P\", u(\"seconds\") * 0.0543996) : u(\"resolution\") == \"720P\" ? tier(\"720P\", u(\"seconds\") * 0.1088073) : tier(\"1080P\", u(\"seconds\") * 0.2176146)", "billing_mode": "tiered_expr"}, {"billing_expr": "u(\"resolution\") == \"480P\" ? tier(\"480P\", u(\"seconds\") * 0.0543996) : u(\"resolution\") == \"720P\" ? tier(\"720P\", u(\"seconds\") * 0.1088073) : tier(\"1080P\", u(\"seconds\") * 0.2176146)", "billing_mode": "tiered_expr"}, {"billing_expr": "u(\"resolution\") == \"480P\" ? tier(\"480P\", u(\"seconds\") * 0.0543996) : u(\"resolution\") == \"720P\" ? tier(\"720P\", u(\"seconds\") * 0.1088073) : tier(\"1080P\", u(\"seconds\") * 0.2176146)", "billing_mode": "tiered_expr"}, {"billing_expr": "u(\"resolution\") == \"480p\" ? tier(\"480p\", u(\"seconds\") * 0.0410958904109589 + u(\"input_seconds\") * 0.0410958904109589) : (u(\"resolution\") == \"720p\" ? tier(\"720p\", u(\"seconds\") * 0.08082191780821918 + u(\"input_seconds\") * 0.08082191780821918) : tier(\"1080p\", u(\"seconds\") * 0.07906849315068493 + u(\"input_seconds\") * 0.07906849315068493))", "billing_mode": "tiered_expr"}]},
  {"model_name": "doubao-seedream-5-0-pro-260628", "description": "Seedream 5.0 Pro 260628，普通生成每次 1 张，size 可选 1K、1.5K、2K 或自定义宽x高。image 最多 10 张参考图。图层拆分请传 1 张图并设 layer_decomposition=true。按实际输出像素逐张计费，≤261 万像素普通 ¥0.21/张、拆层 ¥0.105/层，超过 261 万像素普通 ¥0.42/张、拆层 ¥0.21/层。参考图不另收费。", "billing_expr": "u(\"layer_decomposition\") == true ? tier(\"layer\", u(\"images_up_to_1_5k\") * 0.014383561643835616 + u(\"images_above_1_5k\") * 0.028767123287671233) : tier(\"image\", u(\"images_up_to_1_5k\") * 0.028767123287671233 + u(\"images_above_1_5k\") * 0.057534246575342466)", "billing_mode": "tiered_expr", "enable_groups": ["default", "生图"], "supported_endpoint_types": ["openai", "openai_image"], "tags": "图片,catalog-name=Seedream 5.0 Pro · 260628", "billing_plugin_variants": []},
  {"model_name": "gemini-2.5-flash-image", "description": "Google Gemini 2.5 Flash Image 高性价比生图与参考图编辑，每次 1 张，支持最多 3 张参考图；按张计费，¥0.03／张。", "enable_groups": ["default", "生图"], "supported_endpoint_types": ["openai", "openai_image"], "tags": "图片,catalog-name=Gemini 2.5 Flash Image", "billing_plugin_variants": [{"billing_expr": "tier(\"image\", u(\"image_count\") * 0.00410958904109589)", "billing_mode": "tiered_expr"}, {"billing_expr": "", "billing_mode": "tiered_expr"}]},
  {"model_name": "seedream-5.5-overseas", "description": "Seedream 5.5 海外版（BytePlus ModelArk），按张计费：1K ¥0.08/张、2K ¥0.12/张（默认 2K）。支持文生图与最多 10 张参考图生图，支持 1:1、4:3、3:4、16:9、9:16、3:2、2:3、21:9 画幅，不支持图层拆分。", "billing_expr": "u(\"quality\") == \"1K\" ? tier(\"1K\", u(\"image_count\") * 0.010958904109589041) : tier(\"2K\", u(\"image_count\") * 0.01643835616438356)", "billing_mode": "tiered_expr", "enable_groups": ["生图", "default"], "supported_endpoint_types": ["openai", "openai-response", "openai-response-compact", "anthropic", "gemini", "openai-alpha-search", "openai_image"], "tags": "图片,海外版,catalog-name=Seedream 5.5 · 海外版", "billing_plugin_variants": []},
  {"model_name": "seedream-5.0-pro", "description": "Seedream 5.0 Pro 专业生图与透明图层拆解：支持 1K／1.5K／2K 及自定义宽x高像素（921,600–4,624,220 px），最多 14 张公网参考图（首张免费，第 2 张起 ¥0.0154／张）。普通生图 1K／1.5K ¥0.231／张、2K ¥0.462／张；开启图层拆解（provider_options.layer: true，自动层数）单价减半：1K／1.5K ¥0.1155／层、2K ¥0.231／层，多退少补。", "billing_expr": "tier(\"image\", fixed(0.07875)) * image_count", "billing_mode": "tiered_expr", "enable_groups": ["生图", "default"], "supported_endpoint_types": ["openai", "openai-response", "openai-response-compact", "anthropic", "gemini", "openai-alpha-search", "openai_image"], "tags": "图片,catalog-name=Seedream 5.0 Pro · 图层半价", "billing_plugin_variants": [{"billing_expr": "", "billing_mode": "tiered_expr"}, {"billing_expr": "u(\"layer_decomposition\") == true ? tier(\"layer\", u(\"extra_input_images\") * 0.00210958904109589 + u(\"images_1k\") * 0.01582191780821918 + u(\"images_2k\") * 0.031643835616438361) : tier(\"image\", u(\"extra_input_images\") * 0.00210958904109589 + u(\"images_1k\") * 0.031643835616438361 + u(\"images_2k\") * 0.063287671232876722)", "billing_mode": "tiered_expr"}, {"billing_expr": "", "billing_mode": "tiered_expr"}]},
  {"model_name": "grok-imagine-video-1.5", "description": "4–15 秒，支持文生视频、首帧、首尾帧和 1–14 张参考图。480p ¥0.07/秒，720p ¥0.09/秒，1080p ¥0.22/秒。参考图不额外收费。", "enable_groups": ["视频按秒", "default"], "supported_endpoint_types": ["openai", "openai_video"], "tags": "视频,视频按秒,Grok,catalog-name=Grok Imagine Video 1.5", "billing_plugin_variants": [{"billing_expr": "", "billing_mode": "ratio"}, {"billing_expr": "u(\"resolution\") == \"480p\" ? tier(\"480p\", u(\"seconds\") * 0.009589041095890410958904) : u(\"resolution\") == \"720p\" ? tier(\"720p\", u(\"seconds\") * 0.012328767123287671232877) : tier(\"1080p\", u(\"seconds\") * 0.030136986301369863013699)", "billing_mode": "tiered_expr"}, {"billing_expr": "", "billing_mode": "ratio"}, {"billing_expr": "", "billing_mode": "ratio"}, {"billing_expr": "", "billing_mode": "ratio"}]},
  {"model_name": "grok-imagine-image-2.0", "description": "文生图与图片编辑，每次输出 1 张。1K、1.5K、2K 的 low 档为 ¥0.07、¥0.07、¥0.09，medium 档为 ¥0.09、¥0.10、¥0.12。每张参考图另收 ¥0.02，最多 5 张。auto 文生图按 low、有参考图按 medium。", "enable_groups": ["生图", "default"], "supported_endpoint_types": ["openai", "openai_image"], "tags": "图片,生图,Grok,catalog-name=Grok Imagine Image 2.0", "billing_plugin_variants": [{"billing_expr": "u(\"resolution\") == \"1k\" && u(\"quality\") == \"low\" ? tier(\"1k low\", u(\"image_count\") * 0.009589041095890410958904 + u(\"input_images\") * 0.002739726027397260273973) : u(\"resolution\") == \"1.5k\" && u(\"quality\") == \"low\" ? tier(\"1.5k low\", u(\"image_count\") * 0.009589041095890410958904 + u(\"input_images\") * 0.002739726027397260273973) : u(\"resolution\") == \"2k\" && u(\"quality\") == \"low\" ? tier(\"2k low\", u(\"image_count\") * 0.012328767123287671232877 + u(\"input_images\") * 0.002739726027397260273973) : u(\"resolution\") == \"1k\" && u(\"quality\") == \"medium\" ? tier(\"1k medium\", u(\"image_count\") * 0.012328767123287671232877 + u(\"input_images\") * 0.002739726027397260273973) : u(\"resolution\") == \"1.5k\" && u(\"quality\") == \"medium\" ? tier(\"1.5k medium\", u(\"image_count\") * 0.013698630136986301369863 + u(\"input_images\") * 0.002739726027397260273973) : tier(\"2k medium\", u(\"image_count\") * 0.016438356164383561643836 + u(\"input_images\") * 0.002739726027397260273973)", "billing_mode": "tiered_expr"}, {"billing_expr": "", "billing_mode": "ratio"}]},
  {"model_name": "grok-imagine-video-1.5-xai", "description": "4–15 秒，支持文生视频、首帧、首尾帧和 1–14 张参考图。480p ¥0.09/秒，720p ¥0.13/秒，1080p ¥0.22/秒。参考图不额外收费。", "enable_groups": ["视频按秒", "default"], "supported_endpoint_types": ["openai", "openai_video"], "tags": "视频,视频按秒,Grok,catalog-name=Grok Imagine Video 1.5 XAI", "billing_plugin_variants": [{"billing_expr": "u(\"resolution\") == \"480p\" ? tier(\"480p\", u(\"seconds\") * 0.012328767123287671232877) : u(\"resolution\") == \"720p\" ? tier(\"720p\", u(\"seconds\") * 0.017808219178082191780822) : tier(\"1080p\", u(\"seconds\") * 0.030136986301369863013699)", "billing_mode": "tiered_expr"}]},
  {"model_name": "grok-imagine-video-1.5-lite", "description": "4–15 秒，支持文生视频和单张首帧。480p ¥0.06/秒，720p ¥0.08/秒，1080p ¥0.13/秒。", "enable_groups": ["视频按秒", "default"], "supported_endpoint_types": ["openai", "openai_video"], "tags": "视频,视频按秒,Grok,catalog-name=Grok Imagine Video 1.5 Lite", "billing_plugin_variants": [{"billing_expr": "u(\"resolution\") == \"480p\" ? tier(\"480p\", u(\"seconds\") * 0.008219178082191780821918) : u(\"resolution\") == \"720p\" ? tier(\"720p\", u(\"seconds\") * 0.01095890410958904109589) : tier(\"1080p\", u(\"seconds\") * 0.017808219178082191780822)", "billing_mode": "tiered_expr"}, {"billing_expr": "", "billing_mode": "ratio"}, {"billing_expr": "", "billing_mode": "ratio"}]},
  {"model_name": "grok-imagine-video", "description": "4–15 秒，支持文生视频、首帧和 1–7 张参考图。480p ¥0.05/秒，720p ¥0.07/秒。参考图不额外收费。", "enable_groups": ["视频按秒", "default"], "supported_endpoint_types": ["openai", "openai_video"], "tags": "视频,视频按秒,Grok,catalog-name=Grok Imagine Video", "billing_plugin_variants": [{"billing_expr": "", "billing_mode": "ratio"}, {"billing_expr": "u(\"resolution\") == \"480p\" ? tier(\"480p\", u(\"seconds\") * 0.006849315068493150684932) : tier(\"720p\", u(\"seconds\") * 0.009589041095890410958904)", "billing_mode": "tiered_expr"}, {"billing_expr": "", "billing_mode": "ratio"}]}
];

test('real EVA rows quote directly without normalizing the response',()=>{
  const expected={
    'grok-imagine-image':[0.04,'image','1K','description'],
    'wan3.0-video':[0.3973536,'second','720P','billing_expr'],
    'seedream-5.5':[0.091,'image','1K','billing_expr'],
    'wan3.0-video-prime':[0.7942933,'second','720P','billing_expr'],
    'doubao-seedream-5-0-pro-260628':[0.21,'image','≤1.5K','billing_expr'],
    'gemini-2.5-flash-image':[0.03,'image','1 image','description'],
    'seedream-5.5-overseas':[0.08,'image','1K','billing_expr'],
    'seedream-5.0-pro':[0.231,'image','1K','billing_expr'],
    'grok-imagine-video-1.5':[0.09,'second','720p','description'],
    'grok-imagine-image-2.0':[0.07,'image','1K low','description'],
    'grok-imagine-video-1.5-xai':[0.13,'second','720p','description'],
    'grok-imagine-video-1.5-lite':[0.08,'second','720p','description'],
    'grok-imagine-video':[0.07,'second','720p','description'],
  };
  assert.equal(realEvaRows.length,13);
  assert.equal(Object.keys(expected).length,realEvaRows.length);
  for(const row of realEvaRows){
    const quote=displayQuote(row,1);
    const want=expected[row.model_name];
    assert.ok(want,row.model_name+' fixture is known');
    assert.ok(quote,row.model_name+' has no display quote');
    assert.deepEqual([quote.amount,quote.unit,quote.size,quote.source],want,row.model_name);
    assert.equal(quote.basis,'no-reference',row.model_name+' baseline');
  }
});

test('every reported rule gap gets a verified display quote without becoming a calculator rule',()=>{
  assert.equal(fixtures.length,54);
  assert.equal(new Set(fixtures.map(row=>row[0])).size,54);
  for(const fixture of fixtures){
    const row=publicRow(fixture),quote=displayQuote(row,1);
    assert.ok(quote,fixture[0]+' has no display quote');
    assert.equal(quote.unit,row.expected.unit,fixture[0]+' unit');
    assert.equal(quote.size,row.expected.size,fixture[0]+' format');
    assert.equal(quote.basis,'no-reference',fixture[0]+' baseline');
    assert.equal(quote.source,fixture[2]?'billing_expr':'description',fixture[0]+' source');
    assert.ok(Math.abs(quote.amount-row.expected.amount)<1e-7,fixture[0]+' amount');
  }
  for(const id of ['grok-imagine-video-1.5','h3-action','pixverse-v7']){
    assert.equal(quoteRules(publicRow(fixtures.find(row=>row[0]===id)),1),null,id+' must stay out of the calculator');
  }
});

test('Seedream variants choose the ordinary no-reference branch and ignore obsolete fixed fields',()=>{
  const byId=id=>seedreamRows.find(row=>row.model_name===id);
  const pro=displayQuote({...byId('seedream-5.0-pro'),enable_groups:['default'],billing_mode:'tiered_expr'},1);
  assert.deepEqual({amount:pro.amount,unit:pro.unit,size:pro.size},{amount:0.231,unit:'image',size:'1K'});
  const standard=displayQuote({...byId('seedream-5.5'),supported_endpoint_types:['openai_image'],enable_groups:['default'],billing_mode:'tiered_expr'},1);
  assert.equal(standard.amount,0.091,'the top-level expression wins over stale description prices');
  assert.equal(standard.size,'1K');
  const overseas=displayQuote({...byId('seedream-5.5-overseas'),supported_endpoint_types:['openai_image'],enable_groups:['default'],billing_mode:'tiered_expr'},1);
  assert.equal(overseas.amount,0.08);
  assert.equal(overseas.size,'1K');

  const conflict={...byId('seedream-5.0-pro'),supported_endpoint_types:['openai_image'],enable_groups:['default'],billing_mode:'tiered_expr',
    billing_plugin_variants:[byId('seedream-5.0-pro').billing_plugin_variants[0],{billing_expr:'tier("image", u("images_1k") * 0.04)'}]};
  assert.equal(displayQuote(conflict,1),null,'conflicting variants must not select a price');
  const topWins=displayQuote({...byId('seedream-5.5'),supported_endpoint_types:['openai_image'],enable_groups:['default'],billing_mode:'tiered_expr',
    billing_plugin_variants:[{billing_expr:'tier("image", u("images_1k") * 0.02)'}]},1);
  assert.equal(topWins.amount,0.091,'the default top expression must not be mixed with other plugin lines');
});

test('display quotes reject unsafe, non-default, multiplied or ambiguous input',()=>{
  const row=(billing_expr,description='')=>({model_name:'strict',supported_endpoint_types:['openai_video'],enable_groups:['default'],billing_expr,description});
  const expr=(billing_expr,description='')=>({...row(billing_expr,description),billing_mode:'tiered_expr'});
  assert.equal(displayQuote(expr('tier("720p", process.exit())'),1),null);
  assert.equal(displayQuote(row('tier("720p", u("seconds") * 1)'),1),null,'billing mode must permit expressions');
  assert.equal(displayQuote({...row('tier("720p", u("seconds") * 1)'),billing_mode:'tiered_expr'},2),null);
  assert.equal(displayQuote({...row('tier("720p", u("seconds") * 1)'),billing_mode:'tiered_expr',enable_groups:['vip']},1),null);
  assert.equal(displayQuote(row(null,'每张参考图另收 ¥0.02/张，输出价另询。'),1),null);
  assert.equal(displayQuote(row(null,'输出价 ¥0.03/张。'),1),null,'unrecognized description formats stay unknown');
  const sharedDescription='1K、2K 均为 ¥0.04/张，编辑另收 ¥0.01/张参考图。';
  assert.equal(displayQuote({...row(null,sharedDescription),model_name:'unknown-image',supported_endpoint_types:['openai_image']},1),null,
    'description fallback is limited to the explicit legacy models');
  assert.equal(displayQuote({...row('tier("image", u("image_count") * 0.01)',sharedDescription),model_name:'grok-imagine-image',supported_endpoint_types:['openai_image']},1),null,
    'a top-level expression prevents the legacy description fallback');
  assert.equal(displayQuote({...expr('tier("image", fixed(0))'),supported_endpoint_types:['openai_image']},1),null);
  assert.equal(displayQuote({...expr('tier("image", u("image_count") * 0.03) * 1.2'),supported_endpoint_types:['openai_image']},1),null,'extra multipliers are unsupported');
  assert.equal(displayQuote({...expr('tier("image", u("mystery_count") * 0.03)'),supported_endpoint_types:['openai_image']},1),null);
  assert.equal(displayQuote({...expr('tier("image", u("image_count") * 0.03)'),billing_mode:'tokens'},1),null);
  assert.equal(displayQuote({...expr('tier("image", u("image_count") * 0.03'),supported_endpoint_types:['openai_image']},1),null,'broken expressions do not throw');
});

test('sync stores quotes, changes the price fingerprint and keeps old calculator catalogs readable',()=>{
  const rows=fixtures.map(fixture=>{const row=publicRow(fixture);delete row.expected;return row;});
  const catalog=normalize({success:true,data:rows,group_ratio:{default:1}},[]);
  assert.equal(catalog.models.filter(model=>model.quote).length,54);
  assert.equal(catalog.models.find(model=>model.id==='pixverse-v7').rule,null);
  assert.equal(snapshot(catalog).rates.some(rate=>rate.id==='pixverse-v7'),false,'directory-only quotes stay out of calculator datasets');
  const changed=structuredClone(catalog);
  changed.models.find(model=>model.id==='pixverse-v7').quote.amount+=1;
  assert.notEqual(priceFingerprint(catalog),priceFingerprint(changed));
  const old={id:'old',kind:'image',direct:true,group:'default',url:'https://www.eveapis.com/pricing/old',
    rule:{kind:'image',unit:'image',maxRefs:0,maxBatch:1,tiers:[{size:'1K',rate:1.46}]}};
  assert.deepEqual(modelQuote(old),{kind:'image',unit:'image',size:'1K',amount:1.46,basis:'no-reference',source:'calculator_rule'});
});

test('catalog sync preserves the real Seedream quotes and skips malformed expressions without failing',()=>{
  const data=[...seedreamRows.map(row=>({...row,supported_endpoint_types:['openai_image'],enable_groups:['default'],billing_mode:'tiered_expr'})),
    {...publicRow(fixtures.find(row=>row[0]==='tj-happywan-720p')),enable_groups:['default']},
    {model_name:'broken-image',supported_endpoint_types:['openai_image'],enable_groups:['default'],billing_mode:'tiered_expr',
      billing_expr:'tier("image", u("images_1k") * 0.03',description:'¥0.03/张'}];
  delete data.find(row=>row.model_name==='tj-happywan-720p').expected;
  const catalog=normalize({success:true,data,group_ratio:{default:1}},[]);
  const quote=id=>catalog.models.find(model=>model.id===id).quote;
  assert.equal(quote('seedream-5.0-pro').amount,0.231);
  assert.equal(quote('seedream-5.0-pro').size,'1K');
  assert.equal(quote('seedream-5.5').amount,0.091);
  assert.equal(quote('seedream-5.5-overseas').amount,0.08);
  assert.equal(quote('broken-image'),null);
  assert.equal(catalog.models.find(model=>model.id==='tj-happywan-720p').quote.amount,5.6);
});

test('Midjourney keeps four-output requests in its verified calculator rule',()=>{
  const row={model_name:'midjourney',enable_groups:['default'],billing_mode:'tiered_expr',
    billing_expr:'tier("relax", u("tasks") * 0.041095890410958904)',
    description:'生图/变化/融合/编辑：Relax ¥0.3／次。'};
  const rule=quoteRules(row,1);
  assert.equal(rule.outputsPerRequest,4);
  assert.equal(rule.unit,'image');
  assert.equal(estimate(rule,{count:4,size:'1K'}),0.3);
  assert.equal(estimate(rule,{count:5,size:'1K'}),0.6);
  const rate=snapshot({checkedAt:'2026-12-21T00:00:00.000Z',models:[
    {id:'midjourney',kind:'image',direct:true,group:'default',url:'https://www.eveapis.com/pricing/midjourney',rule},
  ]},'USD').rates[0];
  assert.equal(rate.unit,'request');
  assert.equal(rate.outputs,4);
  assert.equal(rate.usd,0.3/7.3);
});

test('site currency and formatter divide CNY once at the USD boundary',()=>{
  assert.equal(CNY_PER_USD_CREDIT,7.3);
  assert.equal(siteCurrency({domain:'lonemade.com'}),'USD');
  assert.equal(siteCurrency({domain:'t2do.cc'}),'USD');
  assert.equal(siteCurrency({domain:'lonemade.cn'}),'CNY');
  assert.equal(siteCurrency({domain:'lonemade.com',type:'docs'}),'USD');
  assert.equal(amountFromCny(7.3,'USD'),1);
  assert.equal(cnyFromAmount(1,'USD'),7.3);
  assert.equal(formatCny(0.03,'en-US','USD'),'USD\u00a00.00411');
  assert.equal(formatCny(0.03,'zh-CN','CNY'),'CNY\u00a00.03');
  assert.equal(formatCny(7.3,'en-US','USD'),'USD\u00a01.00');
  assert.equal(formatInputAmount(100/7.3),'13.69863');
  assert.equal(formatInputAmount(100),'100');
});

test('international datasets publish usd while domestic datasets retain cny',async()=>{
  const root=await mkdtemp(resolve(tmpdir(),'sundas-currency-'));
  try{
    await datasets(root,{CATALOG_FILE:'data/seed.json'},'USD');
    const usd=JSON.parse(await readFile(resolve(root,'datasets/pricing.json'),'utf8'));
    const history=JSON.parse(await readFile(resolve(root,'datasets/history.json'),'utf8'));
    assert.equal(usd.currency,'USD');
    assert.ok(usd.rates.every(rate=>rate.usd>0&&!Object.hasOwn(rate,'cny')));
    assert.equal(history.currency,'USD');
    assert.ok(history.days.every(day=>day.rates.every(rate=>rate.usd>0&&!Object.hasOwn(rate,'cny'))));
    const csv=await readFile(resolve(root,'datasets/video-pricing.csv'),'utf8');
    assert(csv.startsWith('currency,checked_at_utc'));
    assert(csv.slice(csv.indexOf('\n')).includes('"USD"'));
    await datasets(root,{CATALOG_FILE:'data/seed.json'},'CNY');
    const cny=JSON.parse(await readFile(resolve(root,'datasets/pricing.json'),'utf8'));
    assert.equal(cny.currency,'CNY');
    assert.ok(cny.rates.every(rate=>rate.cny>0&&!Object.hasOwn(rate,'usd')));
    await writeFile(resolve(root,'legacy-history.json'),JSON.stringify([cny]));
    await datasets(root,{CATALOG_FILE:'data/seed.json',PRICE_HISTORY_FILE:resolve(root,'legacy-history.json')},'USD');
    const migrated=JSON.parse(await readFile(resolve(root,'datasets/history.json'),'utf8'));
    assert.equal(migrated.currency,'USD');
    assert.ok(migrated.days.every(day=>day.rates.every(rate=>rate.usd>0&&!Object.hasOwn(rate,'cny'))));
    await writeFile(resolve(root,'usd-history.json'),JSON.stringify(migrated.days));
    await datasets(root,{CATALOG_FILE:'data/seed.json',PRICE_HISTORY_FILE:resolve(root,'usd-history.json')},'USD');
    const preserved=JSON.parse(await readFile(resolve(root,'datasets/history.json'),'utf8'));
    assert.deepEqual(preserved.days,migrated.days,'USD history must not be divided by 7.3 again');
  }finally{await rm(root,{recursive:true,force:true});}
});

test('published rule rates keep enough precision when multiplied and convert legacy CNY history once',async()=>{
  const root=await mkdtemp(resolve(tmpdir(),'sundas-precision-'));
  try{
    const cny=0.231;
    const checkedAt='2026-12-21T00:00:00.000Z';
    const catalog={schema:1,currency:'CNY',checkedAt,models:[{
      id:'seedream-5.0-pro',kind:'image',direct:true,group:'default',url:'https://www.eveapis.com/pricing/seedream-5.0-pro',
      rule:{kind:'image',unit:'image',maxRefs:0,maxBatch:1,tiers:[{size:'1K',rate:cny,input:0}]},
    }]};
    const file=resolve(root,'catalog.json');
    const legacy=resolve(root,'legacy-history.json');
    await writeFile(file,JSON.stringify(catalog));
    await writeFile(legacy,JSON.stringify([{checkedAt,currency:'CNY',rates:[{
      id:'seedream-5.0-pro',kind:'image',size:'1K',unit:'image',outputs:1,cny,
      minSeconds:null,maxSeconds:null,source:catalog.models[0].url,
    }]}]));
    await datasets(root,{CATALOG_FILE:file,PRICE_HISTORY_FILE:legacy},'USD');
    const expectedUsd=cny/7.3;
    const pricing=JSON.parse(await readFile(resolve(root,'datasets/pricing.json'),'utf8'));
    const history=JSON.parse(await readFile(resolve(root,'datasets/history.json'),'utf8'));
    const csv=(await readFile(resolve(root,'datasets/image-pricing.csv'),'utf8')).trim().split(/\r?\n/);
    assert.equal(pricing.rates[0].usd,expectedUsd);
    assert.equal(history.days[0].rates[0].usd,expectedUsd);
    assert.equal(Number(csv[1].split(',')[6].replaceAll('"','')),expectedUsd);
    assert(Math.abs(pricing.rates[0].usd*100000-expectedUsd*100000)<1e-6);
    assert.equal(Object.hasOwn(pricing.rates[0],'cny'),false);
  }finally{await rm(root,{recursive:true,force:true});}
});
