import { DatabaseSync } from 'node:sqlite';
const db=new DatabaseSync(process.env.EVENT_DB,{readOnly:true});
db.exec('PRAGMA busy_timeout=3000');
const rows=db.prepare(`
WITH events AS (
 SELECT rowid AS seq,* FROM day_events WHERE day>=date('now','-29 days')
), referrals AS (
 SELECT day,site,session,page,lang,seq,lower(via) AS origin,
 row_number() OVER(PARTITION BY day,site,session ORDER BY seq) AS rn
 FROM events WHERE event='view' AND lower(via) IN
 ('chatgpt.com','www.chatgpt.com','chat.openai.com','gemini.google.com','copilot.microsoft.com','perplexity.ai','www.perplexity.ai','claude.ai','chat.deepseek.com')
), facts AS (
 SELECT day, site, session, page, lang, max(event='view') viewed, max(event='click') clicked,
 max(case when event='view' then lower(via) else '' end) source
 FROM events GROUP BY day,site,session,page,lang
), totals AS (
 SELECT day,site,session,max(viewed) viewed,max(clicked) clicked FROM facts GROUP BY day,site,session
)
SELECT day,site,'total' dimension,'' label,sum(viewed) views,sum(viewed*clicked) clicks FROM totals GROUP BY day,site
UNION ALL
SELECT day,site,'page',lang||' / '||page,sum(viewed),sum(viewed*clicked) FROM facts GROUP BY day,site,lang,page
UNION ALL
SELECT day,site,'language',lang,sum(viewed),sum(viewed*clicked) FROM facts GROUP BY day,site,lang
UNION ALL
SELECT day,site,'source',case
 when source='' then '直接或未知'
 when source=site or source='www.'||site then '站内跳转'
 when source in ('chatgpt.com','chat.openai.com','www.chatgpt.com','gemini.google.com','copilot.microsoft.com','perplexity.ai','www.perplexity.ai','claude.ai','chat.deepseek.com') then 'AI / '||source
 when source like 'www.google.%' or source in ('google.com','www.bing.com','bing.com','www.baidu.com','m.baidu.com','duckduckgo.com') then '搜索 / '||source
 else source end as ref,sum(viewed),sum(viewed*clicked) FROM facts WHERE viewed GROUP BY day,site,ref
UNION ALL
SELECT day,site,'ai',origin||' / '||lang||' / '||page,count(*),sum(coalesce(last_click>seq,0))
FROM referrals LEFT JOIN (
 SELECT day,site,session,max(seq) last_click FROM events WHERE event='click' GROUP BY day,site,session
) USING(day,site,session) WHERE rn=1 GROUP BY day,site,origin,lang,page
UNION ALL
SELECT day,site,'button',slot,0,count(*) FROM events WHERE event='click' GROUP BY day,site,slot
UNION ALL
SELECT day,site,'model',model,0,count(*) FROM events WHERE event='click' AND model!='' GROUP BY day,site,model
`).all();
console.log(JSON.stringify(rows));
