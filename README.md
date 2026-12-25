# AI video & image APIs · Model comparison and cost calculators

English · [简体中文](README.zh-CN.md)

How much will ten Seedance clips cost if two need a second take? Which image model fits a catalog of 1,000 products? This repository contains the calculators, model comparisons and integration guides maintained by the [EVA API](https://www.eveapis.com/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_home) team.

[Check current prices](https://www.eveapis.com/pricing?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_pricing) · [Video API docs](https://www.eveapis.com/docs/published/video-generation-api?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_video_docs) · [Image API docs](https://www.eveapis.com/docs/published/image-generation-api?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_image_docs)

[Seedance API prices](https://lonemade.com/en/pricing/seedance/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_seedance_prices) · [Image API cost per 1,000](https://lonemade.com/en/pricing/image-api/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_image_prices) · [What can $15 buy?](https://t2do.cc/en/tools/budget-limit/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_limits) · [Node.js budget guard](https://lonemade.cn/guides/api-budget-guard/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_guard)

[Run the free budget check locally](examples/budgets/README.md)
[Compare the cost per usable clip or image](https://t2do.cc/en/tools/usable-output-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_delivery) · [Node.js](examples/budgets/delivery.mjs)

## Start with a project

| Project | Compare models | Estimate cost | Integration guides (中文) |
| --- | --- | --- | --- |
| Image to video | [Seedance vs Veo](https://lonemade.com/en/compare/seedance-vs-veo/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_compare) | [Video calculator](https://t2do.cc/en/tools/video-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_video) | [Python](https://lonemade.cn/guides/seedance-python/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_python) · [Node.js](https://lonemade.cn/guides/seedance-node/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_node) |
| Product photography | [Product image models](https://lonemade.com/en/compare/product-image-models/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_products) | [1,000 product images](https://t2do.cc/en/cost/1000-product-images/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_batch) | [Edit a reference image](https://lonemade.cn/guides/reference-image-editing/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_edit) |
| AI comics | [Storyboard workflow](https://lonemade.com/en/guides/ai-comics/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_story) | [One-minute episode](https://t2do.cc/en/cost/one-minute-comic/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_minute) | [Production guide](https://lonemade.cn/guides/ai-comics/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_comic) |

## Generate runnable API requests

Preview the [Seedance 2.5 L Python example](examples/video/README.md) without a key or network access:

```sh
python3 examples/video/seedance.py
```

The example also shows how to submit one paid generation, save the task ID and resume polling or downloading. [Full integration guide (中文)](https://lonemade.cn/guides/seedance-python/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_seedance_workflow).

Choose a prompt and output settings, then download a script. The builder runs locally in your browser. No API key is needed to preview the JSON.

| Model | Browser tool | Source |
| --- | --- | --- |
| Seedance 2.5 | [Build request](https://t2do.cc/en/tools/video-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_video_builder#request-builder) | [Python](examples/video/request.py) · [Node.js](examples/video/request.mjs) · [cURL](examples/video/request.sh) · [JSON](examples/video/request.json) |
| GPT Image 2 Fast | [Build request](https://t2do.cc/en/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_image_builder#request-builder) | [Python](examples/image/request.py) · [Node.js](examples/image/request.mjs) · [cURL](examples/image/request.sh) · [JSON](examples/image/request.json) |

```sh
python3 examples/image/request.py
node examples/video/request.mjs
sh examples/video/request.sh
```

Add `--send` only for a paid request. Set `EVA_API_KEY` on the server. For video, set a unique `REQUEST_ID` per job and keep the returned task ID. Check the original submission before retrying after a timeout.

## Download video and image API prices

[Video CSV](https://t2do.cc/datasets/video-pricing.csv) · [Image CSV](https://t2do.cc/datasets/image-pricing.csv) · [Current JSON](https://t2do.cc/datasets/pricing.json) · [Daily history](https://t2do.cc/datasets/history.json)

The t2do.cc files cover models with a verified calculation rule and a direct pricing page. Their `currency` is `USD`, amounts use `usd`, and every rate is converted once from the CNY calculation basis at 7.3. History uses the same format. Domestic lonemade.cn downloads retain `currency: "CNY"` and `cny`. Check the unit before comparing models. A request can produce multiple images. Use `checkedAt` and `validUntil` to check freshness. History retains the last observation per Shanghai day for up to 90 observed days.

Share a budget from the [video calculator](https://t2do.cc/en/tools/video-cost/?utm_source=github&utm_campaign=sundas_page&utm_medium=referral&utm_content=en_video) with **Copy budget link**. The link keeps the inputs and recalculates with the latest rates when opened.

## Price a storyboard or product catalog from CSV

The [comic template](examples/budgets/comic.csv) includes 20 storyboard images and ten shots, two with retakes. The [commerce template](examples/budgets/commerce.csv) includes 200 covers, 800 detail images and ten clips. Give each line a unique item ID. Attempts include the first generation. Use zero seconds for images.

```sh
curl -fsS https://t2do.cc/datasets/pricing.json -o .sundas-rates.json
node examples/budgets/estimate.mjs examples/budgets/comic.csv .sundas-rates.json
node examples/budgets/estimate.mjs examples/budgets/commerce.csv .sundas-rates.json
```

Only the public rates are downloaded. The plan stays on your device. Keep the simple unquoted CSV format. Supports per-image pricing and videos with known duration limits, without reference inputs. Expired or missing rates stop the calculation.

## Seedance 2.5 example: 80 seconds on screen, 96 seconds generated

Plan ten 8-second shots. If you regenerate two full shots once each, you pay for 12 generations at a flat per-second rate. Counting two attempts for every shot would budget for 160 seconds.

| Plan | Generated seconds | Cost at an illustrative $0.07/s |
| --- | ---: | ---: |
| First takes | 10 × 8 = 80 | $5.60 |
| Two full retakes | 80 + 2 × 8 = 96 | $6.72 |
| Two 4-second inserts instead | 80 + 2 × 4 = 88 | $6.16 |

[Open the 96-second estimate](https://t2do.cc/en/tools/video-cost/?videoModel=seedance-2-5&videoCount=12&videoSeconds=8&videoAttempts=1&videoSize=720p&videoReferenceSeconds=0&utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_retakes) · [Compare resolutions](https://lonemade.com/en/insights/seedance-2-5/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_resolution)

Run the [offline example](examples/video-budget.mjs) with Node.js 24. The first argument is your rate per second. `8x2` means two attempts total for one 8-second shot. No key, installs or API calls required.

```sh
node examples/video-budget.mjs 0.07 8x2 8x2 8 8 8 8 8 8 8 8
# { plannedSeconds: 80, billedSeconds: 96, cost: 48 }
```

The sample rate is hypothetical. For per-request pricing, compare request counts. Shorter inserts alone may save nothing. Check resolution, reference inputs and billing units before quoting.

## Preview Seedance 2.6 requests and costs offline

The [Seedance 2.6 example](examples/seedance-26/README.md) requires the per-second L route for standard and Flash, prints that request and calculates the estimate from a dated local snapshot. Missing L-route quotes are never replaced with older route arithmetic. Node.js, Python and shell commands run without an API key, network access or a paid generation. Pass your own downloaded `pricing.json` with `--rates` when you want to recalculate locally.

Read the [Seedance 2.6 guide](https://t2do.cc/en/insights/seedance-2-6/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_seedance26), check [current calculator inputs](https://t2do.cc/en/tools/video-cost/?videoModel=seedance-2-6&videoSize=720p&videoCount=1&videoSeconds=5&utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_seedance26_cost), and browse [Seedance 2.6 prompts](https://t2do.cc/en/tools/prompts/?model=seedance-2-6&utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_seedance26_prompts#prompt-examples). The licensed video results in the gallery were made with Seedance 2.0, so their model names remain visible and they are not presented as 2.6 output.

## What if a video request times out?

A timeout can occur after the service accepts a job. Save the task ID as soon as it arrives and query that task before submitting again. If the ID is missing, reconcile the submission with your request logs first. [Recovery walkthrough with Python and Node.js (中文)](https://lonemade.cn/insights/seedance-2-5/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_recovery)

## Explore in your language

| Language | Video models | Image calculator |
| --- | --- | --- |
| English | [Video models](https://lonemade.com/en/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_models_en) | [Image cost](https://t2do.cc/en/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_images_en) |
| 简体中文 | [视频模型](https://lonemade.com/zh-cn/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_models_zh-cn) | [生图费用](https://t2do.cc/zh-cn/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_images_zh-cn) |
| Français | [Modèles vidéo](https://lonemade.com/fr/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_models_fr) | [Coût des images](https://t2do.cc/fr/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_images_fr) |
| Русский | [Видеомодели](https://lonemade.com/ru/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_models_ru) | [Стоимость изображений](https://t2do.cc/ru/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_images_ru) |
| 日本語 | [動画モデル](https://lonemade.com/ja/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_models_ja) | [画像生成費用](https://t2do.cc/ja/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_images_ja) |
| Tiếng Việt | [Mô hình video](https://lonemade.com/vi/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_models_vi) | [Chi phí tạo ảnh](https://t2do.cc/vi/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_images_vi) |
| 繁體中文 | [影片模型](https://lonemade.com/zh-tw/models/video/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_models_zh-tw) | [生圖費用](https://t2do.cc/zh-tw/tools/image-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_images_zh-tw) |

Text indexes for documentation tools · [lonemade.com](https://lonemade.com/llms.txt) · [t2do.cc](https://t2do.cc/llms.txt) · [lonemade.cn](https://lonemade.cn/llms.txt)

Machine-readable pricing · [lonemade.com/pricing.md](https://lonemade.com/pricing.md) · [t2do.cc/pricing.md](https://t2do.cc/pricing.md) · [lonemade.cn/pricing.md](https://lonemade.cn/pricing.md) · [pricing.json](https://t2do.cc/datasets/pricing.json)

## Run locally

```sh
git clone https://github.com/iMoooK/sundas-page.git
cd sundas-page
npm ci
npm run build
SITE_DOMAIN=t2do.cc PORT=4321 npm run serve
```

Open http://127.0.0.1:4321/en/ · Node.js 24, Astro. The bundled catalog is a snapshot. The calculator withholds estimates older than 48 hours.

Refresh public pricing and rebuild before starting the server

```sh
npm run sync -- .runtime/catalog-preview.json
CATALOG_FILE="$PWD/.runtime/catalog-preview.json" npm run build
```

[Docker, Nginx and deployment (中文)](DEPLOYMENT.zh-CN.md) · [Model selection](src/lib/model-selection.mjs) · [Pricing logic](src/lib/pricing.mjs)

## Maintainer

Maintained by [Aiden Developer](https://github.com/iMoooK) ([@iMoK715 on X](https://x.com/iMoK715)) on the EVA API team. Off-site publication drafts and checklists live in [`marketing/offsite/`](marketing/offsite/README.md).

## Contact

For integration help, include the model, resolution and approximate volume. Keep API keys and private media out of public issues.

- Email · [97yinhao@gmail.com](mailto:97yinhao@gmail.com)
- WeChat · `okokokshutup`
- WhatsApp · [@Aiden0611](https://wa.me/8618583796290)
- Telegram · [@MsuCrazy](https://t.me/MsuCrazy)
- QQ · `510883962`
