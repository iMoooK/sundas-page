import { seedance26Pages } from '../../content/seedance-26.mjs';
import { savingsPages } from '../../content/official-pricing.mjs';
import {deliveryPage} from './delivery.mjs';
export const MAX_BUDGET_CNY = 1_000_000;
// Integer arithmetic at the public rate precision. Never round up partial jobs.
export function capacity(cny,cost) {
  if(!Number.isFinite(cny)||cny<0||cny>MAX_BUDGET_CNY||!Number.isFinite(cost)||cost<=0)return null;
  const unit=Math.round(cost*1e7);
  if(!Number.isSafeInteger(unit)||unit<1)return null;
  const funds=Math.round(cny*1e7);
  return {count:Math.floor(funds/unit),remaining:(funds%unit)/1e7};
}
export const offers=[
 {type:'offer',site:'studio',kind:'video',slug:'pricing/seedance',question:'Seedance API 2.6 and 2.5 pricing: official vs EVA|Seedance API 哪家便宜？2.6、2.5 的官方价与 EVA 比价|Tarifs API Seedance : offre officielle et EVA|Цены API Seedance: официальный тариф и EVA|Seedance API 料金比較｜公式と EVA|So sánh giá API Seedance chính thức và EVA|Seedance API 哪家便宜？2.6、2.5 的官方價與 EVA 比價',
 summary:'Compare Seedance 2.5, Flash, 2.0, Fast and Mini at 720p. Price a first cut and one full retake.|用同一档 720p 对比 Seedance 2.5、Flash、2.0、Fast 和 Mini，算清首版和重做一次的费用。|Comparez Seedance 2.5, Flash, 2.0, Fast et Mini en 720p, avec ou sans deuxième prise.|Сравните Seedance 2.5, Flash, 2.0, Fast и Mini в 720p с повторной генерацией и без неё.|720p で Seedance 2.5、Flash、2.0、Fast、Mini の初回と再生成を含む料金を比較。|So sánh Seedance 2.5, Flash, 2.0, Fast và Mini ở 720p cho lần đầu và khi làm lại một lần.|以 720p 比較 Seedance 2.5、Flash、2.0、Fast 和 Mini，估算初版與重做一次的費用。'},
 {type:'offer',site:'studio',kind:'image',slug:'pricing/image-api',question:'Affordable image generation APIs: compare prices|低价生图 API 怎么选？Seedream 官方价与模型成本|API de génération d’images à petit prix : comparatif|Недорогие API генерации изображений: сравнение цен|低価格の画像生成 API を比較｜Seedream 公式料金とモデル別コスト|So sánh API tạo ảnh giá rẻ và giá Seedream chính thức|低價生圖 API 怎麼選？Seedream 官方價與模型成本',
 summary:'Compare GPT Image and Nano Banana costs for a product catalog. See how replacing 10% of the images affects the bill.|对比 GPT Image 与 Nano Banana 的商品图费用，看看 100 张主图返工 10 张要多花多少。|Comparez GPT Image et Nano Banana pour un catalogue avec 10 % des visuels à refaire.|Сравните GPT Image и Nano Banana для каталога с повторной генерацией 10% фото.|GPT Image と Nano Banana で商品画像の10%を作り直す場合の費用を比較。|So sánh GPT Image và Nano Banana khi phải tạo lại 10% ảnh sản phẩm.|比較 GPT Image 與 Nano Banana 的商品圖費用，試算 100 張主圖重做 10 張的成本。'},
 {type:'offer',site:'tool',slug:'tools/budget-limit',question:'What can I generate with this budget?|这个预算能生成多少条 AI 视频或多少张图？|Que puis-je générer avec ce budget ?|Сколько можно создать на этот бюджет?|この予算で何をどれだけ生成できる？|Ngân sách này tạo được bao nhiêu nội dung?|這個預算能生成多少支 AI 影片或多少張圖？',
 summary:'Enter a budget in the currency shown on the page. Compare whole 5-second clips and individual images, with the unspent balance for each model.|输入页面所示币种的预算，按每条 5 秒视频或每张图，分别计算各模型最多能生成多少份、还剩多少钱。|Saisissez un budget dans la devise affichée. Comparez les clips de 5 secondes et les images, avec le solde restant.|Введите бюджет в валюте страницы и сравните ролики по 5 секунд или изображения с остатком.|ページに表示された通貨で予算を入力し、5秒の動画または画像の生成可能数と残額を比較。|Nhập ngân sách bằng đơn vị tiền tệ hiển thị trên trang, rồi so sánh số video 5 giây hoặc ảnh và số tiền còn lại.|輸入頁面顯示幣別的預算，按每支 5 秒影片或每張圖，計算各模型可生成的數量和餘額。'},
 {type:'offer',site:'docs',slug:'guides/api-budget-guard',title:'Seedance 与生图 API 如何在提交前拦截超预算任务',desc:'用 Node.js 读取公开单价，按视频时长或图片张数预留重试费用。报价过期、规格不符或余额不足时停止提交。'}
].map(o=>({...o,published:'2026-12-15',modified:o.slug==='pricing/seedance'?'2026-12-19':o.site==='studio'?'2026-12-18':'2026-12-15'})).concat(deliveryPage,savingsPages,seedance26Pages);
