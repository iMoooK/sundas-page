export const savingsPages = [
  {site:'tool',slug:'tools/api-savings',question:'Image and video API savings calculator|生图与视频 API 节省成本计算器|Calculateur d’économies pour les API d’image et de vidéo|Калькулятор экономии на API изображений и видео|画像・動画生成 API のコスト削減計算機|Công cụ tính chi phí tiết kiệm cho API tạo ảnh và video|生圖與影片 API 節省成本計算器',
    summary:'Estimate total spend and savings for the same image or video workload using official pricing and a comparable quote.|对照官方价和同规格报价，试算批量生图、生视频的总成本和价差。|Estimez le coût total pour une même production avec le tarif officiel et un devis comparable.|Сравните общие расходы на один и тот же объём работ по официальному тарифу и сопоставимой цене.|同じ生成仕様で公式料金と見積額を使い、画像や動画の総費用と差額を試算します。|Ước tính tổng chi phí và chênh lệch cho cùng một khối lượng công việc theo giá chính thức và báo giá tương đương.|對照官方價與同規格報價，試算批量生圖、生成影片的總成本和價差。'},
  {site:'docs',slug:'guides/low-cost-generation-api',title:'低价生图和视频 API 渠道怎么选？Seedance、Seedream 官方价格与采购指南',
    desc:'用火山方舟公开报价和 EVA API 估算同规格成本。核对视频时长、分辨率、参考素材和图片计费单位，避免低单价掩盖返工成本。'},
].map(page=>({...page,type:'offer'}));
