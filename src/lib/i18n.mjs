export const locales = {
  'en': ['English', 'en', 'en-US'],
  'zh-cn': ['简体中文', 'zh-Hans', 'zh-CN'],
  'fr': ['Français', 'fr', 'fr-FR'],
  'ru': ['Русский', 'ru', 'ru-RU'],
  'ja': ['日本語', 'ja', 'ja-JP'],
  'vi': ['Tiếng Việt', 'vi', 'vi-VN'],
  'zh-tw': ['繁體中文', 'zh-Hant', 'zh-TW'],
};
const columns = Object.keys(locales);
const rows = `
models|Model library|模型导航|Catalogue|Каталог|モデル一覧|Danh mục|模型導覽
video|Video models|视频模型|Modèles vidéo|Видеомодели|動画モデル|Mô hình video|影片模型
image|Image models|图像模型|Modèles d’image|Модели изображений|画像モデル|Mô hình ảnh|圖像模型
guides|Workflows|应用指南|Cas d’usage|Сценарии|活用ガイド|Quy trình|應用指南
tools|Tools|计算工具|Outils|Калькуляторы|計算ツール|Công cụ|計算工具
promptLibrary|Prompt library|提示词示例库|Bibliothèque de prompts|Библиотека промптов|プロンプト例|Thư viện prompt|提示詞範例庫
promptLibraryDesc|Browse original prompt drafts by media, model and scenario. Copy plain text or share a link with a model preselected; the page never submits a generation request.|按媒介、模型和场景浏览原创提示词草稿。可复制纯文本，也可分享预选模型的链接；本页不会提交生成请求。|Parcourez des prompts originaux par média, modèle et scénario. Copiez le texte brut ou partagez un lien avec le modèle présélectionné ; la page ne lance aucune génération.|Выбирайте оригинальные промпты по типу, модели и сценарию. Копируйте обычный текст или делитесь ссылкой с выбранной моделью; страница не отправляет генерацию.|メディア・モデル・シーン別にオリジナルのプロンプト草案を探し、プレーンテキストをコピーしたりモデル選択付きリンクを共有できます。生成は送信しません。|Duyệt prompt nguyên bản theo loại nội dung, mô hình và kịch bản. Sao chép văn bản thuần hoặc chia sẻ liên kết đã chọn mô hình; trang không gửi yêu cầu tạo.|依媒介、模型與情境瀏覽原創提示詞草稿。可複製純文字，也可分享預選模型的連結；本頁不會送出生成請求。
open|Open EVA API|前往 EVA API|Accéder à EVA API|Перейти в EVA API|EVA API を開く|Mở EVA API|前往 EVA API
signup|Get an API key|获取 API Key|Obtenir une clé API|Получить ключ API|API キーを取得|Lấy khóa API|取得 API Key
home|Home|首页|Accueil|Главная|ホーム|Trang chủ|首頁
all|All models|全部模型|Tous les modèles|Все модели|すべてのモデル|Tất cả mô hình|全部模型
modelsCount|Available model and route entries|在售型号及线路条目|Modèles et routes disponibles|Доступные модели и маршруты|提供中のモデル・ルート|Mô hình và tuyến đang cung cấp|在售型號及線路條目
routes|Models|模型|Modèles|Модели|モデル|Mô hình|模型
featured|Featured models|重点推荐|Modèles en vedette|Рекомендуемые модели|注目のモデル|Mô hình nổi bật|重點推薦
featuredNote|Selected from EVA API’s public catalog. Availability varies by route.|根据 EVA API 公开目录选出。不同线路的可用性可能不同。|Sélection issue du catalogue public d’EVA API. La disponibilité varie selon la route.|Подборка из каталога EVA API. Доступность зависит от маршрута.|EVA API の公開カタログから選定。提供状況はルートごとに異なります。|Tuyển chọn từ danh mục EVA API. Tình trạng hỗ trợ phụ thuộc vào tuyến.|根據 EVA API 公開目錄選出。不同線路的可用性可能不同。
catalogFilter|Search models|搜索模型|Rechercher un modèle|Поиск модели|モデルを検索|Tìm mô hình|搜尋模型
empty|No matching entries|没有匹配的条目|Aucun résultat|Ничего не найдено|該当する項目がありません|Không có mục phù hợp|沒有相符的條目
showModel|See model on EVA API|在 EVA API 查看模型|Voir le modèle sur EVA API|Модель в EVA API|EVA API でモデルを確認|Xem mô hình trên EVA API|在 EVA API 查看模型
checkPrice|Verify price on EVA API|前往 EVA API 核价|Vérifier le prix sur EVA API|Проверить цену в EVA API|EVA API で価格を確認|Kiểm tra giá trên EVA API|前往 EVA API 核價
docs|Read API documentation|查看接入文档|Consulter la documentation API|Документация API|API ドキュメントを読む|Xem tài liệu API|查看接入文件
source|Data source|数据来源|Source des données|Источник данных|データ出典|Nguồn dữ liệu|資料來源
checked|Catalog snapshot|目录核验时间|Catalogue vérifié le|Снимок каталога|カタログ確認日時|Thời điểm kiểm tra danh mục|目錄核驗時間
resolution|Resolution|分辨率|Résolution|Разрешение|解像度|Độ phân giải|解析度
duration|Duration|时长|Durée|Длительность|長さ|Thời lượng|時長
group|Billing group|计费分组|Groupe de facturation|Группа тарификации|課金グループ|Nhóm tính phí|計費分組
model|Model|模型|Modèle|Модель|モデル|Mô hình|模型
images|Output images|出图张数|Images produites|Число изображений|出力画像数|Số ảnh đầu ra|出圖張數
clips|Output videos|生成视频条数|Vidéos produites|Число роликов|出力動画数|Số video đầu ra|生成影片數
seconds|Seconds per video|每条视频秒数|Secondes par vidéo|Секунд на ролик|動画 1 本の秒数|Số giây mỗi video|每部影片秒數
sequence|Individual shot lengths (optional)|逐镜头时长（选填）|Durée de chaque plan (facultatif)|Длина каждого кадра (необязательно)|各カットの秒数（任意）|Thời lượng từng cảnh (tùy chọn)|逐鏡頭時長（選填）
sequenceHelp|Enter one value per video. Use 8×2 for an 8-second shot with two attempts.|每条视频填一个数。8×2 表示 8 秒的镜头尝试两次。|Saisissez une valeur par vidéo. 8×2 correspond à un plan de 8 secondes avec deux tentatives.|Укажите одно значение на ролик. 8×2 — две попытки для 8-секундного кадра.|動画ごとに値を入力します。8×2 は 8 秒のカットを 2 回試す指定です。|Nhập một giá trị cho mỗi video. 8×2 nghĩa là cảnh 8 giây với hai lần thử.|每部影片填一個數。8×2 表示 8 秒的鏡頭嘗試兩次。
refSeconds|Reference video seconds per request|每次参考视频秒数|Secondes de vidéo de référence par requête|Секунд референса на запрос|リクエストごとの参照動画の秒数|Số giây video tham chiếu mỗi yêu cầu|每次參考影片秒數
refImages|Reference images per request|每次参考图张数|Images de référence par requête|Референсных изображений на запрос|リクエストごとの参照画像数|Số ảnh tham chiếu mỗi yêu cầu|每次參考圖張數
batch|Output images per request|每次请求出图张数|Images produites par requête|Изображений на запрос|リクエストごとの出力画像数|Số ảnh đầu ra mỗi yêu cầu|每次請求出圖張數
attempts|Attempts per output|每份成品尝试次数|Tentatives par sortie|Попыток на результат|出力ごとの試行回数|Số lần thử mỗi đầu ra|每份成品嘗試次數
compare|Compare model costs|比较模型费用|Comparer les coûts des modèles|Сравнить стоимость моделей|モデル料金を比較|So sánh chi phí mô hình|比較模型費用
videoTool|Video API cost calculator|视频生成成本计算器|Calculateur de coût vidéo|Калькулятор стоимости видео|動画生成 API の料金計算|Tính chi phí API video|影片生成成本計算器
imageTool|Image API cost calculator|图像生成成本计算器|Calculateur de coût d’image|Калькулятор стоимости изображений|画像生成 API の料金計算|Tính chi phí API tạo ảnh|圖像生成成本計算器
comicTool|AI comic budget calculator|AI 漫剧预算计算器|Budget de bande dessinée animée|Бюджет анимированного комикса|AI モーションコミックの予算|Ngân sách truyện tranh động AI|AI 漫劇預算計算器
commerceTool|E-commerce budget calculator|电商素材预算计算器|Budget de visuels e-commerce|Бюджет для интернет-магазина|EC 素材制作の予算|Ngân sách nội dung thương mại điện tử|電商素材預算計算器
usageTool|Usage cost calculator|API 用量与成本计算器|Calcul du coût à l’usage|Калькулятор расходов по объёму|API 使用量から料金を計算|Tính chi phí theo mức sử dụng|API 用量與成本計算器
total|Estimated total|预估总价|Total estimé|Итого, оценка|合計見積もり|Tổng chi phí ước tính|預估總價
estimate|Estimate|预估费用|Estimation|Оценка|見積もり|Chi phí ước tính|預估費用
unavailable|Estimate unavailable. Verify the current quote on EVA API.|暂无法估算，请到 EVA API 核对最新报价。|Estimation indisponible. Vérifiez le prix actuel sur EVA API.|Оценка недоступна. Проверьте актуальный тариф в EVA API.|見積もれません。EVA API で最新料金をご確認ください。|Chưa thể ước tính. Hãy kiểm tra giá hiện tại trên EVA API.|暫無法估算，請到 EVA API 核對最新報價。
assumptions|Estimates use verified default-group prices in the currency shown on this site. Other billing groups, failed jobs and taxes can change actual charges.|估算使用已核验的默认分组价格，并按本页显示币种换算。其他计费分组、失败任务和税费可能影响实际支出。|Estimations à partir des tarifs vérifiés du groupe par défaut, dans la devise affichée. Le groupe, les échecs et les taxes peuvent modifier la facture.|Расчёт по проверенному тарифу группы по умолчанию в валюте страницы. Другая группа, сбои и налоги могут изменить итог.|確認済みのデフォルトグループ料金を、このページの表示通貨に換算して計算します。グループ、失敗した処理、税で請求額が変わる場合があります。|Ước tính theo giá đã kiểm tra của nhóm mặc định, quy đổi sang đơn vị tiền tệ hiển thị trên trang. Nhóm khác, tác vụ lỗi và thuế có thể làm thay đổi số tiền.|估算使用已核驗的預設分組價格，並換算為本頁顯示幣別。其他計費分組、失敗任務和稅費可能影響實際支出。
withoutReferences|No reference inputs|无参考素材|Sans entrée de référence|Без референсов|参照素材なし|Không có tư liệu tham chiếu|無參考素材
sameSpecs|Compare recommended prices for models that support the same inputs.|按相同输入条件比较各模型的推荐报价。|Comparez les tarifs recommandés pour les mêmes réglages.|Сравнивайте рекомендованные цены при одинаковых параметрах.|同じ入力条件で各モデルの推奨料金を比較します。|So sánh giá đề xuất của các mô hình theo cùng điều kiện đầu vào.|按相同輸入條件比較各模型的推薦報價。
start|Find a model|查找模型|Trouver un modèle|Найти модель|モデルを探す|Tìm mô hình|查找模型
browse|Browse the catalog|浏览模型目录|Explorer le catalogue|Открыть каталог|カタログを見る|Xem danh mục|瀏覽模型目錄
videoBrowse|Explore video models|查看视频模型|Explorer la vidéo|Смотреть видеомодели|動画モデルを見る|Xem mô hình video|查看影片模型
imageBrowse|Explore image models|查看图像模型|Explorer les images|Смотреть модели изображений|画像モデルを見る|Xem mô hình ảnh|查看圖像模型
comic|AI comics & storyboards|AI 漫剧与分镜|BD animée et storyboard|Анимированный комикс и раскадровка|AI 漫画と絵コンテ|Truyện tranh AI và phân cảnh|AI 漫劇與分鏡
commerce|E-commerce visuals|电商素材制作|Visuels e-commerce|Контент для интернет-магазина|EC 向け素材|Nội dung thương mại điện tử|電商素材製作
videoCompare|Compare video models|视频模型对比|Comparer les modèles vidéo|Сравнение видеомоделей|動画モデルの比較|So sánh mô hình video|影片模型比較
imageCompare|Compare image models|图像模型对比|Comparer les modèles d’image|Сравнение моделей изображений|画像モデルの比較|So sánh mô hình ảnh|圖像模型比較
comparisons|Model comparisons|模型对比|Comparatifs|Сравнения|モデル比較|So sánh mô hình|模型比較
takeaway|What to check|选择前要核对什么|Points à vérifier|Что проверить|選ぶ前の確認事項|Điều cần kiểm tra|選擇前要核對什麼
details|Model details|模型详情|Détails des modèles|Сведения о моделях|モデルの詳細|Chi tiết mô hình|模型詳情
limits|Capabilities vary by model version and route. Verify supported inputs and limits on the linked EVA API page.|能力随模型版本和线路而变。请在 EVA API 核对支持的输入和限制。|Les fonctions varient selon la version et la route. Vérifiez les entrées et les limites sur EVA API.|Функции зависят от версии и маршрута. Проверьте входные данные и ограничения в EVA API.|機能はバージョンとルートによって異なります。対応入力と制約は EVA API でご確認ください。|Tính năng khác nhau theo phiên bản và tuyến. Hãy kiểm tra đầu vào và giới hạn trên EVA API.|能力隨模型版本和線路而變。請在 EVA API 核對支援的輸入和限制。
method|How the data is used|数据与方法|Méthode et données|Данные и методика|データと方法|Dữ liệu và phương pháp|資料與方法
methodBody|Specifications and meter types come from EVA API’s public catalog. Estimates are based on supported pricing rules. Illustration and official usage figures do not measure output quality.|规格与计费方式来自 EVA API 公开目录。费用按已核实的规则估算。示意图和平台用量不代表生成质量。|Les caractéristiques et unités viennent du catalogue public d’EVA API. Les estimations appliquent les règles vérifiées. Les illustrations et l’usage ne mesurent pas la qualité.|Характеристики и единицы взяты из каталога EVA API. Оценки опираются на проверенные правила. Иллюстрации и статистика не измеряют качество.|仕様と課金単位は EVA API の公開カタログに基づきます。確認した料金規則で計算します。イメージ画像や利用量は品質の指標ではありません。|Thông số và đơn vị lấy từ danh mục EVA API. Ước tính áp dụng quy tắc đã kiểm tra. Hình minh họa và số liệu sử dụng không đo chất lượng.|規格與計費方式來自 EVA API 公開目錄。費用按已核實的規則估算。示意圖和平台用量不代表生成品質。
affiliation|Run by the EVA API team. Models, access and billing are provided on eveapis.com.|由 EVA API 团队运营。模型、账户与计费服务由 eveapis.com 提供。|Un site de l’équipe EVA API. Les modèles, comptes et paiements sont gérés sur eveapis.com.|Проект команды EVA API. Модели, доступ и оплата на eveapis.com.|EVA API チームが運営。モデル、アカウント、決済は eveapis.com が提供します。|Do nhóm EVA API vận hành. Mô hình, tài khoản và thanh toán tại eveapis.com.|由 EVA API 團隊營運。模型、帳戶與計費服務由 eveapis.com 提供。
localeHelp|The destination may open in Chinese. Use the language menu on EVA API to change it.|官网可能默认显示简体中文，可在官网语言菜单切换。|La page peut s’ouvrir en chinois. Changez la langue dans le menu d’EVA API.|Страница может открыться на китайском. Выберите язык в меню EVA API.|リンク先が中国語で開く場合があります。EVA API の言語メニューで切り替えられます。|Trang đích có thể mở bằng tiếng Trung. Hãy đổi ngôn ngữ trong menu EVA API.|官網可能預設顯示簡體中文，可在官網語言選單切換。
locale|Language|语言|Langue|Язык|言語|Ngôn ngữ|語言
menu|Menu|菜单|Menu|Меню|メニュー|Menu|選單
hero|Find the right model for your next frame.|为下一帧找到合适的模型。|Le bon modèle pour votre prochaine image.|Найдите модель для следующего кадра.|次の一枚に、最適なモデルを。|Chọn mô hình phù hợp cho khung hình tiếp theo.|為下一幀找到合適的模型。
studioMeta|AI Video and Image API Model Comparison|AI 视频与生图 API 模型对比|Comparatif des API IA vidéo et image|Сравнение API для генерации видео и изображений|AI 動画・画像生成 API のモデル比較|So sánh API mô hình tạo video và ảnh AI|AI 影片與生圖 API 模型比較
heroDesc|Compare video and image APIs by input, resolution, and billing. Find the right route for your workflow on EVA API.|按输入、分辨率和计费方式比较视频与图像 API，再到 EVA API 找到适合项目的线路。|Comparez les API vidéo et image par entrée, résolution et tarif, puis choisissez une route sur EVA API.|Сравните API видео и изображений по входным данным, разрешению и цене, затем выберите маршрут в EVA API.|動画・画像 API を入力、解像度、料金で比較し、制作に合うルートを EVA API で探せます。|So sánh API video và ảnh theo đầu vào, độ phân giải và cách tính phí. Tìm tuyến phù hợp trên EVA API.|按輸入、解析度和計費方式比較影片與圖像 API，再到 EVA API 找到適合專案的線路。
toolHero|Know the cost before you generate.|生成之前，先算清成本。|Chiffrez avant de générer.|Оцените расходы до генерации.|生成する前に、費用を把握。|Biết chi phí trước khi tạo.|生成之前，先算清成本。
toolMeta|AI Video and Image Generation Cost Calculators|AI 生视频与生图成本计算器|Calcul du coût de génération vidéo et image par IA|Калькуляторы стоимости генерации видео и изображений|AI 動画・画像生成の料金計算ツール|Công cụ tính chi phí tạo video và ảnh AI|AI 生影片與生圖成本計算器
toolDesc|Estimate a single render or a full project. Compare one verified EVA API quote per model under the same conditions.|从一次生成到整个项目，按相同条件比较每个模型的一条已核验报价。|Chiffrez un rendu ou un projet entier en comparant un tarif EVA API vérifié par modèle à conditions égales.|Рассчитайте стоимость результата или проекта. Сравните по одной проверенной цене EVA API для каждой модели.|1 回の生成から制作全体まで、モデルごとに確認済みの EVA API 料金を同じ条件で比較できます。|Ước tính một lần tạo hoặc cả dự án bằng một báo giá EVA API đã kiểm tra cho mỗi mô hình.|從一次生成到整個專案，按相同條件比較每個模型的一條已核驗報價。
seeTools|Browse calculators|查看全部计算器|Voir les calculateurs|Все калькуляторы|計算ツールを見る|Xem công cụ tính|查看全部計算器
illustration|Editorial illustration|编辑示意图|Illustration éditoriale|Редакционная иллюстрация|イメージ画像|Hình minh họa|編輯示意圖
units|Billable units|计费用量|Unités facturées|Единицы тарификации|課金対象の単位数|Số đơn vị tính phí|計費用量
rate|Price per 1,000 units|每 1,000 单位的价格|Prix pour 1 000 unités|Цена за 1 000 единиц|1,000 単位あたりの料金|Giá mỗi 1.000 đơn vị|每 1,000 單位的價格
usageNote|Enter billable usage and the unit rate shown in your quote. Results use your inputs.|填写实际计费用量和报价单中的单价，结果按输入计算。|Saisissez le volume facturable et le tarif indiqué sur votre devis. Le calcul utilise ces valeurs.|Введите оплачиваемый объём и цену из тарифа. Расчёт использует ваши значения.|課金対象の使用量と見積書の単価を入力すると、その値で計算します。|Nhập mức sử dụng và đơn giá trong báo giá. Kết quả dựa trên số liệu đã nhập.|填寫實際計費用量和報價單中的單價，結果按輸入計算。
byImage|Per output image|按张|Par image|За изображение|画像単位|Theo ảnh|按張
byImageRequest|Per image generation request (four outputs)|每次生图（出四张）|Par requête d’image (quatre sorties)|За запрос изображения (четыре результата)|画像生成リクエスト単位（4 枚）|Theo yêu cầu tạo ảnh (bốn ảnh)|每次生圖（出四張）
recommendedQuote|Recommended quote|推荐报价|Tarif recommandé|Рекомендованная цена|推奨料金|Giá đề xuất|推薦報價
bySecond|Per output second|按秒|Par seconde|За секунду|秒単位|Theo giây|按秒
byRequest|Per video request|按次|Par demande vidéo|За видеозапрос|リクエスト単位|Theo yêu cầu|按次
shots|Shots or products|镜头或商品数量|Plans ou produits|Кадры или товары|カット数・商品数|Số cảnh hoặc sản phẩm|鏡頭或商品數量
perItem|Images per item|每项出图数|Images par élément|Изображений на позицию|項目ごとの出力画像数|Số ảnh mỗi mục|每項出圖數
clipsPerItem|Videos per item|每项视频数|Vidéos par élément|Роликов на позицию|項目ごとの動画数|Số video mỗi mục|每項影片數
reset|Reset|重置|Réinitialiser|Сбросить|リセット|Đặt lại|重設
notFound|Page not found|页面未找到|Page introuvable|Страница не найдена|ページが見つかりません|Không tìm thấy trang|找不到頁面
skip|Skip to content|跳转至正文|Aller au contenu|К содержанию|本文へスキップ|Chuyển đến nội dung|跳至正文
scenarios|Workflows for creators|创作场景|Scénarios de création|Сценарии создания|制作ワークフロー|Quy trình sáng tạo|創作場景
allTopics|All tutorials|全部教程|Tous les tutoriels|Все инструкции|すべてのチュートリアル|Tất cả hướng dẫn|全部教學
perUnit|Price and billing|价格与计费|Prix et facturation|Цена и тарификация|料金と課金|Giá và thanh toán|價格與計費
startHere|Choose a tool|选择计算器|Choisir un calculateur|Выбрать калькулятор|ツールを選ぶ|Chọn công cụ|選擇計算器
compareDesc|Compare supported inputs and output sizes. Use the same settings before comparing costs.|对照支持的输入和输出尺寸。比较费用前，先统一生成条件。|Comparez les entrées et tailles de sortie. Utilisez les mêmes réglages avant de comparer les coûts.|Сверьте входные данные и размеры выхода. Для сравнения цен задайте одинаковые параметры.|入力形式と出力サイズを比較。費用比較では生成条件をそろえてください。|So sánh đầu vào và kích thước đầu ra. Dùng cùng thiết lập khi so sánh chi phí.|對照支援的輸入和輸出尺寸。比較費用前，先統一生成條件。
catalogDesc|Browse EVA API models with one recommended quote per model. Check the linked model details before integration.|浏览 EVA API 模型，每个模型提供一条推荐报价。接入前请在官网核对参数。|Consultez les modèles EVA API et un tarif recommandé par modèle. Vérifiez la documentation avant l’intégration.|Изучите модели EVA API и рекомендованную цену каждой. Перед интеграцией проверьте условия.|EVA API の各モデルを推奨料金とともに確認できます。導入前に詳細をご確認ください。|Xem các mô hình EVA API, mỗi mô hình có một báo giá đề xuất. Kiểm tra tài liệu trước khi tích hợp.|瀏覽 EVA API 模型，每個模型提供一條推薦報價。接入前請在官網核對參數。
from|From|起|À partir de|От|から|Từ|起
scrollExplore|Scroll to explore|滚动探索|Faites défiler pour explorer|Прокрутите, чтобы смотреть|スクロールして探索|Cuộn để khám phá|捲動探索
motionTitle|Real outputs, in motion|真实生成，动态呈现|Résultats réels en mouvement|Реальные результаты в движении|実出力を、動きで|Kết quả thật, trong chuyển động|真實生成，動態呈現
motionNote|Licensed Seedance 2.0 community examples, shown as generated. Silent loops play when in view.|来自社区提示词库的 Seedance 2.0 授权示例，按原始生成结果展示。静音循环会在进入视口时播放。|Exemples Seedance 2.0 sous licence issus de la communauté, affichés tels quels. Les boucles silencieuses démarrent à l’affichage.|Лицензированные примеры Seedance 2.0 из сообщества, показаны как сгенерированы. Беззвучные циклы запускаются при появлении на экране.|コミュニティの Seedance 2.0 実例（ライセンス済み）を生成時のまま表示します。画面内に入ると無音ループが再生されます。|Ví dụ Seedance 2.0 có giấy phép từ cộng đồng, hiển thị nguyên bản. Vòng lặp im lặng phát khi xuất hiện trên màn hình.|來自社群提示詞庫的 Seedance 2.0 授權範例，依原始生成結果呈現。靜音循環會於進入視窗時播放。
realExample|Real example|真实示例|Exemple réel|Реальный пример|実例|Ví dụ thực tế|真實範例
playVideo|Play video|播放视频|Lire la vidéo|Воспроизвести видео|動画を再生|Phát video|播放影片
pauseVideo|Pause video|暂停视频|Mettre en pause|Приостановить видео|動画を一時停止|Tạm dừng video|暫停影片
watchPrompt|Read the source prompt|查看原始提示词|Voir le prompt source|Открыть исходный промпт|元のプロンプトを見る|Xem prompt gốc|查看原始提示詞
evaCase|EVA case|EVA 案例|Cas EVA|Кейс EVA|EVA ケース|Ca EVA|EVA 案例
promptLibraryMeta|Browse original prompt drafts by media, model and scenario. Copy plain text or share a link with a model preselected.|按媒介、模型和场景浏览原创提示词草稿。可复制纯文本，也可分享预选模型的链接。|Parcourez des prompts originaux par média, modèle et scénario. Copiez le texte brut ou partagez un lien avec le modèle présélectionné.|Выбирайте оригинальные промпты по типу, модели и сценарию. Копируйте обычный текст или делитесь ссылкой с выбранной моделью.|メディア・モデル・シーン別にオリジナルのプロンプト草案を探し、プレーンテキストをコピーしたりモデル選択付きリンクを共有できます。|Duyệt prompt nguyên bản theo loại nội dung, mô hình và kịch bản. Sao chép văn bản thuần hoặc chia sẻ liên kết đã chọn mô hình.|依媒介、模型與情境瀏覽原創提示詞草稿。可複製純文字，也可分享預選模型的連結。
authorAbout|About the author|关于作者|À propos de l’auteur|Об авторе|著者について|Về tác giả|關於作者
authorRole|Developer, EVA API|EVA API 开发者|Développeur, EVA API|Разработчик EVA API|EVA API 開発者|Nhà phát triển, EVA API|EVA API 開發者
authorBio|Aiden builds EVA API’s pricing calculators, model comparisons and integration guides for AI video and image generation APIs.|Aiden 是 EVA API 开发者，负责 AI 视频与图像生成 API 的成本计算器、模型对比与接入指南。|Aiden est développeur chez EVA API et conçoit les calculateurs de coûts, comparatifs de modèles et guides d’intégration pour les API de génération vidéo et d’image.|Aiden — разработчик EVA API: он создаёт калькуляторы стоимости, сравнения моделей и руководства по интеграции API генерации видео и изображений.|Aiden は EVA API の開発者で、AI 動画・画像生成 API の料金計算ツール、モデル比較、導入ガイドを制作しています。|Aiden là nhà phát triển của EVA API, phụ trách công cụ tính chi phí, so sánh mô hình và hướng dẫn tích hợp API tạo video và hình ảnh bằng AI.|Aiden 是 EVA API 開發者，負責 AI 影片與圖像生成 API 的成本計算器、模型比較與接入指南。
by|By|作者|Par|Автор|著者|Tác giả|作者
modelNote|Quotes above use the default EVA API group for the main route. EVA’s series page lists additional routes and current prices.|表中报价为 EVA API 默认分组下主线路的价格。其他线路与最新价格以 EVA API 系列页为准。|Les tarifs ci-dessus correspondent au groupe par défaut d’EVA API pour la route principale. La page de la série sur EVA API présente les autres routes et les prix actuels.|Цены выше — для основной линии в группе EVA API по умолчанию. Другие линии и актуальные цены смотрите на странице серии EVA API.|上の料金は EVA API のデフォルトグループにおける主ルートの価格です。その他のルートと最新料金は EVA API のシリーズページで確認できます。|Giá trên là của tuyến chính trong nhóm mặc định của EVA API. Các tuyến khác và giá hiện tại có trên trang dòng mô hình của EVA API.|表中報價為 EVA API 預設分組下主線路的價格。其他線路與最新價格以 EVA API 系列頁為準。
`;
const messageMap = Object.fromEntries(rows.trim().split('\n').map(line => {
  const [key, ...values] = line.split('|');
  if (values.length !== columns.length || values.some(value=>!value)) throw new Error('Incomplete translations for ' + key);
  return [key, values];
}));
export function translate(lang, key) {
  const value = messageMap[key]?.[columns.indexOf(lang)];
  if (!value) throw Error('Missing localized string: ' + lang + '/' + key);
  return value;
}
export function fromRow(lang, row) {
  const values = row.split('|');
  if (values.length !== columns.length || values.some(value=>!value)) throw Error('Incomplete editorial translations');
  return values[columns.indexOf(lang)];
}
