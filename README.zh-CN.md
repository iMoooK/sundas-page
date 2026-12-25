# AI 生视频与生图 API · 模型选型、费用计算与接入教程

[English](README.md) · 简体中文

十个 Seedance 镜头，有两个要重做，预算该加多少？给一千件商品做主图，按张计费和按次计费差多少？这里是[EVA API](https://www.eveapis.com/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_home) 团队维护的三个工具站源码，可以直接在线使用。

[查看最新价格](https://www.eveapis.com/pricing?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_pricing) · [视频生成 API 文档](https://www.eveapis.com/docs/published/video-generation-api?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_video_docs) · [图像生成 API 文档](https://www.eveapis.com/docs/published/image-generation-api?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_image_docs)

[Seedance API 秒价对比](https://lonemade.com/zh-cn/pricing/seedance/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_seedance_prices) · [千张生图报价](https://lonemade.com/zh-cn/pricing/image-api/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_image_prices) · [15 美元能生成多少？](https://t2do.cc/zh-cn/tools/budget-limit/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_limits) · [提交前拦截超预算任务](https://lonemade.cn/guides/api-budget-guard/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_guard)

[本地运行免费预算检查](examples/budgets/README.md)
[按实际采用数量比较成片和生图成本](https://t2do.cc/zh-cn/tools/usable-output-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_delivery) · [Node.js](examples/budgets/delivery.mjs)

## 按项目选工具

| 项目 | 选模型 | 算预算 | 写代码 |
| --- | --- | --- | --- |
| 图生视频 | [Seedance vs Veo](https://lonemade.com/zh-cn/compare/seedance-vs-veo/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_compare) | [视频成本计算器](https://t2do.cc/zh-cn/tools/video-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_video) | [Python](https://lonemade.cn/guides/seedance-python/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_python) · [Node.js](https://lonemade.cn/guides/seedance-node/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_node) |
| 电商商品图 | [商品图模型对比](https://lonemade.com/zh-cn/compare/product-image-models/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_products) | [1,000 张商品图](https://t2do.cc/zh-cn/cost/1000-product-images/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_batch) | [参考图编辑](https://lonemade.cn/guides/reference-image-editing/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_edit) |
| AI 漫剧 | [分镜工作流](https://lonemade.com/zh-cn/guides/ai-comics/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_story) | [一分钟漫剧](https://t2do.cc/zh-cn/cost/one-minute-comic/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_minute) | [漫剧实战](https://lonemade.cn/guides/ai-comics/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_comic) |

## 生成可运行的请求代码

在浏览器中配置参数并下载脚本。页面不会收集提示词，也不需要输入密钥。下面的命令只打印请求体，不联网。

| 模型 | 在线工具 | 源码 |
| --- | --- | --- |
| Seedance 2.5 | [生成请求](https://t2do.cc/zh-cn/tools/video-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_video_builder#request-builder) | [Python](examples/video/request.py) · [Node.js](examples/video/request.mjs) · [cURL](examples/video/request.sh) · [JSON](examples/video/request.json) |
| GPT Image 2 Fast | [生成请求](https://t2do.cc/zh-cn/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_image_builder#request-builder) | [Python](examples/image/request.py) · [Node.js](examples/image/request.mjs) · [cURL](examples/image/request.sh) · [JSON](examples/image/request.json) |

```sh
python3 examples/image/request.py
node examples/video/request.mjs
sh examples/video/request.sh
```

仅在确定要付费生成时追加 `--send`。请在服务端设置 `EVA_API_KEY`。视频还需设置每个镜头唯一的 `REQUEST_ID`，并保存返回的任务编号。超时后先核对记录，避免重复提交。

## 下载生视频和生图 API 报价

[视频 CSV](https://t2do.cc/datasets/video-pricing.csv) · [图片 CSV](https://t2do.cc/datasets/image-pricing.csv) · [当前报价 JSON](https://t2do.cc/datasets/pricing.json) · [每日历史 JSON](https://t2do.cc/datasets/history.json)

t2do.cc 文件仅收录计费规则明确、可直接核价的模型。默认分组，不含参考素材；展示金额为美元，JSON 使用 `currency: "USD"` 和 `usd` 字段，并按 7.3 从内部人民币计算值换算一次。历史文件使用同一币种和字段。域名 lonemade.cn 的下载继续使用 `currency: "CNY"` 与 `cny`。比较前先区分按秒、按次和按张计费，部分模型一次请求会输出多张。用 `checkedAt` 和 `validUntil` 核对时效。历史文件按北京时间保留每天最后一份有效快照，最多展示最近 90 个有记录的日期。

在[视频计算器](https://t2do.cc/zh-cn/tools/video-cost/?utm_source=github&utm_campaign=sundas_page&utm_medium=referral&utm_content=zh-cn_video)里点 **复制预算链接**，对方打开后会用相同参数和最新报价重新计算。

## 用 CSV 算一整批素材的费用

[漫剧分镜表](examples/budgets/comic.csv)包含 20 张分镜图和 10 个视频镜头，其中两个镜头各重做一次。[电商清单](examples/budgets/commerce.csv)包含 200 张主图、800 张详情图和 10 条短片。把第一列改成唯一的镜头号或 SKU。`attempts` 含首次生成。图片的秒数填 0。

```sh
curl -fsS https://t2do.cc/datasets/pricing.json -o .sundas-rates.json
node examples/budgets/estimate.mjs examples/budgets/comic.csv .sundas-rates.json
node examples/budgets/estimate.mjs examples/budgets/commerce.csv .sundas-rates.json
```

只下载公开报价，清单在本地计算。使用不带引号的模板格式，仅支持按张生图及已知时长范围的视频，不计参考素材费用。报价过期或无法匹配时会停止计算。

## Seedance 2.5 算例：成片 80 秒，为什么要按 96 秒预算？

10 个镜头，每个 8 秒。假设按生成秒数计费，只有两个镜头各完整重做一次，其他八个一次通过。把所有镜头的尝试次数都填成 2，会误算成 160 秒。

| 方案 | 生成秒数 | 假设每秒 $0.07 |
| --- | ---: | ---: |
| 全部一次通过 | 10 × 8 = 80 | $5.60 |
| 重做两个完整镜头 | 80 + 2 × 8 = 96 | $6.72 |
| 只补两段 4 秒的特写 | 80 + 2 × 4 = 88 | $6.16 |

[打开已填好参数的 96 秒估算](https://t2do.cc/zh-cn/tools/video-cost/?videoModel=seedance-2-5&videoCount=12&videoSeconds=8&videoAttempts=1&videoSize=720p&videoReferenceSeconds=0&utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_retakes) · [比较不同分辨率的报价](https://lonemade.com/zh-cn/insights/seedance-2-5/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_resolution)

用 Node.js 24 运行[本地算例](examples/video-budget.mjs)。第一个参数是每秒单价，`8x2` 表示一个 8 秒镜头总共生成两次。无需安装依赖、填写密钥或调用模型。

```sh
node examples/video-budget.mjs 0.07 8x2 8x2 8 8 8 8 8 8 8 8
# { plannedSeconds: 80, billedSeconds: 96, cost: 6.72 }
```

示例单价仅供演算。若按次计费，补两段短镜头和重做两个完整镜头的请求数相同，缩短时长未必省钱。正式报价前请核对分辨率、参考素材与计费单位。

## Seedance 2.5 L 线 Python 示例

在仓库根目录运行 `python3 examples/video/seedance.py`，离线查看 720p、5 秒的请求。需要测试真实接入时，按[示例运行说明](examples/video/README.md)提交一次，保存任务编号后再查询和下载。[中文接入教程](https://lonemade.cn/guides/seedance-python/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_seedance_workflow)。

## 离线核对 Seedance 2.6 请求与费用

[Seedance 2.6 离线示例](examples/seedance-26/README.md)会为标准和 Flash 首选按秒 L 线，预览请求并按带日期的本地价格快照计算费用；没有 L 线时不会改算旧线路。Node.js、Python 和 shell 命令都不需要 API 密钥、不会联网，也不会发起付费生成；传入自己下载的 `pricing.json` 后可用 `--rates` 在本机重算。

需要选版本时先读 [Seedance 2.6 指南](https://lonemade.com/zh-cn/insights/seedance-2-6/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_seedance26)，再打开[动态费用计算器](https://t2do.cc/zh-cn/tools/video-cost/?videoModel=seedance-2-6&videoSize=720p&videoCount=1&videoSeconds=5&utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_seedance26_cost)或[Seedance 2.6 提示词](https://t2do.cc/zh-cn/tools/prompts/?model=seedance-2-6&utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_seedance26_prompts#prompt-examples)。示例库里的授权视频作品由 Seedance 2.0 生成，页面保留真实模型归属，不会把它们标成 2.6 成品。

## 提交视频任务超时，能直接重发吗？

超时时，服务端可能已经接单。拿到任务 ID 就立即保存，先查询原任务状态。没拿到 ID 时，先用请求日志和平台任务记录核对，避免重复生成和计费。 [查看 Python 和 Node.js 恢复示例](https://lonemade.cn/insights/seedance-2-5/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_recovery)

## 多语言工具

| 语言 | 视频模型 | 生图计算器 |
| --- | --- | --- |
| English | [Video models](https://lonemade.com/en/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_models_en) | [Image cost](https://t2do.cc/en/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_images_en) |
| 简体中文 | [视频模型](https://lonemade.com/zh-cn/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_models_zh-cn) | [生图费用](https://t2do.cc/zh-cn/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_images_zh-cn) |
| Français | [Modèles vidéo](https://lonemade.com/fr/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_models_fr) | [Coût des images](https://t2do.cc/fr/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_images_fr) |
| Русский | [Видеомодели](https://lonemade.com/ru/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_models_ru) | [Стоимость изображений](https://t2do.cc/ru/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_images_ru) |
| 日本語 | [動画モデル](https://lonemade.com/ja/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_models_ja) | [画像生成費用](https://t2do.cc/ja/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_images_ja) |
| Tiếng Việt | [Mô hình video](https://lonemade.com/vi/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_models_vi) | [Chi phí tạo ảnh](https://t2do.cc/vi/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_images_vi) |
| 繁體中文 | [影片模型](https://lonemade.com/zh-tw/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_models_zh-tw) | [生圖費用](https://t2do.cc/zh-tw/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_images_zh-tw) |

供文档检索工具读取的文本索引 · [lonemade.com](https://lonemade.com/llms.txt) · [t2do.cc](https://t2do.cc/llms.txt) · [lonemade.cn](https://lonemade.cn/llms.txt)

机器可读报价 · [lonemade.com/pricing.md](https://lonemade.com/pricing.md) · [t2do.cc/pricing.md](https://t2do.cc/pricing.md) · [lonemade.cn/pricing.md](https://lonemade.cn/pricing.md) · [pricing.json](https://t2do.cc/datasets/pricing.json)

## 本地运行

```sh
git clone https://github.com/iMoooK/sundas-page.git
cd sundas-page
npm ci
npm run build
SITE_DOMAIN=t2do.cc PORT=4321 npm run serve
```

打开 http://127.0.0.1:4321/zh-cn/ · 使用 Node.js 24 和 Astro。仓库附带的是价格快照，超过 48 小时的报价会暂停估算。

需要新报价时，在启动服务前同步公开价格并重新构建

```sh
npm run sync -- .runtime/catalog-preview.json
CATALOG_FILE="$PWD/.runtime/catalog-preview.json" npm run build
```

[Docker、Nginx 与部署说明](DEPLOYMENT.zh-CN.md) · [模型选择规则](src/lib/model-selection.mjs) · [计费逻辑](src/lib/pricing.mjs)

## 维护者

由 EVA API 团队的 [Aiden Developer](https://github.com/iMoooK)（X：[@iMoK715](https://x.com/iMoK715)）维护。站外发布草稿与检查清单见 [`marketing/offsite/`](marketing/offsite/README.md)。

## 联系方式

咨询接入时可以附上模型、分辨率和预计用量。请勿在公开 Issue 中粘贴密钥或私有素材。

- 邮箱 · [97yinhao@gmail.com](mailto:97yinhao@gmail.com)
- 微信 · `okokokshutup`
- WhatsApp · [@Aiden0611](https://wa.me/8618583796290)
- Telegram · [@MsuCrazy](https://t.me/MsuCrazy)
- QQ · `510883962`
