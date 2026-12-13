import json, os, sys
from urllib.request import Request, urlopen

payload = {
  "model": "seedance-2-5-second-line-l",
  "prompt": "Slow push toward a blue mug beside a window. Keep the handle on the right.",
  "seconds": 5,
  "resolution": "720p",
  "aspect_ratio": "16:9"
}
if sys.argv[1:] != ["--send"]:
    print(json.dumps(payload, ensure_ascii=False))
    sys.exit(0)

headers = {"Content-Type": "application/json",
           "Authorization": "Bearer " + os.environ["EVA_API_KEY"]}
headers["Idempotency-Key"] = os.environ["REQUEST_ID"].strip()
if not headers["Idempotency-Key"]:
    sys.exit("Set REQUEST_ID first")
req = Request("https://api.eveapis.com/v1/videos", data=json.dumps(payload, ensure_ascii=False).encode(), headers=headers)
with urlopen(req, timeout=180) as res:
    result = json.load(res)
print(json.dumps(result, ensure_ascii=False))
