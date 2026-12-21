// Node.js 22+, reads a public snapshot only. Never submits a generation job.
import {capacity} from '../../src/lib/budget.mjs';
import {readFile} from 'node:fs/promises';
import {CNY_PER_USD_CREDIT} from '../../src/lib/pricing.mjs';
const [file,id,size,secondsText,budgetText,jobsText,extraText='0']=process.argv.slice(2);
const [seconds,budget,jobs,extra]=[secondsText,budgetText,jobsText,extraText].map(Number);
if(!file||![seconds,jobs,extra].every(Number.isSafeInteger)||jobs<1||extra<0||jobs+extra>1000000||
   !/^\d+(\.\d{1,6})?$/.test(budgetText))throw Error('Expected file model size seconds USD-or-CNY jobs [extraJobs]');
const data=JSON.parse(await readFile(file,'utf8'));
if(!['CNY','USD'].includes(data.currency)||!(Date.parse(data.checkedAt)<=Date.now()&&Date.now()<Date.parse(data.validUntil)))throw Error('Refresh pricing.json');
const rate=data.rates.find(r=>r.id===id&&r.size===size);
const field=data.currency==='USD'?'usd':'cny';
if(!rate||!(rate[field]>0)||!Number.isFinite(rate[field])||rate.outputs!==1||
 !(rate.kind==='video'&&rate.unit==='second'&&seconds>0&&seconds>=rate.minSeconds&&seconds<=rate.maxSeconds||
   rate.kind==='image'&&rate.unit==='image'&&seconds===0))throw Error('Unsupported model, resolution, duration or billing unit');
const factor=data.currency==='USD'?CNY_PER_USD_CREDIT:1;
const cost=rate[field]*factor*(seconds||1);
const cap=capacity(budget*factor,cost);
if(!cap)throw Error('Invalid budget or price');
const allowed=jobs+extra<=cap.count;
const requiredCny=Number((cost*(jobs+extra)).toFixed(7));
const requiredUsd=Number((requiredCny/CNY_PER_USD_CREDIT).toFixed(7));
console.log(JSON.stringify({id,size,currency:data.currency,
  required:data.currency==='USD'?requiredUsd:requiredCny,
  requiredCNY:requiredCny,requiredUSD:requiredUsd,maxJobs:cap.count,allowed}));
if(!allowed)process.exitCode=2;
