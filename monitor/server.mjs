import {indexStats,runProbes} from './discovery.mjs';
import hosts from '../ops/hosts.mjs';
import {createServer} from 'node:http';
import {networkInterfaces} from 'node:os';
import {BlockList} from 'node:net';
import {execFile} from 'node:child_process';
import {readFile} from 'node:fs/promises';
const query=await readFile(new URL('query.mjs',import.meta.url),'utf8');
const dashboard=await readFile(new URL('index.html',import.meta.url),'utf8');
const compareCore=(await readFile(new URL('compare-core.mjs',import.meta.url),'utf8')).replace(/^export\s+/gm,'');
const marker='<!--MONITOR_COMPARE_INLINE-->';
if(!dashboard.includes(marker)) throw Error('Dashboard comparison marker missing');
const html=dashboard.replace(marker,`<script>(()=>{${compareCore}\nwindow.MonitorCompare=Object.freeze({buildDashboardReport});})();</script>`);
const sources=[
 {host:hosts[0],service:'selection',sites:['lonemade.com','t2do.cc']},
 {host:hosts[1],service:'tutorials',sites:['lonemade.cn']}
];
function load(source){
 return new Promise((ok,fail)=>{
  const child=execFile('/usr/bin/ssh',['-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=8','root@'+source.host,
    'cd /opt/eva-landing && docker compose -p eva-landing exec -T '+source.service+' node --input-type=module -'],
    {timeout:20000,maxBuffer:8000000},(error,stdout)=>{
      if(error)return fail(error);
      try{ok(JSON.parse(stdout).filter(row=>source.sites.includes(row.site)))}catch(e){fail(e)}
    });
  child.stdin.on('error',()=>{});
  child.stdin.end(query);
 });
}
let last=0,fetching,probes={};
const check=async()=>{probes=await runProbes(hosts)};
check().catch(()=>{});
setInterval(()=>check().catch(()=>{}),3600000).unref();
function probe(site){
 return new Promise(resolve=>{
   execFile('/usr/bin/curl',['-sSL','--max-time','10','-o','/dev/null','-w','%{http_code}','https://'+site+'/'],(err,code)=>resolve([site,err?'连接失败':code]));
 });
}
async function refresh(){
 await Promise.all(sources.map(async source=>{
   const health=Promise.all(source.sites.map(probe));
   try{source.rows=await load(source);source.time=Date.now();source.error=false}
   catch{source.error=true}
   source.health=Object.fromEntries(await health);
 }));
 last=Date.now();
}
async function data(){
 if(Date.now()-last>60000){
  fetching??=refresh().finally(()=>fetching=null);
  await fetching;
 }
 const stats=await indexStats();
 return sources.map(({sites,rows=[],time,error,health})=>({sites,rows,time,error,health,
  discovery:sites.map(site=>({site,...stats[site],...probes[site]}))}));
}
const port=18680;
function listen(address,prefix){
 const peers=new BlockList();
 peers.addSubnet(address,prefix);
 const hosts=new Set([address+':'+port]);
 if(address==='127.0.0.1') hosts.add('localhost:'+port);
 const server=createServer(async(req,res)=>{
 if(!peers.check(req.socket.remoteAddress)||!hosts.has(req.headers.host)||req.method!=='GET'||(req.url==='/data'&&req.headers['sec-fetch-site']==='cross-site')){res.writeHead(403);return res.end()}
 const headers={'Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"};
 if(req.url==='/'){res.writeHead(200,{...headers,'Content-Type':'text/html;charset=utf-8'});return res.end(html)}
 if(req.url==='/data'){res.writeHead(200,{...headers,'Content-Type':'application/json'});return res.end(JSON.stringify(await data()))}
 res.writeHead(404);res.end();
 });
 server.listen(port,address,()=>console.log('http://'+address+':'+port+'/'));
}
listen('127.0.0.1',32);
for(const [name,addresses] of Object.entries(networkInterfaces())){
 if(!/^en\d+$/.test(name)) continue;
 for(const {address,family,cidr} of addresses){
  if(family==='IPv4' && cidr && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address)){
   listen(address,Number(cidr.split('/')[1]));
  }
 }
}
