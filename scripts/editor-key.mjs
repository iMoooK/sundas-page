import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
const key=readFileSync(0,'utf8').trim();
if(key!=='OFF'&&!/^sk-[a-zA-Z0-9_-]{16,200}$/.test(key))throw Error('Invalid credential format');
const target=resolve(process.env.STATE_DIR,'deepseek.json');
const temp=target+'.'+randomUUID();
writeFileSync(temp,JSON.stringify(key==='OFF'?{enabled:false}:{enabled:true,monthlyCny:10,key}),{mode:0o600,flag:'wx'});
renameSync(temp,target);
