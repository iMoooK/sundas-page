# Seedance 2.6 offline request and cost examples

These examples never submit a generation, open a network connection, or request an API key. Run them from the repository root with Node.js 22+ or Python 3.

Preview the default five-second, 720p standard request:

```sh
node examples/seedance-26/request.mjs
python3 examples/seedance-26/request.py
sh examples/seedance-26/request.sh
```

Choose the Flash route or another supported size by passing local arguments:

```sh
node examples/seedance-26/request.mjs --model flash --resolution 1080p --seconds 8
python3 examples/seedance-26/request.py --model flash --resolution 1080p --seconds 8
```

Calculate standard and Flash estimates from the checked-in dated snapshot:

```sh
node examples/seedance-26/cost.mjs --model standard --resolution 720p --seconds 5
node examples/seedance-26/cost.mjs --model flash --resolution 720p --seconds 5 --reference-seconds 2.6
python3 examples/seedance-26/cost.py --model standard --resolution 720p --seconds 5
```

Both standard and Flash use EVA's L route and bill by output second. The 2026-12-21T01:06:00Z snapshot records a default-group multiplier of 1: standard costs ¥0.54/s at 720p, ¥1.97/s at 1080p and ¥3.07/s at 4K; Flash costs ¥0.19/s at 720p and ¥0.56/s at 1080p. A five-second 720p clip is therefore ¥2.70 standard or ¥0.95 Flash. Both accept 4–30 seconds, and reference video adds no billed seconds at any supported resolution.

The checked-in `rates.snapshot.json` is a historical arithmetic example only, not a live quote. `fresh` reports whether a date is inside the site's 48-hour display window. Pass your own file with `--rates`; nothing is uploaded. Both the checked-in `models[]` format and the public `pricing.json` format (`currency: "USD"`, `usd` rates, `checkedAt`, and `rates[]`) are accepted. A historical public file with `currency: "CNY"` and finite `cny` rates remains supported. USD files are converted once to internal CNY at 7.3; results report `estimate` in the file currency plus `estimateCny` and `estimateUsd` so a display conversion is never applied to an already converted amount. In `pricing.json`, standard rows must use the canonical `id` `seedance-2-6` and Flash rows must use `seedance-2-6-flash`. Each row must bill one output by second, contain a finite positive `usd` or legacy `cny` rate, and use the exact L-route source: `https://www.eveapis.com/pricing/seedance-2-6-second-line-l` for standard or `https://www.eveapis.com/pricing/seedance-2-6-flash-second-line-l` for Flash. Missing L routes, wrong sources and unsupported rows are rejected; old V/J routes are never substituted. An expired snapshot still produces historical arithmetic with `fresh: false`; treat that result as an example, not a live quote.

Compare Seedance 2.5 on the [video calculator](https://t2do.cc/en/tools/video-cost/?videoModel=seedance-2-5&videoSize=720p&videoCount=1&videoSeconds=5), read the [Seedance 2.6 guide](https://t2do.cc/en/insights/seedance-2-6/), or open the [prompt examples](https://t2do.cc/en/tools/prompts/?model=seedance-2-6#prompt-examples).

## 中文说明

示例只在本机读取 JSON、生成请求和计算费用，不联网、不读取密钥，也不会提交生成。仓库内的 `rates.snapshot.json` 只是带日期的历史演算示例，不是实时报价。`--rates` 同时兼容仓库快照的 `models[]` 与公开的 `pricing.json`（`currency: "USD"`、`usd`、`checkedAt`、`rates[]`）；历史文件中的 `currency: "CNY"` 与有限正数 `cny` 费率仍可使用。美元文件按 7.3 换算一次后进入内部人民币计算；输出同时提供文件币种对应的 `estimate`、`estimateCny` 和 `estimateUsd`，不会把已经换算的展示金额再次换算。文件只在本机读取，不会上传。`pricing.json` 中标准版的 `id` 必须为 `seedance-2-6`，Flash 必须为 `seedance-2-6-flash`。每条费率必须按秒计 1 份产出、`usd` 或旧格式 `cny` 为有限正数，且 `source` 严格等于标准版 `https://www.eveapis.com/pricing/seedance-2-6-second-line-l` 或 Flash `https://www.eveapis.com/pricing/seedance-2-6-flash-second-line-l`。缺少 L 线、来源不符或规格不支持时会报错；其他旧线路不会被采用，也不会静默改算。快照过期时仍可核对历史算式，结果会显示 `fresh: false`；该结果仅作示例，不能当作实时报价。

```sh
node examples/seedance-26/request.mjs --model flash --resolution 1080p --seconds 8
node examples/seedance-26/cost.mjs --model standard --resolution 720p --seconds 5
python3 examples/seedance-26/cost.py --model flash --resolution 720p --seconds 5 --reference-seconds 2.6
```

Seedance 2.6 标准版和 Flash 都严格使用 EVA 的 L 线，并按输出秒数计费。2026-12-21T01:06:00Z 的默认分组快照记录了倍率 1：标准版 720p 为 ¥0.54/秒、1080p 为 ¥1.97/秒、4K 为 ¥3.07/秒；Flash 720p 为 ¥0.19/秒、1080p 为 ¥0.56/秒。因此 5 秒 720p 成片为标准版 ¥2.70、Flash ¥0.95。两者都支持 4–30 秒，所有支持的分辨率均不因参考视频另计秒数。

费用脚本只选择 L 线；缺少 L 线、来源不符或规格不支持时会报错，不会静默改算。过期快照会保留历史演算并输出 `fresh: false`，不能当作实时报价。2.5 的 L 线行为单独保留。[查看 Seedance 2.6 三站教程与工具](https://lonemade.com/zh-cn/insights/seedance-2-6/) · [用动态计算器比较 2.6](https://t2do.cc/zh-cn/tools/video-cost/?videoModel=seedance-2-6&videoSize=720p&videoCount=1&videoSeconds=5) · [提示词示例](https://t2do.cc/zh-cn/tools/prompts/?model=seedance-2-6#prompt-examples)
