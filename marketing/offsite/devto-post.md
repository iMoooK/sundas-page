---
title: "Seedance 2.6 vs 2.5 API cost: a worked 10-clip budget"
published: false
tags: ai, api, video, tutorial
canonical_url: https://lonemade.com/en/insights/seedance-2-6/
---

A per-second API price is only the starting point. A real video budget also has to count retakes, resolution, and the billing unit each model uses. Here is a worked example using the public EVA API pricing snapshot from 2026-12-25.

## The rates that matter for a short clip

The default-group, no-reference rates below come from the public [`pricing.json`](https://t2do.cc/datasets/pricing.json) snapshot. The full table, including Flash and other resolutions, is in [t2do.cc's video cost calculator](https://t2do.cc/en/tools/video-cost/).

| Model | 720p, per output second (USD) | 1080p, per output second (USD) |
| --- | ---: | ---: |
| Seedance 2.5 | $0.063014 | $0.124658 |
| Seedance 2.6 | $0.073973 | $0.269863 |

These are snapshots, not permanent prices. EVA refreshes its public catalog regularly and the calculator marks quotes unavailable once they are stale. Check the live source before committing a budget.

## Worked example: ten 8-second clips, two retakes

Assume ten clips of eight seconds each. After review, two clips need one more attempt. That is 10 × 8 = 80 planned seconds plus 2 × 8 = 16 retake seconds, or 96 billed seconds.

| Model and resolution | Calculation | Snapshot cost |
| --- | --- | ---: |
| Seedance 2.5, 720p | 96 s × $0.063014 | $6.05 |
| Seedance 2.6, 720p | 96 s × $0.073973 | $7.10 |
| Seedance 2.5, 1080p | 96 s × $0.124658 | $11.97 |
| Seedance 2.6, 1080p | 96 s × $0.269863 | $25.91 |

At 720p the gap between the two models is about a dollar for this batch. At 1080p it is nearly fourteen dollars. The resolution decision changes the budget more than the model choice at the lower tier.

## How to plan a real batch

1. **Count billable seconds, not finished seconds.** Include every retake and every failed attempt that is billed by the route you chose.
2. **Fix the resolution first.** Compare models at the same resolution and duration, then compare the finished output at that setting.
3. **Check the billing unit.** Some models bill per second, some per request, and some per image or per output count. Mixing units makes a comparison table misleading.
4. **Check reference inputs.** Reference video or images can be billed separately on some routes, or change which route is available at a given resolution.
5. **Use the current snapshot.** The [pricing history](https://t2do.cc/datasets/history.json) keeps a daily record so you can see how a budget would have changed over time.

If you want to run your own numbers, the [video cost calculator](https://t2do.cc/en/tools/video-cost/) accepts clip count, duration, resolution, and retake attempts, and recalculates with the latest checked rates. The longer comparison, including prompt and reference considerations, is on [lonemade.com](https://lonemade.com/en/insights/seedance-2-6/).

---

*Aiden Developer builds the pricing calculators and model guides for [EVA API](https://www.eveapis.com/). Prices were checked against EVA's public catalog on 2026-12-25; verify current rates and terms on EVA API before generating.*
