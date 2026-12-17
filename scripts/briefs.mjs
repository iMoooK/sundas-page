import {estimateFresh} from '../src/lib/pricing.mjs';
import {featured} from '../content/features.mjs';

const angles={
  'lonemade.com':{
    video:['视频 API 更换模型前，如何用同一组镜头核对构图、运动和可用率','短剧对白镜头怎样检查人物在转头前后是否一致','竖屏广告二次裁切时，怎样选择交付分辨率','运动镜头怎样在试片时区分构图问题和动作问题','电商开箱特写怎样判断一条镜头能不能用'],
    image:['生图 API 做商品主图，如何用相同构图比较候选图和返工成本','包装小字模糊时应该换尺寸还是后期排版','人像海报如何在不同裁切比例下留出文字空间','漫画角色换装后怎样比较轮廓和配色是否稳定','透明商品边缘该怎样在深浅背景下验收']
  },
  't2do.cc':{
    video:['视频 API 按秒和按次报价如何换算成一条可交付镜头的成本','新品预热视频只重做一部分，追加预算怎么算','同一条广告要交两种画幅，哪些镜头要重新生成','分镜片段删掉一半，按成片还是原始素材预算','短剧预告片需要两套开头，怎么避免重复计算共用镜头'],
    image:['批量生图报价怎样按最终采用张数计算，如何给返工留预算','同一张商品图导出几种尺寸，什么时候才多收生成费','海报从初稿到交付如何估算候选图成本','多个颜色的鞋款要拍细节图，怎么算出图张数','一组商品图有部分要换背景，如何单列重做预算']
  },
  'lonemade.cn':{
    video:['视频 API 提交后超时，如何用本地任务表避免重复生成和重复计费','脚本停止后，怎样区分没提交和没下载','镜头完成顺序打乱，怎样按分镜顺序拼接文件','同一镜头重跑后，怎样保留已经确认的成片','怎样在提交视频前检查时长和分辨率'],
    image:['图片 API 批处理部分失败时，如何按商品编号核对输出并只重试缺失项','批量生成图片时怎样找出缺少的商品编号','不同尺寸的海报重名，如何防止文件互相覆盖','多张候选图如何记录最终选中的版本','怎样在本地整理商品图的重试清单']
  }
};

function grams(s){
  const t=s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  return new Set(Array.from({length:Math.max(0,t.length-3)},(_,i)=>t.slice(i,i+4)));
}
export function overlaps(a,b){
  const x=grams(a),y=grams(b);
  const n=Math.min(x.size,y.size);
  if(n<5)return a===b;
  let common=0;
  for(const g of x)if(y.has(g))common++;
  return common/n>0.58;
}

// Use only public headings for the other deployment. Publishing doesn't depend on its uptime.
export async function relatedTitles(site,existing,old){
  const remote=site==='lonemade.cn'?['lonemade.com','t2do.cc']:['lonemade.cn'];
  const titles=existing.filter(x=>x!==old&&x.modelId!=='seedance-2-5').map(s=>s.translations['zh-cn'].title);
  for(const domain of Object.keys(angles))titles.push(featured(domain).translations['zh-cn'].title);
  for(const domain of remote){
    try{
      const reply=await fetch('https://'+domain+(domain==='lonemade.cn'?'/':'/zh-cn/')+'rss.xml',{signal:AbortSignal.timeout(4000),redirect:'error'});
      if(!reply.ok)continue;
      for(const m of (await reply.text()).matchAll(/<item>\s*<title>([^<]{1,120})<\/title>/gu))if(!m[1].includes(old?.translations['zh-cn'].title||'\0'))titles.push(m[1]);
    }catch{continue;}
  }
  return [...new Set(titles)].slice(-50);
}

export function briefFor(site,model,stories,old){
  const list=angles[site][model.kind];
  const previous=stories.filter(s=>s!==old&&s.kind===model.kind);
  const used=previous.slice(-3).map(s=>s.angle);
  const angle=old?.angle||list.find(t=>!used.includes(t))||list[previous.length%list.length];
  const rule=model.rule;
  const image=model.kind==='image';
  const size=rule?.tiers.find(t=>t.size===(image?'1K':'720p'))?.size||rule?.tiers[0]?.size;
  const count=image?50:12;
  const seconds=image||rule?.fixedDuration?0:Math.max(rule?.min||1,Math.min(5,rule?.max||5));
  const workload={size,count,seconds,attempts:1};
  const sample=estimateFresh(model,workload)!=null?workload:null;
  const spec=site==='lonemade.cn'?'操作教程，说明前提、输入示例、先后动作、可见输出和错误恢复。只写本地操作和已知规格，不编造代码或远程接口。':
    site==='t2do.cc'?'预算拆解，从工作量推到计费单位，解释一处容易多算或漏算的差异。用给定样例作为基准，价格由网页计算。':
    '选型分析，给出至少两种选择、适用条件、排除条件、一个拍摄或制作案例以及肉眼可复核的验收方法。';
  return {angle,spec,sample,revision:!!old};
}
