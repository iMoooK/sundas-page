const payload = {
  "model": "gpt-image-2-fast",
  "prompt": "Blue ceramic mug on a white background, handle facing right, no text.",
  "size": "1024x1024",
  "n": 1
};
if (process.argv.length !== 3 || process.argv[2] !== '--send') {
  console.log(JSON.stringify(payload));
  process.exitCode = 0;
} else {
  const {EVA_API_KEY} = process.env;
  if (!EVA_API_KEY) throw Error('Missing environment variables');
  const res = await fetch('https://api.eveapis.com/v1/images/generations', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(180000),
    headers: {'Content-Type':'application/json',
      Authorization:'Bearer '+EVA_API_KEY},
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw Error('HTTP '+res.status);
  console.log(JSON.stringify(await res.json()));
}
