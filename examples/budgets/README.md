# Seedance and GPT Image API budget guard

[Seedance API prices](https://lonemade.com/en/pricing/seedance/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_seedance_prices) · [Image API cost per 1,000](https://lonemade.com/en/pricing/image-api/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_image_prices) · [What can ¥100 buy?](https://t2do.cc/en/tools/budget-limit/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_limits) · [Node.js budget guard (中文)](https://lonemade.cn/guides/api-budget-guard/?utm_source=github&utm_medium=referral&utm_campaign=sundas_page&utm_content=en_guard)

Will 40 five-second clips fit under ¥100 if you reserve four extra generations? At an illustrative ¥0.46 per second you need ¥101.20. With three extra generations the estimate drops to ¥98.90. The command below uses the current public snapshot, so your results can change.

Run from the repository root with Node.js 22 or later. No packages or API key are required. Only the first command uses the network.

```sh
curl -fsS https://t2do.cc/datasets/pricing.json -o .sundas-rates.json
node examples/budgets/limit.mjs .sundas-rates.json seedance-2-5 720p 5 100 40 4
node examples/budgets/limit.mjs .sundas-rates.json gpt-image-2-fast 1024x1024 0 100 100 10
```

Each line checks a separate budget. After the filename, pass the public model ID, resolution, seconds per job (0 for images), budget in CNY, planned jobs and extra jobs. Use only per-second video or per-image rates with a single output and no reference inputs. The default billing group applies.

Only exit code 0 passes the estimate. Code 2 means over budget. On other errors, check the snapshot expiry and model settings. The tool never submits a generation, reserves funds or checks your account balance. Reserve funds atomically before running concurrent jobs.

## 中文用法

在仓库根目录运行以上命令。视频示例计算 40 条 5 秒镜头和 4 次重做，图片示例计算 100 张商品图和 10 张返工。两个示例分别使用 100 元预算。只在退出码为 0 时继续，报价过期时重新下载。按次收费或带参考素材的任务请用在线计算器核价。
