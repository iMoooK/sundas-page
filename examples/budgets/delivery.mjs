// node examples/budgets/delivery.mjs 2 20 10 3 20 18
import {delivery} from '../../src/lib/delivery.mjs';
const args=process.argv.slice(2).map(Number);
if(args.length!==6) throw Error('Expected price generated accepted for each of two models');
const rows=[delivery(...args.slice(0,3)),delivery(...args.slice(3))];
if(rows.some(r=>!r))throw Error('Use a positive unit cost and whole counts, with accepted <= generated');
console.table(rows.map(({total,cost,share},i)=>({option:'AB'[i],total,costPerAccepted:Number(cost.toFixed(7)),acceptedShare:share})));
