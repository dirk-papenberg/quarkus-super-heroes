# Proposal

## Why

Users can perform fights and browse the fight history, but cannot re-run an interesting matchup: a specific hero/villain/location combination only comes back by chance through the random fighter and location pickers. Replaying a past matchup with a freshly determined result makes the history actionable and lets users see how outcomes vary for the same fighters.

## What Changes

- New REST operation in `rest-fights`: `POST /api/fights/{id}/replay`. It loads the stored fight, reconstructs the hero, villain and location from the fight's stored snapshot, performs a brand-new fight (new random outcome, new id, new date), persists it and publishes the fight event exactly like a regular fight. The response contains the new fight plus the replayed fighters (hero and villain), so clients don't need to know the server's configured team names to tell the two apart.
- Returns `404` when no fight exists for the id, and `409` when the stored fight's teams cannot be mapped to the configured hero/villain team names (so hero and villain cannot be told apart).
- The replayed fight is an ordinary new fight: no link to the original is stored, and the Fight API model, MongoDB document and Kafka/Avro fight event are unchanged.
- Fighter data comes from the stored snapshot (name, level, powers, picture), not from a fresh lookup in `rest-heroes` / `rest-villains`.
- UI (`ui-super-heroes`): each row of the "Recent fights" table gets a "Replay" button. Clicking it calls the new endpoint, shows the replayed hero, villain, location and new winner in the fight panel, and refreshes the fight list.
- Pact contract between `ui-super-heroes` (consumer) and `rest-fights` (provider) gains a replay interaction; docs endpoint table updated.

## Capabilities

### New Capabilities
- `fight-replay`: Replaying a previously recorded fight's matchup (same hero, villain and location) to produce a new, independently determined fight result, via the fights API and the UI fight history.

### Modified Capabilities
<!-- None: no existing specs in openspec/specs/. -->

## Impact

- **rest-fights**: `src/main/resources/openapi/openapi.yml` (new `replayFight` operation, generated `FightsResource` interface), `FightResource`, `FightService`, unit/integration tests, Pact provider verification (`ContractVerificationTests` and `src/test/resources/pacts/ui-super-heroes-rest-fights.json`).
- **ui-super-heroes**: `shared/api/fight-service.js` (new `replayFight` call), `fight-list/FightList.js` (Replay button), `fight/Fight.js` and `App.js` (show the replayed fight in the fight panel), plus their Jest tests.
- **docs**: `docs/src/main/resources/content/rest-fights.md` endpoint table.
- No changes to rest-heroes, rest-villains, rest-narration, grpc-locations, event-statistics, the Avro schema or the database schema. No new dependencies.
