# Off-site GEO publication pack

Drafts and checklists for promoting the three sites through third-party surfaces. Nothing in this folder is built, served, or published automatically. Publish manually or after credentials are provided.

## Sites and canonical sources

- https://lonemade.com/en/insights/seedance-2-6/ — Seedance 2.6 vs 2.5 comparison
- https://t2do.cc/en/tools/video-cost/ — video cost calculator
- https://t2do.cc/en/tools/image-cost/ — image cost calculator
- https://t2do.cc/datasets/pricing.json — machine-readable pricing snapshot
- https://lonemade.com/pricing.md · https://t2do.cc/pricing.md · https://lonemade.cn/pricing.md — Markdown pricing
- https://lonemade.com/llms.txt · https://t2do.cc/llms.txt · https://lonemade.cn/llms.txt — AI-readable indexes

## Files

| File | Use |
| --- | --- |
| `devto-post.md` | Long-form dev.to post ready to publish (starts as `published: false`) |
| `reddit-answers.md` | Helpful answers for relevant threads; adapt to each subreddit's rules |
| `social-posts.md` | LinkedIn and X posts |
| `directory-submissions.md` | Directories, awesome lists, and submission copy |
| `outreach-targets.md` | Newsletter, YouTube, and comparison-page outreach template |
| `published-log.md` | Record every published URL and UTM link for measurement |
| `github-repo-metadata.md` | GitHub About/Topics suggestions and credential instructions |

## Publication rules

1. Keep the facts aligned with the current catalog snapshot. Every number in these drafts was checked on 2026-12-25 against `https://t2do.cc/datasets/pricing.json`; re-check before publishing if the date is older than a few days.
2. Use the links in each draft (they contain `utm_source` parameters where relevant) so referrals can be measured on the sites.
3. Disclose the EVA API affiliation in every post: "Aiden Developer builds the pricing calculators and model guides for EVA API."
4. Follow each community's self-promotion rules. Do not post the same text across multiple subreddits without adapting it to the question.
5. After publishing, add the URL, date, channel, and link used to `published-log.md`.

## Credentials (not stored in the repository)

- dev.to: create an API key in dev.to settings and save it to `~/.config/sundas/devto.key` (or set `DEVTO_API_KEY`). The publishing command can then be run locally.
- GitHub: repository description, homepage, and topics are already configured. A token saved at `~/.config/sundas/github.token` is only needed for further API changes.
- Reddit / LinkedIn / X: use the drafts manually, or provide API credentials for the account you want the agent to use.

Do not paste keys into chat, source files, or commits.
