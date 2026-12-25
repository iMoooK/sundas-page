# LinkedIn and X post drafts

Keep the EVA API affiliation line in posts that mention the tools. Use the tracked links below; do not use emojis or hype claims unless the channel style calls for it.

## LinkedIn

### Post 1 — retake budgeting

Most AI video API price comparisons stop at the per-second rate. The retake line is where budgets drift.

Using the 2026-12-25 default-group snapshot for Seedance 2.5 and 2.6 (USD, no reference inputs):

- 10 clips × 8 seconds + 2 retakes = 96 billed seconds
- Seedance 2.5 at 720p: about $6.05
- Seedance 2.6 at 720p: about $7.10
- Seedance 2.6 at 1080p: about $25.91

Same batch, very different bill once resolution and retakes are counted. The raw snapshot and a calculator are here: https://t2do.cc/en/tools/video-cost/

Disclosure: I build the pricing calculators and model guides for EVA API.

### Post 2 — 1,000 product images

A quick way to sanity-check an image-generation API budget: multiply the per-image rate by 1,000, then test a small sample to estimate retries.

At the 2026-12-25 default-group snapshot, GPT Image 2 at ≤1536 px was about $0.00411 per image (about $4.11 for 1,000), while Seedream 5.5 at 1K was about $0.012466 (about $12.47 for 1,000). Reference inputs and higher tiers can change those numbers.

Model comparison for product photos: https://lonemade.com/en/compare/product-image-models/

Disclosure: I build the pricing calculators and model guides for EVA API.

### Post 3 — one-minute comic budget

A 60-second AI comic is 12 × 5-second clips before editing. At the 2026-12-25 default-group snapshot, Seedance 2.5 at 720p works out to about $3.78 for those 60 seconds. Add retakes and candidate storyboard frames separately.

Worked example: https://t2do.cc/en/cost/one-minute-comic/

Disclosure: I build the pricing calculators and model guides for EVA API.

## X

### Post 1

Seedance 2.6 vs 2.5, 10×8s clips + 2 retakes = 96 billed seconds. Default-group snapshot for 2026-12-25:

720p: $6.05 vs $7.10
1080p: $11.97 vs $25.91

Calculator + raw data: https://t2do.cc/en/tools/video-cost/

### Post 2

1,000 product images at the 2026-12-25 default-group snapshot:
GPT Image 2 (≤1536 px): ~$4.11
Seedream 5.5 (1K): ~$12.47

Compare at the same resolution and check reference-input billing: https://t2do.cc/en/tools/image-cost/

### Post 3

New: machine-readable pricing for the three EVA API sites.

- /datasets/pricing.json
- /datasets/video-pricing.csv
- /pricing.md

https://t2do.cc/pricing.md

### Post 4

How much does one minute of AI comic video cost before editing? 12 × 5s clips. At the 2026-12-25 snapshot, Seedance 2.5 at 720p was about $3.78 for the 60 seconds. Retakes and stills are extra.

https://t2do.cc/en/cost/one-minute-comic/
