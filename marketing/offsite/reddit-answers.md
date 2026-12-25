# Reddit answer drafts

Use these as starting points for genuine questions, one thread at a time. Check each subreddit's self-promotion rules first, disclose the EVA API affiliation, and adapt the numbers to the question. Do not post the same answer in multiple subreddits.

Include a short disclosure once: *"Disclosure: I work on EVA API's pricing guides and calculators."*

---

## Draft 1 — "How do I estimate Seedance API costs for a batch?"

The main thing is to count billable seconds, not finished seconds. Suppose you need ten 8-second clips and two need a second take: that is 80 planned seconds plus 16 retake seconds, or 96 seconds billed.

At the default-group snapshot on 2026-12-25 (USD, no reference inputs), Seedance 2.5 at 720p was about $0.063/second and Seedance 2.6 at 720p was about $0.074/second. So 96 seconds is roughly $6.05 versus $7.10. At 1080p the rates were $0.125 and $0.270 per second, which makes the same batch about $11.97 versus $25.91.

A few practical checks:
- Confirm the route's resolution and duration limits before comparing prices.
- Check whether reference inputs are included or billed separately on that route.
- Re-check the live price; the public snapshot is dated and changes.

I keep the public snapshot at https://t2do.cc/datasets/pricing.json and there is a calculator at https://t2do.cc/en/tools/video-cost/ if you want to plug in your own counts.

---

## Draft 2 — "Seedance 2.6 vs 2.5 for 720p short clips?"

For short 720p clips, the price gap is small: at the 2026-12-25 default-group snapshot, 2.5 was about $0.063 per second and 2.6 was about $0.074 per second. For a 96-second batch (ten 8-second clips plus two retakes), that is about $6.05 versus $7.10.

The gap is much wider at 1080p: about $0.125/second on 2.5 versus $0.270/second on 2.6. So the first decision is really resolution, not the version number.

Things I would verify on the live pricing page before choosing:
- Does the route support the duration and aspect ratio you need?
- Are reference inputs accepted at that resolution, and do they add cost?
- Is billing per output second or per request?

The comparison page with the full table is https://lonemade.com/en/insights/seedance-2-6/ and the raw snapshot is https://t2do.cc/datasets/pricing.json.

---

## Draft 3 — "How much does it cost to generate 1,000 product images with an image API?"

It depends heavily on model and resolution tier. Two examples from the 2026-12-25 default-group snapshot (USD, no reference inputs):

- GPT Image 2 at ≤1536 px: about $0.00411 per image → about $4.11 for 1,000 images.
- Seedream 5.5 at 1K: about $0.012466 per image → about $12.47 for 1,000 images.

If you use reference images or higher resolution tiers, those can change the quote. For product catalogs I would budget in four steps: pick a resolution tier, test a small sample first to estimate reject/retry rate, multiply by the usable image count, then add reference-input charges if your route bills them.

The image calculator is at https://t2do.cc/en/tools/image-cost/ and the public dataset is https://t2do.cc/datasets/pricing.json. There is also a model comparison for product photos at https://lonemade.com/en/compare/product-image-models/.

---

## Draft 4 — "What is the actual cost of a one-minute AI comic video?"

If you count only video clips: a one-minute comic is 12 clips of 5 seconds = 60 seconds before editing. At the 2026-12-25 default-group snapshot, Seedance 2.5 at 720p was about $0.063 per second, so 60 seconds is about $3.78 before stills, retakes, voices, or music.

If two shots need a retake, add 10 seconds → 70 seconds → about $4.41. And if you generate two candidate storyboard frames per shot, budget the image model separately.

A worked breakdown is on https://t2do.cc/en/cost/one-minute-comic/ and the video calculator is https://t2do.cc/en/tools/video-cost/.
