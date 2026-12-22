# T31: The opinion library

**Status:** done (#41, #44 to #48, #50)
**Needs:** nothing
**Who:** Capy only

Groups quotes that mean the same thing into one position, and finds the right one when asked in other words. Made-up data only.

The whole spec, limits and finish line are in [CAPY-OPINION-MAP.md](../docs/handoff/CAPY-OPINION-MAP.md). Don't build any of it from here, and don't change that page's meaning while Capy works from it.

## Proof

`npm run eval:opinions` scores 83.1, against a finish line of 80, checked on `main` on 22 December 2026. How to use it: [OPINIONS.md](../docs/OPINIONS.md).

## Left

The weak part is changed minds, 7.5 of 15 points: some takes that contradict an old position never reach the review list. T32 connects the library to the system.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
