// Estimate sustainable spacing in Beijing calendar days, including rejected drafts.
export function intervalDays(site, now, allowance, spent, published){
  const local=new Date(now+8*3600000);
  const daysLeft=new Date(Date.UTC(local.getUTCFullYear(),local.getUTCMonth()+1,0)).getUTCDate()-local.getUTCDate()+1;
  const domestic=site==='lonemade.cn';
  const cost=Math.max(domestic?0.03:0.23,spent/Math.max(1,published));
  const remaining=allowance-spent;
  // Keep one final attempt available for the remainder of the month.
  const slots=Math.max(1,Math.floor(remaining/cost));
  return Math.max(domestic?1:2,Math.ceil(daysLeft/slots));
}
