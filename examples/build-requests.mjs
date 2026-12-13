// Recreate the checked-in examples with the same code as the website.
import {writeFile,mkdir} from 'node:fs/promises';
import {example,requestBody,presets} from '../src/lib/requests.mjs';
for (const [kind,p] of Object.entries(presets)){
  const folder=new URL(kind+'/',import.meta.url);
  await mkdir(folder,{recursive:true});
  const prompt=kind==='video'?'Slow push toward a blue mug beside a window. Keep the handle on the right.':'Blue ceramic mug on a white background, handle facing right, no text.';
  const body=requestBody(kind,prompt,p.sizes[0],p.count);
  for(const [lang,ext] of Object.entries({node:'mjs',python:'py',curl:'sh',json:'json'})){
    await writeFile(new URL('request.'+ext,folder),example(kind,body,lang)+'\n');
  }
}
