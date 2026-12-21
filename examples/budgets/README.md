# Seedance and GPT Image API budget guard

[Seedance API prices](https://lonemade.com/en/pricing/seedance/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_seedance_prices) · [Image API cost per 1,000](https://lonemade.com/en/pricing/image-api/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_image_prices) · [What can $15 buy?](https://t2do.cc/en/tools/budget-limit/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_limits) · [Node.js budget guard](https://lonemade.cn/guides/api-budget-guard/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_guard)

Will 40 five-second clips fit under $15 if you reserve four extra generations? At an illustrative $0.07 per second you need $15.40. With three extra generations the estimate drops to $14.98. The command below uses the current public USD snapshot, so your results can change.

Run from the repository root with Node.js 22 or later. No packages or API key are required. Only the first command uses the network.

```sh
curl -fsS https://t2do.cc/datasets/pricing.json -o .sundas-rates.json
node examples/budgets/limit.mjs .sundas-rates.json seedance-2-5 720p 5 15 40 4
node examples/budgets/limit.mjs .sundas-rates.json gpt-image-2-fast 1024x1024 0 2 100 10
```

Each line checks a separate budget. After the filename, pass the public model ID, resolution, seconds per job (0 for images), budget in the file currency, planned jobs and extra jobs. The t2do.cc file uses USD and `usd`; historical CNY files with `cny` still work. Calculations first return to the internal CNY basis, so display conversion is applied only once. Use only per-second video or per-image rates with a single output and no reference inputs. The default billing group applies.

Only exit code 0 passes the estimate. Code 2 means over budget. On other errors, check the snapshot expiry and model settings. The tool never submits a generation, reserves funds or checks your account balance. Reserve funds atomically before running concurrent jobs.

## 中文用法

在仓库根目录运行以上命令。视频示例计算 40 条 5 秒镜头和 4 次重做，图片示例计算 100 张商品图和 10 张返工。两个示例分别使用 15 美元和 2 美元预算。脚本按文件的 `currency` 读取 `usd` 或历史 `cny` 字段，内部仍先用人民币计算。只在退出码为 0 时继续，报价过期时重新下载。按次收费或带参考素材的任务请用在线计算器核价。

## Compare cost per usable video or image

A lower unit price can cost more on delivery. Try this illustrative comparison in the [interactive calculator](https://t2do.cc/en/tools/usable-output-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_delivery) or run it entirely offline from the repository root.

```sh
node examples/budgets/delivery.mjs 2 20 10 3 20 18
```

| Option | Cost per generation | Paid outputs | Accepted | Cost per accepted output |
| --- | ---: | ---: | ---: | ---: |
| A | $2 | 20 | 10 | $4.00 |
| B | $3 | 20 | 18 | $3.33 |

Each group of three arguments represents one option. Use the same prompt set, output format and acceptance criteria for both. The example uses hypothetical counts. For varying job prices, enter total charges divided by paid outputs as the unit price. Zero accepted outputs give no meaningful unit cost.

[中文计算器](https://t2do.cc/zh-cn/tools/usable-output-cost/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=zh-cn_delivery) 支持输入两组实际单价、付费生成数和采用数。示例中的采用率仅用于演算。
