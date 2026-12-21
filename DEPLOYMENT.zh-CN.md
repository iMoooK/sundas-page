# EVA API 视频与图像生成引流站

三站从同一项目独立构建。所有官网主按钮按任务指向 EVA API 的模型详情、具体线路报价或接口文档。获取密钥的入口指向 EVA API 注册页。

| 网站 | 首版内容 | 语言与本地端口 |
| --- | --- | --- |
| lonemade.com | 生图与生视频目录、8 个主推系列、2 个模型对比和漫剧、电商应用指南 | 7 种语言，18101 |
| t2do.cc | 生视频、生图、线路比价、漫剧、电商、通用用量计算器 | 7 种语言，18102 |
| lonemade.cn | 2 个教程分类、6 个接入与排错教程、2 个项目实战 | 仅简体中文，18103 |

两个国际站提供简体中文、英语、法语、俄语、日语、越南语和繁体中文，根路径默认进入英语。计算条件可通过网址保留，分享链接时建议确认其中没有需要保密的信息。

## 本地构建与验证

需要 Node.js 24 或兼容的 Node.js 22.23.4+，以及 npm。

```bash
npm ci
npm test
npm run build
npm run verify
```

构建输出位于 `dist/<domain>/`，包含预生成的 HTML、站点地图、语言互链、规范网址和公开抓取设置。启动页面服务可记录去重点击。`npm run verify` 核验三个站的内容网址。

```bash
SITE_DOMAIN=lonemade.com PORT=18101 npm run serve
SITE_DOMAIN=t2do.cc PORT=18102 npm run serve
SITE_DOMAIN=lonemade.cn PORT=18103 npm run serve
```

以上每条在独立进程中执行。开发时可使用 `SITE_DOMAIN=t2do.cc npm run dev`，打开 `/en/`。

## 数据与计费

