import hosts from './hosts.mjs';
import {execFileSync} from 'node:child_process';
const query=`
import {DatabaseSync} from 'node:sqlite';
import {existsSync} from 'node:fs';
const db=new DatabaseSync('/var/sundas/state/operations.sqlite',{readOnly:true});
const month=new Date(Date.now()+8*3600000).toISOString().slice(0,7);
const enabled=existsSync('/var/sundas/state/deepseek.json')&&JSON.parse((await import('node:fs')).readFileSync('/var/sundas/state/deepseek.json','utf8')).enabled;
const ready=db.prepare("select 1 from sqlite_master where type='table' and name='editor_stop'").get();
for(const site of process.env.DEPLOY_SITES.split(',')){
 const used=ready?db.prepare("select coalesce(sum(reserved),0) n from editorial_spend where month=? and site=?").get(month,site).n:0;
 const paused=!!ready&&!!db.prepare("select 1 from editor_stop where month=? and site=?").get(month,site);
 const latest=db.prepare("select time,result from runs where event=? order by time desc limit 1").get('editor-'+site);
 const held=db.prepare("select time,result from runs where event like 'editor-held-%' and instr(event,?)>0 and datetime(time)>datetime('now','-2 days') order by time desc limit 1").get(site);
 const thinking=db.prepare("select 1 from sqlite_master where type='table' and name='editor_usage'").get()
   ?db.prepare("select stage,max(at) as lastCall,sum(reasoning_tokens) as reasoningTokens from editor_usage where site=? and stage in ('write','review','translate') and strftime('%Y-%m',at,'+8 hours')=? group by stage").all(site,month):[];
 console.log(JSON.stringify({month,site,enabled,thinking,estimateCNY:used/1e6,paused,latest,held}));
}`;
for(const host of hosts){
 try{
   process.stdout.write(execFileSync('/usr/bin/ssh',['-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=10','root@'+host,'docker exec -i eva-landing-updater-1 node --input-type=module'],{input:query,timeout:25000}));
 }catch{console.error(host+' unavailable');process.exitCode=1}
}
