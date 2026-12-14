// Node.js 22+, reads a public snapshot only. Never submits a generation job.
import {capacity} from '../../src/lib/budget.mjs';
import {readFile} from 'node:fs/promises';
const [file,id,size,secondsText,budgetText,jobsText,extraText='0']=process.argv.slice(2);
const [seconds,budget,jobs,extra]=[secondsText,budgetText,jobsText,extraText].map(Number);
if(!file||![seconds,jobs,extra].every(Number.isSafeInteger)||jobs<1||extra<0||jobs+extra>1000000||
   !/^\d+(\.\d{1,2})?$/.test(budgetText))throw Error('Expected file model size seconds CNY jobs [extraJobs]');
const data=JSON.parse(await readFile(file,'utf8'));
if(data.currency!=='CNY'||!(Date.parse(data.checkedAt)<=Date.now()&&Date.now()<Date.parse(data.validUntil)))throw Error('Refresh pricing.json');
const rate=data.rates.find(r=>r.id===id&&r.size===size);
if(!rate||!(rate.cny>0)||!Number.isFinite(rate.cny)||rate.outputs!==1||
 !(rate.kind==='video'&&rate.unit==='second'&&seconds>0&&seconds>=rate.minSeconds&&seconds<=rate.maxSeconds||
   rate.kind==='image'&&rate.unit==='image'&&seconds===0))throw Error('Unsupported model, resolution, duration or billing unit');
const cost=rate.cny*(seconds||1);
const cap=capacity(budget,cost);
if(!cap)throw Error('Invalid budget or price');
const allowed=jobs+extra<=cap.count;
console.log(JSON.stringify({id,size,requiredCNY:Number((cost*(jobs+extra)).toFixed(7)),maxJobs:cap.count,allowed}));
if(!allowed)process.exitCode=2;
