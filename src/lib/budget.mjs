import {deliveryPage} from './delivery.mjs';
// Integer arithmetic at the public rate precision. Never round up partial jobs.
export function capacity(cny,cost) {
  if(!Number.isFinite(cny)||cny<0||cny>1000000||!Number.isFinite(cost)||cost<=0)return null;
  const unit=Math.round(cost*1e7);
  if(!Number.isSafeInteger(unit)||unit<1)return null;
  const funds=Math.round(cny*1e7);
  return {count:Math.floor(funds/unit),remaining:(funds%unit)/1e7};
}
export const offers=[
 {type:'offer',site:'studio',kind:'video',slug:'pricing/seedance',question:'Seedance API pricing for 5, 10 and 15 seconds|Seedance API 价格：5 秒、10 秒、15 秒多少钱？|Tarifs API Seedance pour 5, 10 et 15 secondes|Стоимость API Seedance за 5, 10 и 15 секунд|Seedance API の料金比較（5秒・10秒・15秒）|Giá API Seedance cho video 5, 10 và 15 giây|Seedance API 價格：5 秒、10 秒、15 秒多少錢？',
 summary:'Compare Seedance 2.5, Flash, 2.0, Fast and Mini at 720p. Price a first cut and one full retake.|用同一档 720p 对比 Seedance 2.5、Flash、2.0、Fast 和 Mini，算清首版和重做一次的费用。|Comparez Seedance 2.5, Flash, 2.0, Fast et Mini en 720p, avec ou sans deuxième prise.|Сравните Seedance 2.5, Flash, 2.0, Fast и Mini в 720p с повторной генерацией и без неё.|720p で Seedance 2.5、Flash、2.0、Fast、Mini の初回と再生成を含む料金を比較。|So sánh Seedance 2.5, Flash, 2.0, Fast và Mini ở 720p cho lần đầu và khi làm lại một lần.|以 720p 比較 Seedance 2.5、Flash、2.0、Fast 和 Mini，估算初版與重做一次的費用。'},
 {type:'offer',site:'studio',kind:'image',slug:'pricing/image-api',question:'Image API pricing for 1, 100 and 1,000 images|生图 API 价格对比：1 张、100 张、1000 张|Prix des API pour 1, 100 et 1 000 images|Цена API за 1, 100 и 1 000 изображений|画像生成 API 料金比較（1枚・100枚・1,000枚）|So sánh giá API tạo 1, 100 và 1.000 ảnh|生圖 API 價格比較：1 張、100 張、1000 張',
 summary:'Compare GPT Image and Nano Banana costs for a product catalog. See how replacing 10% of the images affects the bill.|对比 GPT Image 与 Nano Banana 的商品图费用，看看 100 张主图返工 10 张要多花多少。|Comparez GPT Image et Nano Banana pour un catalogue avec 10 % des visuels à refaire.|Сравните GPT Image и Nano Banana для каталога с повторной генерацией 10% фото.|GPT Image と Nano Banana で商品画像の10%を作り直す場合の費用を比較。|So sánh GPT Image và Nano Banana khi phải tạo lại 10% ảnh sản phẩm.|比較 GPT Image 與 Nano Banana 的商品圖費用，試算 100 張主圖重做 10 張的成本。'},
 {type:'offer',site:'tool',slug:'tools/budget-limit',question:'How many AI videos or images can I generate for ¥100?|100 元能生成多少条 AI 视频或多少张图？|Combien de vidéos ou d’images IA pour 100 CNY ?|Сколько видео или изображений можно создать за 100 юаней?|100元で AI 動画や画像をいくつ生成できる？|100 CNY tạo được bao nhiêu video hoặc ảnh AI?|100 元能生成多少支 AI 影片或多少張圖？',
 summary:'Enter a CNY budget. Compare whole 5-second clips and individual images, with the unspent balance for each model.|输入人民币预算，按每条 5 秒视频或每张图，分别计算各模型最多能生成多少份、还剩多少钱。|Saisissez un budget en CNY pour comparer le nombre de clips de 5 secondes ou d’images et le solde restant.|Введите бюджет в юанях и сравните количество роликов по 5 секунд или изображений и остаток.|予算を元で入力し、5秒の動画または画像の生成可能数と残額を比較。|Nhập ngân sách CNY để so sánh số video 5 giây hoặc số ảnh và số tiền còn lại.|輸入人民幣預算，按每支 5 秒影片或每張圖，計算各模型可生成的數量和餘額。'},
 {type:'offer',site:'docs',slug:'guides/api-budget-guard',title:'Seedance 与生图 API 如何在提交前拦截超预算任务',desc:'用 Node.js 读取公开单价，按视频时长或图片张数预留重试费用。报价过期、规格不符或余额不足时停止提交。'}
].map(o=>({...o,published:'2026-12-15',modified:'2026-12-15'})).concat(deliveryPage);
