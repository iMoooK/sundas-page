export function delivery(price, generated, accepted) {
  if(!Number.isFinite(price)||price<=0||price>1e6||
    ![generated,accepted].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=1e6)||accepted>generated)return null;
  const total=price*generated;
  return {total,cost:total/accepted,share:accepted/generated};
}
export const deliveryPage={
 type:'offer',site:'tool',slug:'tools/usable-output-cost',published:'2026-12-17',modified:'2026-12-17',
 question:'AI video and image API cost per usable output|AI 视频与生图 API 成本计算器：每条成片、每张可用图多少钱？|Coût API par vidéo ou image IA retenue|Цена API за готовый ролик или изображение ИИ|AI 動画・画像 API の採用1点あたりの費用|Chi phí API cho mỗi video hoặc ảnh AI được chọn|AI 影片與生圖 API 成本計算：每支成片、每張可用圖多少錢？',
 summary:'Compare two models using your own production counts. Include every paid retake, then divide the total cost by the number of usable outputs.|用自己的试片或出图记录比较两款模型。把付费重做都计入生成量，再用总支出除以最终采用数量。|Comparez deux modèles avec vos propres chiffres. Divisez la dépense, reprises payantes comprises, par le nombre de résultats retenus.|Сравните две модели на своих данных. Разделите расходы с учётом платных повторов на число принятых работ.|実際の制作記録から2モデルを比較します。有料の再生成を含む総額を採用数で割ります。|So sánh hai mô hình bằng số liệu của bạn. Chia tổng phí gồm cả lần tạo lại cho số sản phẩm được chọn.|用自己的試片或出圖紀錄比較兩款模型。將付費重做計入生成量，再以總支出除以最終採用數量。'
};
