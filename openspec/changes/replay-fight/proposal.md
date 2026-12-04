# Proposal

## Why

Users can generate fights with random fighters and locations and browse the fight history, but cannot rerun an interesting matchup. Replaying a previous fight with the same hero, villain and location, while getting a freshly determined winner, makes the history interactive and lets users see how often a matchup goes either way.

## What Changes

- New rest-fights operation `POST /api/fights/{id}/replay` (contract-first, added to `rest-fights/src/main/resources/openapi/openapi.yml`). It loads the stored fight, rebuilds the hero, villain and location from the snapshot stored in that fight, determines a new winner with the existing fight logic, and persists and publishes the result as a normal new fight. It returns `404` when the fight does not exist or the id is malformed.
- Replays use the fighter stats (name, level, powers, picture) and location as stored in the original fight; rest-heroes, rest-villains and grpc-locations are not called.
- Replayed fights are not linked to their original: no new field on the Fight document, API model or Kafka/Avro schema. Event-statistics counts them like any other fight.
- UI (`ui-super-heroes`): each row of the fight history gets a "Replay" button. Clicking it calls the new endpoint, loads the replayed hero, villain and location into the arena, shows the new result (winner highlight, narration and image actions as today), and refreshes the fight history.
- UI → rest-fights Pact contract gets a new interaction for the replay request; rest-fights provider verification covers it.
- Docs site page for rest-fights documents the new endpoint.

## Capabilities

### New Capabilities
- `fight-replay`: Replaying a previously recorded fight with its original hero, villain and location to produce a new, independently determined result, via the rest-fights API and the fight history in the UI.

### Modified Capabilities
<!-- None: no existing specs in openspec/specs/. -->

## Impact

- **rest-fights**: `openapi.yml` (new operation `replayFight`), `FightResource`, `FightService` (new replay method reusing winner determination and persistence), mapping from stored `Fight` back to a `FightRequest`, unit/integration tests, Pact provider state and checked-in UI pact file.
- **ui-super-heroes**: `fight-service.js` (new API call), `FightList.js` (Replay button), `Fight.js`/`App.js` (arena can be loaded with a given matchup and result), Jest tests.
- **Kafka / event-statistics**: no schema change; replays add normal fight events.
- **docs**: `docs/src/main/resources/content/rest-fights.md`.
- No new dependencies. Not a breaking change: existing endpoints and schemas are unchanged.
