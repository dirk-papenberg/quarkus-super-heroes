# Proposal

## Why

Today, once a fight is recorded in `rest-fights`, the only way to see that same hero, villain, and location fight again is to manually pick them one at a time from the "NEW FIGHTERS" / "NEW LOCATION" randomizers in the UI until the same matchup happens to come up again — there's no direct way to say "run that one again." Letting users replay a past matchup from the fight history list makes it easy to re-run favorite or interesting matchups and see a different outcome, without relying on chance to reconstruct the same lineup.

## What Changes

- Add a **Replay** action to each entry in the fight history (`rest-fights` fight records / `ui-super-heroes` fight list).
- Replaying a fight record takes the same hero, villain, and location stored on that record and runs a brand-new fight with a freshly randomized outcome — it never reuses the stored winner/loser result.
- Add a new `rest-fights` REST endpoint that performs a replay given an existing fight's id: it loads the fight, reconstructs the hero and villain from the winner/loser/location fields (using the stored winner/loser **team** to tell which one was the hero and which was the villain), runs the existing fight-determination logic, persists the new result as its own fight record, and returns it — exactly like a normal fight, just seeded from history instead of from a fresh `FightRequest`.
- Add a **Replay** button to each row of the UI's fight history table that calls the new endpoint and surfaces the resulting new fight (reusing the existing fight-result display).
- If the original fight record can no longer be found (e.g., deleted), replaying it fails with a clear "not found" response/message instead of silently doing nothing.

## Capabilities

### New Capabilities
- `fight-replay`: Replaying a previously recorded fight — same hero, villain, and location, a newly randomized outcome, exposed via a `rest-fights` endpoint and a UI action on the fight history list.

### Modified Capabilities
_None._ There is no existing OpenSpec capability spec for fight creation/history yet, so this change only introduces the new `fight-replay` capability rather than retrofitting specs for pre-existing behavior that isn't changing.

## Impact

- **`rest-fights`**: new OpenAPI operation + generated resource method (contract-first, so `src/main/resources/openapi/openapi.yml` changes first), new `FightService`/`FightResource` logic to look up a fight by id, reconstruct a `FightRequest`, and run the existing `determineWinner` → `persistFight` flow. No new persistence fields or schema changes to the `Fight` Mongo entity.
- **`ui-super-heroes`**: `fight-service.js` gains a client call for the new endpoint; `FightList.js` gains a Replay action per row; some state currently owned by `Fight.js` (or a shared parent) needs to be reachable so a replay result can be displayed using the existing fight-result UI.
- No changes to `rest-heroes`, `rest-villains`, `grpc-locations`, `rest-narration`, or `event-statistics` — replay reuses the hero/villain/location snapshot already stored on the original fight record, so no outbound calls to those services are needed to replay.
