import { links } from '../src/lib/catalog.mjs';

export const guides = [
  { slug:'text-to-image', title:'GPT Image 2 Fast 文生图 API 接入', desc:'用一张白底商品图跑通请求、识别图片返回格式，并为批量生成保留本地记录。', kind:'image', target:links.imageDocs, modified:'2026-12-14',
    steps:['先选 1024 × 1024、1 张。输入商品的颜色、材质和背景要求。要保留真实商品的准确外观，请改用参考图编辑。','下载一种脚本。以 Python 为例，在下载目录运行 python3 request.py，检查终端输出的 model、size、n 和 prompt。此时不会联网。','核对报价后，在自己的终端设置 EVA_API_KEY。只选一种语言提交一次。运行 python3 request.py --send > result.json 会产生费用，不能把其他语言版本再运行一遍当作查询。'],path:'/v1/images/generations' },
  { slug:'reference-image-editing', title:'参考图与局部修改', desc:'区分参考图合成和带遮罩的局部编辑，并核对上传格式和数量限制。', kind:'image', target:links.imageDocs,
    steps:['准备参考图。需要改局部时，先标记要替换的范围并检查遮罩尺寸与原图匹配。','根据线路选择公开 URL、上传文件或兼容字段。某些图片编辑线路需要 multipart 上传。','将参考素材和输出尺寸记入任务。重复同一业务任务前检查上一次结果是否已经保存。'], sample:{model:'YOUR_IMAGE_MODEL',prompt:'保留主体，替换背景',reference_images:['https://example.com/reference.png']}, path:'/v1/images/generations' },
  { slug:'text-to-video', title:'Seedance 2.5 文生视频 API 接入', desc:'用一个 5 秒商品镜头演示如何创建任务、保存编号，并在连接中断时继续查询。',kind:'video',target:links.videoReference,modified:'2026-12-14',
    steps:['先拍一个能验收的镜头。示例要求推近蓝色马克杯，杯柄保持朝右。只改变一个变量，方便判断重做原因。','选 720p、5 秒、16:9，下载脚本。运行 python3 request.py 或 node request.mjs 检查请求。模型 ID 中的线路标识需要原样保留。','在服务端设置 EVA_API_KEY 和本次镜头唯一的 REQUEST_ID。确认预算后，运行 python3 request.py --send > result.json 付费创建一次任务，保留请求文件和返回的编号。'],path:'/v1/videos' },
  { slug:'image-to-video', title:'图生视频与首尾帧', desc:'核对参考图、首帧、首尾帧与素材上传参数，再开展批量生成。', kind:'video', target:links.videoReference,
    steps:['先区分约束。参考图用于辅助主体外观，首帧用于固定开场画面。尾帧通常要求同时提供首帧，按线路确认。','固定单镜头的输入尺寸、时长与分辨率。不同线路的素材字段不同，按官网说明选择其中一种模式。','将原图、镜头编号和任务 ID 关联。输出缺少所需细节时只重做相关镜头，保留其余成品。'], sample:{model:'YOUR_VIDEO_MODEL',prompt:'保留商品外形，缓慢运镜',seconds:5,resolution:'720p'}, path:'/v1/videos' },
  { slug:'async-recovery', title:'异步任务轮询与超时恢复', desc:'保存原任务 ID，区分暂时不可查、失败与完成，避免重复创建。', kind:'video', target:links.async,
    steps:['持久化业务操作 ID、EVA 任务 ID、创建时间、线路及状态。密钥只放服务端，任务记录中使用密钥别名。','按文档间隔查询原任务。限流时降低并发或等待 Retry-After，退出轮询时保留处理中状态。','状态未知时按原任务查证。明确失败后才考虑重试，处理失败与费用核对，记录恢复过程。'], sample:{id:'YOUR_TASK_ID',status:'PROCESSING'}, path:'/v1/videos/YOUR_TASK_ID' },
  { slug:'billing-troubleshooting', title:'图片与视频报价排查', desc:'按线路、组别、规格和参考素材核对账单与估算差异。', kind:'video', target:links.pricing,
    steps:['在请求和账单中对齐具体线路、模型 ID 和密钥分组。默认分组的估算不适用于其他倍率。','视频分清按条、按输出秒、含参考素材的规则。图片分清按成品、按层、输出尺寸与参考图数量。','对照同一个任务 ID 的预扣和结算记录。没有最终结果时保留状态，少用四舍五入的展示价格倒推实际扣费。'], sample:{model:'YOUR_ROUTE',group:'default',outputSeconds:5,referenceSeconds:0}, path:'记录格式示例' },
  { slug:'ai-comics', title:'AI 漫剧分镜与单镜头重做', desc:'管理参考角色、镜头静帧和视频任务，只重做需要调整的镜头。', kind:'video', target:links.videoReference,
    steps:['用有序镜头表记录人物、画幅、镜头时长和交付顺序。每镜头先备两张分镜候选图。','选择一张图作为对应镜头的主要参考。将参考素材与角色表关联，检查目标线路允许的图片数量。','分镜生成与视频任务之间记录父子关系。若单镜头需重做，保存新的任务版本，合成时选择已确认通过的素材。'], sample:{shot:'shot-012',candidateFrames:2,selectedFrame:1,seconds:5,maxAttempts:2}, path:'镜头记录示例' },
  { slug:'ecommerce', title:'电商商品图与短视频批量生成', desc:'按商品编号组织参考素材、主图和短片，一次失败只重排受影响条目。', kind:'image', target:links.imageDocs,
    steps:['为每件商品建立 SKU。准备原始商品图、背景要求、参考颜色及输出尺寸。每件 5 张主图和 1 条 5 秒短片可用作估算基线。','先用生图或参考图编辑生成商品主图，再将已选图提交给支持图生视频的线路。按任务类型分别设置并发。','将返回地址保存为可管理的文件。用 SKU 和任务 ID 汇总完成率与实际费用，避免替换其他商品的已确认结果。'], sample:{sku:'SKU-001',imageOutputs:5,videoOutputs:1,secondsPerVideo:5}, path:'批次记录示例' },
];

