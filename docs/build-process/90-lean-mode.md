# 90 — Lean mode while Vigil serves as an open demo

**Date:** 2026-12-22
**Decided by:** the director, Dec 22, 2026: the Venezuela live-use period is over; Vigil becomes a public demo people can explore, test and adapt for their own country. Florida is the next deployment.

## Scope

Schedules only. No application code, data, UI, emergency guidance, permissions or provider settings change.

| Schedule | Before | After |
|---|---|---|
| `/api/cron/dedup` (Claude Haiku) | Daily 08:00 UTC | Removed. Endpoint stays; run on demand with `CRON_SECRET`. |
| `/api/admin/sync-dtv-centers` (partner import) | Daily 06:00 UTC | Removed. Endpoint stays; run on demand. |
| `/api/admin/sync-cav-centers` (partner import) | Weekly Monday 06:00 UTC | Removed. Endpoint stays; run on demand. |
| `/api/cron/hazards` shards eq, weather, land (Vercel) | :15 and :45 every hour | :15 every hour |
| `vigil-watch` workflow (watch scan + hazard shards, GitHub) | Every 30 minutes | :45 every hour |
| `/api/cron/retention`, `/api/cron/coverage-decay` | Daily | Unchanged |
| `db-backup`, `synthetic-uptime`, CodeQL, CI | Unchanged | Unchanged |

## Why

- Scheduled AI and partner imports cost money and hit partner rate limits (DTV returned 429 four times in the week before this change) while nobody relies on them.
- Free public hazard feeds stay automatic so the public map never shows stale quake or weather data. Hourly refresh, from two independent schedulers, halves request volume and the USGS/GDACS timeout noise.
- Vercel crons stay as the primary hazard scheduler because vigil-florida has no GitHub scheduler and because GitHub pauses scheduled workflows in public repos after 60 days without commits.

## Supersedes

Draft PR #102 (full manual mode, which would let hazard data go stale) and the schedule part of draft PR #101.

## Reverting

Restore the removed entries in `vercel.json` and set the workflow cron back to `*/30 * * * *`. Values are in this file's "Before" column.
