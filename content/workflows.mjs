import {links} from '../src/lib/catalog.mjs';

export const imageVideoRequest = {
  model:'seedance-2-5-second-line-l',
  prompt:'以 @图片1 中的水杯为主体，镜头缓慢向前，保持杯身颜色和背景稳定',
  seconds:5,
  resolution:'720p',
  aspect_ratio:'16:9',
  reference_assets:[{media_type:'image',url:'https://example.com/product-cup.jpg',role:'reference'}],
};

const submittedExample={id:'task_example',object:'video',status:'queued',progress:0};
const completionExample={id:'task_example',object:'video',status:'completed',progress:100,url:'https://example.com/video.mp4'};

export const guideDetails = {
  'text-to-image':{
    summary:'假设你要为 200 款杯子各做 5 张图，先用一张样图验证背景、光线和保存流程。下面的生成器只在浏览器内拼装请求，无需在网页填写密钥。',
    sections:[
      {title:'怎么知道图片在哪里？',body:['打开 result.json，找 data 数组。下面是模拟结构，链接和编码片段仅用于说明。拿到 url 时应及时把文件下载到自己的存储，下载请求不要携带 EVA 密钥。拿到 b64_json 时需要先解码，再按实际图片格式保存。','如果返回 error 或没有可用图片，先查响应和请求记录。网络中断不代表生成失败，重新提交可能再次计费。'],
       examples:[['图片地址 · 模拟',{data:[{url:'https://example.com/cup.png'}]}],['编码内容 · 模拟',{data:[{b64_json:'iVBORw0KGgo…'}]}]]},
      {title:'怎样把一张扩展到 1,000 张？',body:['每款商品建一个目录，用 SKU 和图片序号记录已保存的文件。200 款各 5 张等于 1,000 张。即使每次请求 5 张，按张计费的预算仍按 1,000 张计算。','按返回的数组逐张核对。若本地只有四张，先检查原响应有没有第五张的链接，优先补下载，缺图确认后再生成。']}
    ],sources:[['EVA 图片生成接口',links.imageDocs],['GPT Image 2 Fast 报价',links.pricing+'/gpt-image-2-fast']]},
  'text-to-video':{
    summary:'提交成功时先找任务编号。成片通常要等一段时间，拿到编号后就可以只查询进度，不必重复创建视频。',
    sections:[
      {title:'收到 queued，下一步怎么做？',body:['从 result.json 读取 id，和这次的 REQUEST_ID 分开保存。前者由平台返回，用来查进度。后者由你生成，用来识别同一笔提交。','在终端将 TASK_ID 设为返回的 id。下面的 GET 只查询原任务。看到 completed 后，尽快保存结果链接中的视频。'],
       examples:[['创建响应 · 模拟',submittedExample],['完成响应 · 模拟',completionExample]],
       command:'curl --fail-with-body "https://api.eveapis.com/v1/videos/$TASK_ID" -H "Authorization: Bearer $EVA_API_KEY"'},
      {title:'断网后是重试还是等待？',body:['已经拿到 id 就继续查询。若创建请求超时且没有编号，先核对平台任务记录。确需重放时，保持原始请求体和原幂等键不变，不要改用另一种语言重新序列化。','收到 409 时先等待原请求完成。若确认需要调整提示词再拍一次，那是一个新镜头，应当分配新的 REQUEST_ID 并单独计算成本。']}
    ],sources:[['EVA 统一视频接口',links.videoReference],['Seedance 2.5 报价',links.pricing+'/seedance-2-5-second-line-l']]},

  'image-to-video': {
    summary:'用 Seedance 2.5 把一张可公开访问的参考图做成 5 秒、720p 的商品短片。先提交请求并保存任务编号，再查询状态，成功后下载成片。示例中的素材与响应专供演示。',
    sections:[
      {title:'1. 参考图、首帧和首尾帧怎么选',body:[
        '要保留商品特征并让模型重新构图，用上方的 reference_assets 指定参考图。要让视频从指定画面开始，用当前型号支持的首帧字段。要控制结尾，再核对该型号是否允许同时传尾帧。',
        '先将 example.com 的示例地址替换为模型可读取的公网 HTTPS 地址。Seedance 2.5 L 线路支持 4–30 秒，1080p 和 4K 不接收参考视频。本例用的是参考图片，输入规格仍以线路文档为准。',
      ]},
      {title:'2. 保存任务编号，按任务轮询',body:[
        '提交后先保存响应的 id。带 Idempotency-Key 的请求遇到超时或 502 时，先查询已有任务，按官方规则需要重放时沿用原请求体和原幂等键。每个业务任务应使用独立的键。',
        '用同一个 API Key 调用 GET /v1/videos/{task_id}。queued 和 in_progress 表示还在处理。文档建议每 3–6 秒轮询，并为业务侧设定等待上限。',
      ],examples:[['模拟提交响应',submittedExample],['模拟成功响应',completionExample]],
        command:'curl --fail-with-body "https://api.eveapis.com/v1/videos/$TASK_ID" \\\n  -H "Authorization: Bearer $EVA_API_KEY"'},
      {title:'3. 下载结果并处理异常',body:[
        'HTTP 200 表示查询成功。任务状态为 completed 后，使用返回的 url 或 GET /v1/videos/{task_id}/content 下载。按文档在生成完成后的 24 小时内转存成片。',
        '出现 400 时，先检查型号、时长、分辨率、素材地址和字段组合。任务返回 failed 时查看 error。限流时降低并发或等待 Retry-After。超时退出轮询时保留原任务 ID，后续继续查，避免重复生成。',
      ]},
    ],
    sources:[['EVA 视频接口参数与状态',links.videoReference],['EVA 异步任务指南',links.async]],
  },
  ecommerce:{
    summary:'用 SKU 把商品图和短视频串起来。两阶段各自记录请求与结果，单项失败时只恢复对应 SKU 的步骤。',
    sections:[
      {title:'1. 为每个 SKU 保存可追踪的输入和输出',body:[
        '以 20 件商品为例，每件规划 5 张商品图和 1 段 5 秒短片。先核对生图接口是否会直接返回图片数据或返回异步任务，再决定是保存 URL、解码图片或记录任务 ID。',
        '图片下载后保存到你可控的存储，记录选作视频输入的那一张。生成短片前检查素材 URL 可访问性、目标画幅和参考图限制。',
      ],examples:[['批次跟踪记录示意',{sku:'SKU-001',image:{state:'ready',selected:'product-cup-03.webp'},video:{state:'queued',task_id:'task_example'}}]]},
      {title:'2. 失败只恢复本步骤',body:[
        '为图片与视频任务分别限制并发并按 SKU 记录请求。提交超时时先查已有视频任务。有幂等键时沿用原请求体和原键，不为同一个任务换键重复提交。',
        '失败后区分素材错误、规格错误、余额和限流。只重做对应的图或视频，保留其他商品的已验收结果。批量估价按 100 张图、20 条视频和已确定的重试次数核对。',
      ]},
    ],
    sources:[['EVA 图像接口文档',links.imageDocs],['EVA 视频接口文档',links.videoReference]],
  },
  'ai-comics':{
    summary:'用镜头编号关联分镜候选、角色参考和视频任务，单个镜头可以单独重做与替换。',
    sections:[{title:'角色参考、镜头成片与重做记录',body:['12 个镜头可以先安排每镜头 2 张候选分镜。选择其中一张生成视频，镜头表同时记录角色引用、画幅、目标秒数和最终采用的版本。','参考图能约束输入，跨镜头的一致性仍需检查。核对各线路是否接受角色参考、首帧和尾帧。将重做次数记到具体镜头，保持其余镜头的预算和成片独立。']}],
    sources:[['EVA 视频模型素材与计费矩阵',links.videoReference]],
  },
};