guides.push({
 slug:'seedance-python',published:'2026-12-13',kind:'video',target:links.videoReference,
 title:'Python 提交 Seedance 视频任务并保存编号',desc:'使用 Python 标准库提交一个 5 秒视频任务，把任务编号写入本地文件，在程序中断后继续查询。',
 path:'request.json',sample:{model:'seedance-2-5-second-line-l',prompt:'陶瓷杯放在窗边，镜头缓慢推进',seconds:5,resolution:'720p',aspect_ratio:'16:9'},
 steps:['将下方参数保存为 request.json，在服务端设置 EVA_API_KEY 和本次业务唯一的 REQUEST_ID。运行会产生真实生成费用。','为每个镜头使用独立目录。若已有 task.id，直接按编号查询，避免重复提交。','遇到超时或响应缺少 id 时，先在 EVA 请求记录中按时间核对任务，不要直接重跑。'],
 codeLabel:'Python 3 · submit.py',code:`import json, os
from pathlib import Path
from urllib.request import Request, urlopen

task = Path("task.id")
if task.exists():
    raise SystemExit("已有任务，请查询 " + task.read_text())
req = Request("https://api.eveapis.com/v1/videos",
    data=Path("request.json").read_bytes(),
    headers={"Content-Type": "application/json",
             "Authorization": "Bearer " + os.environ["EVA_API_KEY"],
             "Idempotency-Key": os.environ["REQUEST_ID"]})
with urlopen(req, timeout=60) as res:
    task_id = json.load(res)["id"]
if not isinstance(task_id, str) or not task_id:
    raise ValueError("请核对请求记录")
with task.open("x") as f:
    f.write(task_id)
print(task_id)`,
 next:'seedance-node',nextTitle:'用 Node.js 读取同一份 task.id 并轮询'
},{
 slug:'seedance-node',published:'2026-12-13',kind:'video',target:links.async,
 title:'Node.js 轮询 Seedance 视频任务与超时恢复',desc:'读取已有任务编号，处理请求限流、网络超时和视频完成状态，避免重复创建任务。',
 path:'完成响应示意',sample:{id:'task_example',status:'completed',url:'https://example.com/clip.mp4'},
 steps:['使用 Node.js 22 或更高版本，将已有任务编号写入 task.id，设置 EVA_API_KEY。查询必须使用有权读取该任务的密钥。','将下方代码保存为 poll.mjs，运行 node poll.mjs。遇到限流时优先遵守 Retry-After 的等待时间。','达到轮询上限或网络中断后可用原编号继续查询。完成时请及时保存视频，避免将临时下载地址公开到日志。'],
 codeLabel:'Node.js · poll.mjs',code:`import {readFile,writeFile} from 'node:fs/promises';
import {setTimeout as wait} from 'node:timers/promises';
const id=(await readFile('task.id','utf8')).trim();
if(!id || !process.env.EVA_API_KEY) throw Error('检查编号和密钥');
const endpoint='https://api.eveapis.com/v1/videos/'+encodeURIComponent(id);
for(let i=0;i<30;i++){
  const res=await fetch(endpoint,{
    headers:{Authorization:'Bearer '+process.env.EVA_API_KEY},
    signal:AbortSignal.timeout(15000)
  });
  if(res.status===429){
    const retry=res.headers.get('Retry-After') || '30';
    const ms=/^[0-9]+$/.test(retry)?Number(retry)*1000:Date.parse(retry)-Date.now();
    if(ms>600000) throw Error('稍后用原编号恢复');
    await wait(Math.max(10000,ms||30000));
    continue;
  }
  if(!res.ok) throw Error('HTTP '+res.status);
  const task=await res.json();
  if(task.status==='completed'){
    await writeFile('result.json',JSON.stringify(task),{mode:0o600,flag:'wx'});
    console.log('结果已保存到 result.json');
    process.exit(0);
  }
  if(['failed','cancelled','canceled'].includes(task.status)) throw Error(task.status);
  await wait(10000);
}
console.log('尚未完成，请保留 task.id');`,
 next:'seedance-python',nextTitle:'用 Python 创建任务并保存 task.id'
});
