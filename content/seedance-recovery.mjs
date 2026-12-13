export const recovery={
  site:'lonemade.cn',modelId:'seedance-2-5',kind:'video',slug:'insights/seedance-2-5',
  published:'2026-12-13',modified:'2026-12-13',curated:true,
  translations:{'zh-cn':{
    title:'Seedance 2.5 生成视频时断网了，怎么找回成片？',
    summary:'先别重新点“生成”。如果你已经拿到了任务编号，就能用它查进度。视频做好后，直接下载原来的那条，避免重复提交和扣费。',
    paragraphs:[

      '任务编号就像快递单号。每提交一条视频，接口都会在接单后返回一个编号，写在 id 里。你给镜头起的名字方便自己辨认，查进度时要用 EVA 返回的编号。',

      '如果断网时连编号都没收到，先到 EVA 的请求记录里按提交时间和模型查找。找不到记录时，先确认原请求是否成功，再决定要不要重新提交。'
    ]
  }}
};
