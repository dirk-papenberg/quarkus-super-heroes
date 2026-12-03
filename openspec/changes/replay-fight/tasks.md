# Tasks

## 1. Contract: add the replay operation

- [ ] 1.1 Add `POST /api/fights/{id}/replay` (operationId `replayFight`, path param `id`, `200` response reusing the `Fight` schema, `404` response for an unknown id) to `rest-fights/src/main/resources/openapi/openapi.yml`, following the existing `getFight`/`performFight` operations as templates, and verify `./mvnw -f rest-fights clean compile` regenerates a `replayFight` method on the generated `FightsResource` interface.

## 2. Backend: implement replay

- [ ] 2.1 Add `FightService.replayFight(id)`: load the `Fight` by id, reconstruct a `Hero`/`Villain` pair from its winner/loser fields by matching `winnerTeam`/`loserTeam` against `fightConfig.hero().teamName()`/`fightConfig.villain().teamName()`, build a `FightRequest` from that plus the stored `location`, and run it through the existing `determineWinner` → `persistFight` pipeline; verify with a `FightServiceTest` case asserting the returned fight's hero/villain/location match the original record while its winner is determined independently (not copied from the original `Fight`).
- [ ] 2.2 Add `FightResource.replayFight(id)` implementing the generated interface method, returning the new `Fight` (200) or 404 when `FightService` finds nothing, mirroring the null-handling already used in `getFight`; verify with a `FightResourceTest`/`@QuarkusTest` case asserting `POST /api/fights/{id}/replay` returns 200 with a fight body for a known id and 404 for an unknown id.

## 3. Backend: replay edge cases

- [ ] 3.1 Add `FightServiceTest`/`FightResourceTest` cases for: replaying the same fight twice produces two distinct persisted fight records with different ids, and the original fight's stored fields are unchanged after a replay; verify by asserting on persisted record count/ids and the original record's unchanged fields.
- [ ] 3.2 Add a `replayFight` interaction (request `POST /api/fights/{id}/replay`, response `200` with a `Fight` body) to `rest-fights/src/test/resources/pacts/ui-super-heroes-rest-fights.json` and a matching provider state/verification case in `ContractVerificationTests.java`, following the existing `performFight`/`getFight` interactions as templates; verify `./mvnw -f rest-fights test -Dtest=ContractVerificationTests` passes.

## 4. UI: replay action

- [ ] 4.1 Add a `replayFight(id)` function to `ui-super-heroes/src/main/webui/src/app/shared/api/fight-service.js` that calls `POST /api/fights/{id}/replay` and returns the new fight, following the existing `startFight` function as a template; verify with a unit test mocking the axios call.
- [ ] 4.2 Add a "Replay" button to each row of `ui-super-heroes/src/main/webui/src/app/fight-list/FightList.js`; wire it (via a callback prop from `App.js`) to call `replayFight(id)` and feed the result into the same fight-result display `Fight.js` already uses after a normal fight (winner highlighting, narrate/generate-image actions), then refresh the fight history the same way `onFight()` already does; verify by updating `FightList.test.js` to assert the button exists per row and invokes the callback with the row's fight id.
- [ ] 4.3 Add an `App`-level test (or extend an existing one) asserting that clicking Replay on a history row displays the new fight's result and that the fight history list is refreshed to include it.

## 5. Full verification

- [ ] 5.1 Run `cd rest-fights && ./mvnw clean verify` and the `ui-super-heroes` web UI test suite, and confirm both pass with the new replay behavior covered.

## Workflow follow-up

- Archive this change (`openspec archive replay-fight`) once implementation lands and the project's review requirements are satisfied.
