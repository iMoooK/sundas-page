import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {requestBody,example,presets} from '../src/lib/requests.mjs';

for(const [kind,p] of Object.entries(presets)){
  const sample=JSON.parse(readFileSync('examples/'+kind+'/request.json'));
  test(kind+' checked-in examples match the web generator',()=>{
    for(const [lang,ext] of Object.entries({node:'mjs',python:'py',curl:'sh',json:'json'})){
      assert.equal(example(kind,sample,lang)+'\n',readFileSync('examples/'+kind+'/request.'+ext,'utf8'));
    }
    assert.throws(()=>requestBody(kind,'test',p.sizes[0],p.max+1));
    assert.throws(()=>requestBody(kind,' ','fake',p.min));
  });
  for(const [lang,bin,args] of [['node',process.execPath,['--input-type=module']],['python','python3',['-']],['curl','sh',[]]]){
    test(kind+' '+lang+' previews arbitrary text offline',t=>{
      const prompt='图 "A" \\ text\nEVA_PAYLOAD\n$(echo bad) \u0060hello\u0060 '+String.fromCharCode(39)+' </script>';
      const body=requestBody(kind,prompt,p.sizes.at(-1),p.max,'9:16');
      const output=spawnSync(bin,args,{input:example(kind,body,lang),env:{PATH:process.env.PATH},encoding:'utf8',timeout:5000});
      if(output.error?.code==='ENOENT') return t.skip(bin+' unavailable');
      assert.equal(output.status,0,output.stderr);
      assert.deepEqual(JSON.parse(output.stdout),body);
    });
  }
}

import {budget} from '../examples/budgets/estimate.mjs';
test('CSV totals include shot-level attempts and reject missing, stale or ambiguous rows',()=>{
 const now=Date.parse('2026-12-14T00:00:00Z');
 const prices={currency:'CNY',checkedAt:'2026-12-13',validUntil:'2026-12-15',rates:[
   {kind:'video',id:'seedance-2-5',size:'720p',minSeconds:4,maxSeconds:30,unit:'second',cny:0.46},
   ...['1024x1536','1536x1024','1024x1024'].map(size=>({kind:'image',id:'gpt-image-2-fast',size,unit:'image',cny:0.08}))
 ]};
 const plan=readFileSync('examples/budgets/comic.csv','utf8');
 assert.equal(budget(plan,prices,now).totalCNY,45.76);
 assert.equal(budget(readFileSync('examples/budgets/commerce.csv','utf8'),prices,now).totalCNY,103);
 const usd={...prices,currency:'USD',rates:prices.rates.map(rate=>({...rate,usd:rate.cny/7.3,cny:undefined}))};
 const converted=budget(plan,usd,now);
 assert(converted.lines.every(line=>line.USD>0));
 assert.equal(Number(converted.total.toFixed(7)),Number((45.76/7.3).toFixed(7)));
 assert.throws(()=>budget(plan,prices,now+86400000));
 for(const invalid of [plan.replace('720p','unknown'),plan.replace('8,8,1','8,1,1'),plan.replace('shots-09-10','shots-01-08')])assert.throws(()=>budget(invalid,prices,now));

 const directory=mkdtempSync(join(tmpdir(),'sundas-budget-cny-'));
 try{
   const file=join(directory,'pricing.json');
   const checkedAt=new Date(Date.now()-1000).toISOString();
   writeFileSync(file,JSON.stringify({currency:'CNY',checkedAt,validUntil:new Date(Date.now()+86400000).toISOString(),rates:[{
     kind:'video',id:'seedance-2-5',size:'720p',minSeconds:4,maxSeconds:30,unit:'second',outputs:1,cny:0.46,
   }]}));
   const result=spawnSync(process.execPath,['examples/budgets/limit.mjs',file,'seedance-2-5','720p','5','100','40','3'],{encoding:'utf8'});
   assert.equal(result.status,0,result.stderr);
   assert.deepEqual(JSON.parse(result.stdout),{id:'seedance-2-5',size:'720p',currency:'CNY',required:98.9,
     requiredCNY:98.9,requiredUSD:13.5479452,maxJobs:43,allowed:true});
 }finally{rmSync(directory,{recursive:true,force:true});}
});
