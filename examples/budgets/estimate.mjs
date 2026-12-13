import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

// Restricted CSV template. No quoted fields, free text, client details or upload.
export function budget(csv,prices,now=Date.now()){
  if(prices.currency!=='CNY'||!(Date.parse(prices.checkedAt)<=now&&now<Date.parse(prices.validUntil)))
    throw Error('Download a fresh t2do.cc/datasets/pricing.json first');
  const [header,...rows]=csv.trim().split(/\r?\n/);
  if(header!=='item,model,size,quantity,seconds,attempts'||!rows.length) throw Error('Use the template columns');
  const seen=new Set();
  let total=0;
  const lines=rows.map((line,index)=>{
    const cells=line.split(',').map(s=>s.trim());
    const [item,id,size]=cells;
    const [quantity,seconds,attempts]=cells.slice(3).map(Number);
    const rate=prices.rates.find(r=>r.id===id&&r.size===size);
    const fail=()=>{throw Error('Check row '+(index+2)+' for duplicate items, unsupported prices or invalid values')};
    if(cells.length!==6||!cells.slice(3).every(v=>/^\d{1,6}$/.test(v))||
       !/^[\p{L}\p{N}][\p{L}\p{N}_.-]*$/u.test(item)||seen.has(item)||
       !rate||!(rate.cny>0)||!Number.isFinite(rate.cny)||quantity<1||attempts<1||attempts>20)fail();
    seen.add(item);
    if(rate.kind==='video'){
      if(!rate.minSeconds||seconds<rate.minSeconds||seconds>rate.maxSeconds||!['second','request'].includes(rate.unit))fail();
    }else if(rate.kind!=='image'||seconds!==0||rate.unit!=='image') fail();
    const units=quantity*attempts*(rate.unit==='second'?seconds:1);
    const amount=Math.round(rate.cny*1e7)*units;
    if(!Number.isSafeInteger(total+amount))fail();
    total+=amount;
    return {item,id,size,units,unit:rate.unit,CNY:amount/1e7};
  });
  return {checkedAt:prices.checkedAt,lines,totalCNY:total/1e7};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [, ,plan,file]=process.argv;
  if(!plan||!file)throw Error('Usage: node examples/budgets/estimate.mjs plan.csv pricing.json');
  const result=budget(readFileSync(plan,'utf8'),JSON.parse(readFileSync(file,'utf8')));
  console.table(result.lines);
  console.log('Total CNY',result.totalCNY,'· rates checked',result.checkedAt);
}
