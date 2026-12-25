# T21: Read-only status API

**Status:** removed 25 Dec 2026 with the server. It was: done (#18)
**Needs:** nothing
**Who:** closed

## Proof

`tests/status-api.test.ts`: wrong key gets 401, no route accepts writes, no client name comes out.

## Left

It shows made-up records until T23 gives it a real store.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