[公开报价接口](https://www.eveapis.com/api/pricing)提供模型、线路和计费信息。同步程序对照[官方站点地图](https://www.eveapis.com/sitemap.xml)确认直达链接。前台将计费档位和线路合并，当前快照展示 11 个视频模型和 13 个图像模型。每个模型只有一个推荐报价来源，21 个可直接计算。

Seedance 2.5、2.5 Flash、2.0、2.0 Fast 和 2.0 Mini 固定使用主推的 L 线路。如果该线路暂时不可用，保留模型入口并暂缓估价。其他选型结合 EVA 公开用量、已观测成功率和报价，前台仍只显示模型名。

计算器按默认计费分组报价。输入规格或参考素材条件不适用、来源字段冲突、报价超过 48 小时或计费表达式无法确认时，界面提供官网核价链接。未知报价不会显示为零元。漫剧工具支持不同镜头时长和针对单个镜头的重做次数，输入如 `5, 8×2, 5` 时，第二个镜头按两次估算。付费实测在首版停用。

```bash
npm run sync -- .runtime/catalog-preview.json
CATALOG_FILE="$PWD/.runtime/catalog-preview.json" npm run build
```

内置示意图用于展示使用场景。API 费用引用、官方规格和模型表现分别呈现。

## Docker 与现有 Nginx

```bash
cp -n .env.example .env
docker compose up -d --build
docker compose ps
```

将 [Nginx 接入示例](ops/nginx.conf.example)的对应 `location` 合并到现有的三个 HTTPS 域名配置。默认只将站点端口绑定宿主机回环地址。Nginx 若在容器中运行，可经共享网络访问各应用服务名的 8080 端口。现有域名解析和 HTTPS 管理由服务器上的既有服务接管。

接入前核对 DNS、证书和端口。管理员在目标环境检查 Nginx 配置后平滑加载。逐站确认首页、深层链接、HTTPS、404、官网落点和旧服务访问正常。Cloudflare 等反向代理若有抓取限制，需在上线环境核对 [Google 索引与摘要资格](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide?hl=zh-cn)及 [OAI-SearchBot 访问](https://developers.openai.com/api/docs/bots)。

### 两台服务器分开部署

使用本地看板、写作配置或写作状态查询前，复制 `ops/hosts.example` 为 `ops/hosts.local`，依次填入国际站主机和中文站主机，每行一个 SSH 主机名或 IPv4 地址。工具使用已有的 SSH 公钥和已验证的主机记录。请勿提交本机配置或运行数据。

部署目录均为 `/opt/eva-landing`，Compose 项目名为 `eva-landing`。

| 服务器 | Compose 服务 | `DEPLOY_SITES` |
| --- | --- | --- |
| 国际站主机 | `selection calculators updater price-sync` | `lonemade.com,t2do.cc` |
| 中文站主机 | `tutorials updater price-sync` | `lonemade.cn` |

`SUNDAS_IMAGE` 用于指定两边共同使用的镜像标签。Docker Hub 不可用时，可把另一台服务器构建的同架构镜像用 `docker image save` 和 `docker image load` 传过去。

只更新代码时，`ops/Dockerfile.overlay` 以已有的 `SUNDAS_IMAGE` 作为 `BASE_IMAGE`，把 `src`、`content`、`public`、`data`、`scripts` 和 `astro.config.mjs` 放回 `/app/` 对应位置。它沿用基础镜像里的锁文件与依赖，不运行安装、构建或联网命令。

两个国际站的 Nginx 域名配置在海外机的 `/etc/nginx/conf.d/eva-landing-sites.conf`。HTTP ACME 验证使用 `/opt/eva-landing/acme`，两套证书独立续期。中文站沿用 `/etc/nginx/sites-available/lonemade.cn` 及既有 Certbot 证书与续期方式。

## 更新、版本与故障恢复

报价任务默认每 5 分钟从 EVA 核验公开报价，写作更新仍按原来的 6 小时周期检查。三个站各自核验构建结果，使用单站版本目录发布。某个站验证失败时，服务保留其上一个有效版本。公开数据临时不可用时沿用最近一次有效快照，过期金额仍会暂停展示。

```bash
docker compose logs --tail 100 updater
docker compose logs --tail 100 price-sync
docker compose run --rm updater node scripts/update.mjs --offline
docker compose run --rm updater node scripts/update.mjs --rollback t2do.cc
```

一次性操作与定时更新共用发布锁，若任务正在运行，稍后再尝试。回退会切换单站的完整版本。下一次成功更新会重新验证最新内容。若要暂时冻结所有自动发布，可暂停 `updater` 和 `price-sync` 容器。备份 `releases`、`operations` 和 `events` 数据卷以及服务器配置，恢复后先对照版本和报价时间再开放访问。

## 可配置文本模型

在 Mac 双击 [配置深度写作](ops/配置深度写作.command)，输入专用 DeepSeek 密钥。隐藏输入通过 SSH 标准输入写入两台更新容器的 operations 卷，文件权限 0600，不放入项目、命令行参数或网页。两台分别提示成功后生效。若中途失败，重新运行可覆盖。输入 OFF 可停用并清除当前配置中的密钥。备份 operations 时同样保护密钥。配置文件优先于通用环境变量。

每六小时同步后，仅在北京时间 20 点至次日 7 点之间发起 deepseek-flash 请求。中文起稿、改稿及中外文审稿和逐语言翻译使用高强度思考，压缩字段用普通模式。思考用量包含在输出计费中，仅记录返回的用量数字。每台每轮至多一篇，按北京时间当月剩余天数、各站预算余额与本月平均稿费动态排期。中文站常规稿约一天一篇，国际站每站最快约两天一篇。稿费较高时延长间隔，规格变动可提前。选题优先新型号、已有文章的规格变化和近 28 天的站内型号点击。文章满 60 天可重新评估。同期校验中文原稿、国际站六种译文及单独的审稿结果。审核使用相同模型，仍需留意事实错误。文章按站点选题，以一个实际问题和 3 至 9 个小节展开，标题与同站及可读取的其他站点 RSS 比对。价格用本地计价规则重新计算，长标题、长摘要单独压缩。已校验的语言保存在 operations 数据卷中的 editor_drafts 表，未完成的稿件下次优先续写，超过 30 天未更新的缓存清理。三站 Seedance 2.5 专题使用人工维护的正文，自动写作不会覆盖。未通过不替换旧文，实时价格表直接读取公开目录。

月度预估预算为三站共 10 元，每站三分之一，按北京时间自然月计。发请求前按输入字节加余量及输出上限以峰时费率预留，成功返回用量后按谷时未命中缓存的价格估算，无用量保留预留值。余额不足该站当月停写，次月自动恢复。用 node ops/writing-status.mjs 查看。此估算不含密钥其他使用，费率变化时需更新 scripts/newsroom.mjs。通用接口仅适用于另行配置的兼容服务，默认关闭，计费逻辑仅针对官方 Flash。

## 引流统计

链接参数区分来源域名、语种、专题、位置和型号。统计仅存本站产生的随机会话号、页面与来源域名，链接可在统计接口不可用时继续正常打开。媒体 URL、提示词和密钥不进入引流参数。

```bash
docker compose exec selection node scripts/report.mjs
```

报告按站点、页面及语言列出浏览会话和点击会话。无来源的访问保留为未知。首版统计的是出站点击，实际到达、注册和付费需要后续接通 EVA API 主站数据。上线后按第 7 天和第 28 天复核搜索平台数据，排名和 AI 引用由相应平台决定。

## 首版素材

[素材说明](ops/media.md)记录了三个站内示意图的生成方式和提示词。

## 访问、抓取和收录

- 站点按 UTC 日和会话统计首次可识别外部来源，单独列出 GitHub 入口、计算、复制、联系方式点击和报价下载点击。点击不表示实际注册或付款。每个动作在同一页面和会话中去重。
- 服务端在事件库的 crawl_daily 表按站点、日期、UA 类别、资源类型和 HTTP 状态码聚合 GET 与 HEAD 请求。请求未到达页面服务时不会被计入。UA 可伪造。
- 两个国际站保留 sitemap.xml，另提供 sitemap-index.xml 和七份语言地图。看板启动后每小时从本机和两台部署主机分别读取主地图。
- 看板从 .runtime/review/google-index-YYYY-MM-DD.csv 读取最近两份完整的 Search Console 检查结果，列名为 url,google_status,last_crawl_utc,google_canonical。数据行四列均使用双引号。按站点统计快照的收录净变化。没有登录凭据时保留上次数据。
- 需要独立复核最近七个完整 UTC 日与前七天时，可按[监控对比说明](monitor/README.md)在服务器只读运行 `monitor/compare.mjs`。它复用现有查询行并单列搜索来源、AI 来源标记、EVA 点击、Google 抓取、sitemap 请求与人工核实引用；不加入价格同步或写作周期。
- t2do.cc 的默认分组无参考素材报价由更新进程写入 operations 卷中的 price_daily 表。记录以同步时间为准，离线构建不会把旧报价标记为今天的价格。历史 JSON 最多展示 90 个有数据的日期。
- 更新容器的 watch 模式根据上次成功同步时间推算下一轮。更换镜像后需要立即发布本地修改时，先使用对应项目的 docker compose run --rm --no-deps updater node scripts/update.mjs --offline。
- `price-sync` 默认每 5 分钟读取 EVA 公开报价。已发布的模型、报价和线路没变时跳过构建，报价核验时间达到 24 小时会更新一次。取数失败时保留上次发布的报价。价格任务不会调用写作服务，两项任务共用发布锁。

- 官方对比基准维护在 src/lib/official-pricing.mjs。按火山方舟公开表逐档复核后更新金额和 officialChecked。基准 30 天后自动停止报价和计算。EVA 继续沿用 5 分钟核验及 48 小时展示窗口。Seedance 只认 L 线，Seedream 的输入仅用于计算用户提供的同规格报价。
