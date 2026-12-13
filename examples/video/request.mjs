const payload = {
  "model": "seedance-2-5-second-line-l",
  "prompt": "Slow push toward a blue mug beside a window. Keep the handle on the right.",
  "seconds": 5,
  "resolution": "720p",
  "aspect_ratio": "16:9"
};
if (process.argv.length !== 3 || process.argv[2] !== '--send') {
  console.log(JSON.stringify(payload));
  process.exitCode = 0;
} else {
  const {EVA_API_KEY, REQUEST_ID} = process.env;
  if (!EVA_API_KEY || !REQUEST_ID?.trim()) throw Error('Missing environment variables');
  const res = await fetch('https://api.eveapis.com/v1/videos', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(180000),
    headers: {'Content-Type':'application/json',
      Authorization:'Bearer '+EVA_API_KEY, 'Idempotency-Key':REQUEST_ID.trim()},
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw Error('HTTP '+res.status);
  console.log(JSON.stringify(await res.json()));
}
