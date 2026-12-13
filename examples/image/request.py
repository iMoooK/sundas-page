import json, os, sys
from urllib.request import Request, urlopen

payload = {
  "model": "gpt-image-2-fast",
  "prompt": "Blue ceramic mug on a white background, handle facing right, no text.",
  "size": "1024x1024",
  "n": 1
}
if sys.argv[1:] != ["--send"]:
    print(json.dumps(payload, ensure_ascii=False))
    sys.exit(0)

headers = {"Content-Type": "application/json",
           "Authorization": "Bearer " + os.environ["EVA_API_KEY"]}
req = Request("https://api.eveapis.com/v1/images/generations", data=json.dumps(payload, ensure_ascii=False).encode(), headers=headers)
with urlopen(req, timeout=180) as res:
    result = json.load(res)
print(json.dumps(result, ensure_ascii=False))
