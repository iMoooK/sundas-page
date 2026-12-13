const agents=['Googlebot','Google-InspectionTool','Bingbot','Baiduspider','OAI-SearchBot','ChatGPT-User','GPTBot','ClaudeBot','Claude-SearchBot','Claude-User','PerplexityBot','Perplexity-User','Applebot','Bytespider','YandexBot'];
export function crawlerCounter(db,site){
  if(!db) return ()=>{};
  db.exec(`CREATE TABLE IF NOT EXISTS crawl_daily (
    day TEXT,site TEXT,agent TEXT,resource TEXT,status INTEGER,hits INTEGER,
    PRIMARY KEY(day,site,agent,resource,status))`);
  const record=db.prepare(`INSERT INTO crawl_daily VALUES (?,?,?,?,?,1)
    ON CONFLICT(day,site,agent,resource,status) DO UPDATE SET hits=hits+1`);
  return (req,res,path)=>{
    if(req.method!=='GET' && req.method!=='HEAD') return;
    const ua=(req.headers['user-agent']||'').toLowerCase();
    const agent=agents.find(x=>ua.includes(x.toLowerCase()));
    if(!agent) return;
    const resource=/^\/sitemap-(index|en|fr|ja|ru|vi|zh-cn|zh-tw)\.xml$/.test(path) || ['/robots.txt','/sitemap.xml','/llms.txt','/llms-full.txt','/rss.xml'].includes(path)
      ?path: path==='/'?'root':path.endsWith('/')?'page':'other';
    res.once('finish',()=>{
      try {record.run(new Date().toISOString().slice(0,10),site,agent,resource,res.statusCode)}
      catch {console.warn('Crawl counter unavailable')}
    });
  };
}
