# Learn

Feeds results back into the system. Jobs: `stats-pull` (daily 06:00 SGT), `weekly-report` (Monday 08:00 SGT); peer study and Opus review monthly.

**Inputs:** scheduler and platform stats; the scheduled queue; peer accounts.
**Outputs:** StatsRecord rows; a weekly report page in Notion; suggested updates to voice rules and topic weights (Leon confirms).
**Model:** none for stats; cheap for the report; Opus for the monthly review.

## Weekly report

- Posts per account, reach, shares by DM.
- Engagement measured against followers, not raw likes.
- Flag any account behind schedule, or a queue under 14 days.

## Peer study

Score top posts of Singapore and Southeast Asian SME advice accounts by engagement over followers, and check Meta's Ad Library for boosted posts. First results are in ARCHITECTURE.md section 5.

## Retiring an identity

Retire it if engagement stays flat after eight weeks (playbook, ARCHITECTURE.md section 6).

## Status API

Other AI agents read progress from the read-only status API (SPEC.md, "Status API"). Keep what it returns free of secrets, transcripts and client names.
