export const presets={
  image:{name:'GPT Image 2 Fast',id:'gpt-image-2-fast',path:'/v1/images/generations',sizes:['1024x1024','1536x1024','1024x1536'],max:10,min:1,count:1},
  video:{name:'Seedance 2.5',id:'seedance-2-5-second-line-l',path:'/v1/videos',sizes:['720p','480p','1080p','4k'],max:30,min:4,count:5}
};

export function requestBody(kind,prompt,size,quantity,ratio='16:9'){
  const p=presets[kind];
  if(!p || !p.sizes.includes(size)||!Number.isInteger(quantity)||quantity<p.min||quantity>p.max||
     !prompt.trim()||prompt.length>1500||!['16:9','9:16','1:1'].includes(ratio)) throw Error('Invalid request parameters');
  return {model:p.id,prompt:prompt.trim(),...(kind==='video'
    ?{seconds:quantity,resolution:size,aspect_ratio:ratio}
    :{size,n:quantity})};
}

export function example(kind,body,language){
  const url='https://api.eveapis.com'+presets[kind].path;
  const json=JSON.stringify(body,null,2);
  const video=kind==='video';
  if(language==='json')return json;
  if(language==='python')return `import json, os, sys
from urllib.request import Request, urlopen

payload = ${json}
if sys.argv[1:] != ["--send"]:
    print(json.dumps(payload, ensure_ascii=False))
    sys.exit(0)

headers = {"Content-Type": "application/json",
           "Authorization": "Bearer " + os.environ["EVA_API_KEY"]}
${video?'headers["Idempotency-Key"] = os.environ["REQUEST_ID"].strip()\nif not headers["Idempotency-Key"]:\n    sys.exit("Set REQUEST_ID first")\n':''}req = Request("${url}", data=json.dumps(payload, ensure_ascii=False).encode(), headers=headers)
with urlopen(req, timeout=180) as res:
    result = json.load(res)
print(json.dumps(result, ensure_ascii=False))`;
  if(language==='node')return `const payload = ${json};
if (process.argv.length !== 3 || process.argv[2] !== '--send') {
  console.log(JSON.stringify(payload));
  process.exitCode = 0;
} else {
  const {EVA_API_KEY${video?', REQUEST_ID':''}} = process.env;
  if (!EVA_API_KEY${video?' || !REQUEST_ID?.trim()':''}) throw Error('Missing environment variables');
  const res = await fetch('${url}', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(180000),
    headers: {'Content-Type':'application/json',
      Authorization:'Bearer '+EVA_API_KEY${video?", 'Idempotency-Key':REQUEST_ID.trim()":""}},
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw Error('HTTP '+res.status);
  console.log(JSON.stringify(await res.json()));
}`;
  if(language==='curl')return `#!/bin/sh
set -eu
body=$(cat <<'EVA_PAYLOAD'
${json}
EVA_PAYLOAD
)
if [ "$#" != 1 ] || [ "$1" != "--send" ]; then
  printf '%s\\n' "$body"
  exit 0
fi
curl --fail-with-body -sS --max-time 180 '${url}' \\
  -H 'Content-Type: application/json' \\
  -H "Authorization: Bearer ${'\${EVA_API_KEY:?Set EVA_API_KEY}'}" \\${video?'\n  -H "Idempotency-Key: \${REQUEST_ID:?Set REQUEST_ID}" \\':''}
  --data-binary "$body"`;
  throw Error('Unknown language');
}
