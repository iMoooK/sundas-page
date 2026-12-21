# 零成本监控对比

`compare.mjs` 与浏览器内联的 `compare-core.mjs` 只读本地数据，不访问网站、搜索平台或 AI 平台，也不调用付费接口。它们把最近七个完整 UTC 日与再前七个完整 UTC 日并排放置。流量两段窗口各须有七天的 `total` 观测行；抓取两段各须有七天的 `crawler` 观测行，或用 `history: {站点: {from, through}}`／分渠道历史范围明确标注覆盖。任一窗口不足七天时差值为 `null`，浏览器显示“不计算”，不会称为完整周增长。

- `searchSourceSessions`：现有 `source` 行里，首次来源标为搜索渠道的会话数。
- `aiSourceSessions`：首次来源标为 AI 渠道的会话数，包括已识别的来源参数。
- `observedAiReferralPageSessions`：`ai` 行里观察到 AI 来源标记的页面会话。同一会话可能访问多个页面，因此它不是去重引用次数，也不是已经核实的引用。
- `evaClickSessions`：`total` 行里记录到 EVA 出站点击的会话数，不代表到达、注册或付款。
- `googlebotPageSuccessHits`：仅统计正式 `Googlebot`／`Googlebot-*` 对 `page` 或 `root`、且状态为 200 的请求。
- `googlebotSitemapSuccessHits`：仅统计正式 Googlebot 对 sitemap 且状态为 200 的请求。
- `inspectionToolPageSuccessHits` / `inspectionToolSitemapSuccessHits`：单独统计 `Google-InspectionTool` 的页面／首页和地图 200 请求。
- `googleCrawlerNotFoundHits`：单独统计 Googlebot 与 InspectionTool 的 404；这些请求不会进入任何成功数。
- `googleCrawlerOtherHits`：Googlebot 与 InspectionTool 的非 200 页面／首页、非 200 地图、其他资源和 404 以外的状态，仍单独报告。
- `otherCrawlerSitemapSuccessHits`：Googlebot 和 InspectionTool 以外已记录爬虫的 sitemap 200 请求。
- `sitemapCrawlHits`：所有已记录爬虫的全部 sitemap 请求（含非 200），只作总数，不能冒充正式 Googlebot 成功抓取。
- `manualVerifiedCitations`：可选人工核对记录中的确认数量。

输入没有该站数据、整份来源读取失败、来源维度缺失或没有 crawler 数据时，结果为 `null`，文本模式显示 `—`。只有存在相应记录数据时，某渠道没有命中才记为 `0`。搜索来源、实际记录的 AI 来源标记和人工核实的引用分别报告，不能互相替代。

## 看板自动比较

`monitor/server.mjs` 和 `monitor/deploy/render.py` 会把 `monitor/compare-core.mjs` 内联进页面。生产数据的形状仍是 `sources` 数组，每项为 `{sites,rows,time,error,health,discovery}`：

- 本机看板在每次 `/data` 刷新后由浏览器计算比较；
- 部署页面由 `render.py` 生成一份内联比较脚本，仍只提供 `/` 与 `/data`；
- 不新增端口、服务和路由，不读写登录实现；
- 选择“全部站点”或任一站点时，对比表跟随当前选择。

## 在现有服务器只读采集

以下命令使用现有 `query.mjs` 和容器里的 `EVENT_DB`。`query.mjs` 以只读方式打开 SQLite；它不会运行更新、价格同步、写作、发布或站点采集任务。输出先放在服务器的临时目录，完成报告后删除即可。国际容器包含 `lonemade.com` 与 `t2do.cc`，国内容器包含 `lonemade.cn`。

```sh
run_dir="$(mktemp -d)"
docker compose -p eva-landing exec -T selection \
  node --input-type=module - < monitor/query.mjs > "$run_dir/selection.json"
docker compose -p eva-landing exec -T tutorials \
  node --input-type=module - < monitor/query.mjs > "$run_dir/cn.json"

node monitor/compare.mjs \
  --input "$run_dir/selection.json" \
  --input "$run_dir/cn.json" \
  --format text

rm -r "$run_dir"
```

也可以读取两个现有汇总文件；`summary.json` 覆盖国际两站，`cn.json` 覆盖中文站：

```sh
node monitor/compare.mjs \
  --input /opt/sundas-monitor/out/summary.json \
  --input /opt/sundas-monitor/out/cn.json \
  --format json
```

需要回看时用 `--through YYYY-MM-DD` 指定最后一个完整日；默认取运行时刻的前一个 UTC 日。脚本不写文件，也不会修改 `.runtime`、数据库或任何发布目录。

## 可选人工引用记录

浏览器来源参数会被清除、缺失，搜索引擎和 AI 平台也不会在此数据里证明某条回答引用了页面。需要把人工核实的引用单列时，可传入 JSON 文件：

```json
{
  "through": "2026-12-20",
  "records": [
    {
      "date": "2026-12-16",
      "site": "t2do.cc",
      "platform": "Google AI Overviews",
      "query": "Seedance 2.6 video cost",
      "url": "https://t2do.cc/en/insights/seedance-2-6/",
      "verified": true,
      "verifiedAt": "2026-12-16T12:00:00Z"
    }
  ]
}
```

```sh
node monitor/compare.mjs \
  --input /opt/sundas-monitor/out/summary.json \
  --input /opt/sundas-monitor/out/cn.json \
  --citations /path/to/citations.json \
  --format text
```

只有 `verified: true` 的记录计数。`through` 必须覆盖对应七天窗口的最后一天；否则该窗口显示 `null`，空数组也不能被误当成完整的零引用。不要把推测、搜索排名或 AI 来源会话填成已核实引用。

## 定期运行

可以把上面的只读命令交给独立定时任务，每天运行一次并只重定向标准输出。这个任务不调用写作接口，不读取价格监控周期，也不改动 `scripts/update.mjs` 的价格 5 分钟周期、写作周期或发布锁。若暂时没有人工文件，省略 `--citations` 即可，人工引用会保持 `null`。
