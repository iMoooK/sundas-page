import { DatabaseSync } from 'node:sqlite';
const filename = process.env.EVENT_DB || '.runtime/events.sqlite';
const db = new DatabaseSync(filename,{readOnly:true});
const since=process.argv[2] || new Date(Date.now()-7*86400000).toISOString().slice(0,10);
if(!/^\d{4}-\d{2}-\d{2}$/.test(since)) throw Error('Expected YYYY-MM-DD');
const query=db.prepare(`
SELECT site,page,lang,
 COUNT(DISTINCT CASE WHEN event='view' THEN day||session END) AS page_sessions,
 COUNT(DISTINCT CASE WHEN event='click' THEN day||session END) AS click_sessions,
 COUNT(CASE WHEN event='click' THEN 1 END) AS recorded_clicks,
 COUNT(DISTINCT CASE WHEN event='view' AND
   via IN ('chatgpt.com','www.perplexity.ai','perplexity.ai','gemini.google.com','copilot.microsoft.com') THEN day||session END) AS ai_referral_sessions
 FROM day_events WHERE day>=? GROUP BY site,page,lang ORDER BY click_sessions DESC, page_sessions DESC;
`);
const rows=query.all(since);
const reply=rows.map(r=>({...r,ctr:r.page_sessions?Math.round(r.click_sessions*1000/r.page_sessions)/10:null}));
console.log(JSON.stringify({since,results:reply},null,2));
