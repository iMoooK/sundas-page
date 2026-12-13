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
), first_touch AS (
 SELECT day,site,session,page,lang,slot,lower(via) source,
 row_number() OVER(PARTITION BY day,site,session ORDER BY
 CASE WHEN via='' OR via=site OR via='www.'||site THEN 1 ELSE 0 END,seq) rn
 FROM events WHERE event='view'
), actions AS (
 SELECT day,site,session,slot,min(seq) seq FROM events WHERE event='action' GROUP BY day,site,session,slot
), facts AS (
 SELECT day, site, session, page, lang, max(event='view') viewed, max(event='click') clicked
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
 when source=site or source='www.'||site then '站内延续'
 when source='github.com' then 'GitHub'
 when source='budget.share' then '预算分享'
 when source in ('chatgpt.com','chat.openai.com','www.chatgpt.com','gemini.google.com','copilot.microsoft.com','perplexity.ai','www.perplexity.ai','claude.ai','chat.deepseek.com') then 'AI / '||source
 when source like 'www.google.%' or source in ('google.com','www.bing.com','bing.com','www.baidu.com','m.baidu.com','duckduckgo.com') then '搜索 / '||source
 else source end as ref,count(*),sum(clicked) FROM first_touch JOIN totals USING(day,site,session) WHERE rn=1 GROUP BY day,site,ref
UNION ALL
SELECT day,site,'github',coalesce(nullif(slot,''),'未标记')||' / '||lang||' / '||page,count(*),sum(clicked)
FROM first_touch JOIN totals USING(day,site,session) WHERE rn=1 AND source='github.com' GROUP BY day,site,slot,lang,page
UNION ALL
SELECT day,site,'action',slot,count(*),sum(coalesce(last_click>seq,0)) FROM actions LEFT JOIN (
 SELECT day,site,session,max(seq) last_click FROM events WHERE event='click' GROUP BY day,site,session
) USING(day,site,session) GROUP BY day,site,slot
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
if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='crawl_daily'").get()){
 rows.push(...db.prepare(`SELECT day,site,'crawler' dimension,agent||' / '||resource||' / '||status label,
 sum(hits) views,0 clicks FROM crawl_daily WHERE day>=date('now','-29 days')
 GROUP BY day,site,agent,resource,status`).all());
}
console.log(JSON.stringify(rows));
