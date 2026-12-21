const studio = {
  site:'studio',
  question:'Seedance 2.6 vs 2.5: prompts, resolution, references and API cost|Seedance 2.6 还是 2.5？提示词、分辨率、参考素材与 API 费用|Seedance 2.6 ou 2.5 : prompts, résolution, références et coût API|Seedance 2.6 или 2.5: промпты, разрешение, референсы и цена API|Seedance 2.6 と 2.5：プロンプト・解像度・参照・API 料金|Seedance 2.6 hay 2.5: prompt, độ phân giải, tham chiếu và chi phí API|Seedance 2.6 還是 2.5？提示詞、解析度、參考素材與 API 費用',
};
const tool = {
  site:'tool',
  question:'Seedance 2.6 prompt examples, 2.5 cost comparison and video calculator|Seedance 2.6 提示词示例、2.5 成本对比与视频计算器|Exemples de prompts Seedance 2.6, coût comparé à 2.5 et calculateur vidéo|Примеры промптов Seedance 2.6, сравнение цены с 2.5 и видеокалькулятор|Seedance 2.6 のプロンプト例・2.5 との料金比較・動画計算機|Ví dụ prompt Seedance 2.6, so chi phí với 2.5 và máy tính video|Seedance 2.6 提示詞範例、2.5 成本比較與影片計算器',
};
const docs = {
  site:'docs',title:'Seedance 2.6 API 接入教程：首帧、多模态参考与 2.5/Flash 选型',
  desc:'用 EVA 接入 Seedance 2.6，写清主体、动作、场景、风格、镜头与声音，核对首帧和多模态参考的输入要求，再检查 4–30 秒计费与超时恢复。',
};
const summary = 'Choose between Seedance 2.6 and 2.5 by resolution and reference billing, then turn a six-part prompt into a checked calculator estimate.|按分辨率和参考素材计费比较 Seedance 2.6 与 2.5，再把六项提示词带入已核验的计算器估算。|Comparez Seedance 2.6 et 2.5 selon la résolution et le tarif des références, puis chiffrez un prompt en six parties avec des tarifs vérifiés.|Сравните Seedance 2.6 и 2.5 по разрешению и тарификации референсов, затем оцените шестичастный промпт по проверенным ставкам.|解像度と参照動画の料金で Seedance 2.6 と 2.5 を比べ、六項目のプロンプトを確認済み料金で計算します。|So sánh Seedance 2.6 và 2.5 theo độ phân giải và cách tính tài liệu tham chiếu, rồi đưa prompt sáu phần vào máy tính đã kiểm tra giá.|依解析度與參考影片計費比較 Seedance 2.6 與 2.5，再把六項提示詞帶入已核驗的計算器估算。';
export const seedance26Pages = [studio,tool,docs].map(page=>({
  type:'offer',slug:'insights/seedance-2-6',kind:'video',
  published:'2026-12-19',modified:'2026-12-19',
  ...(page.site==='docs'?{}:{summary}),...page,
}));
