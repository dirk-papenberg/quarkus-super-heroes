# Tasks

## 1. rest-fights API contract

- [ ] 1.1 Add `FightReplay` schema (`fight: Fight`, `fighters: Fighters`, both required) and the `replayFight` operation `POST /api/fights/{id}/replay` (`x-return-type: jakarta.ws.rs.core.Response`, responses `200` FightReplay with example, `404`, `409`) to `rest-fights/src/main/resources/openapi/openapi.yml`; verify with `cd rest-fights && ./mvnw clean compile` that the generated `FightsResource` interface contains `replayFight`

## 2. rest-fights domain and service

- [ ] 2.1 Add domain record `FightReplay(Fight fight, Fighters fighters)` and `FightNotReplayableException`; add `FightApiMapper` mapping from domain `FightReplay` to the API model and verify with a new case in `FightMapper`/API mapper tests
- [ ] 2.2 Implement `FightService.replayFight(String id)`: find by id (null → empty result), map winner/loser to hero/villain via configured team names (fail with `FightNotReplayableException` otherwise), rebuild `FightRequest` with stored location, delegate to `performFight`, return `FightReplay`; verify with new `FightServiceTests` cases for hero-won original, villain-won original, unknown id (no persist/emit), unmappable teams (no persist/emit), and snapshot attributes (level/powers/picture/location copied, no hero/villain/location client calls)

## 3. rest-fights REST layer

- [ ] 3.1 Implement `FightResource.replayFight(id)` returning `200` with mapped `FightReplay`, `404` when empty, and map `FightNotReplayableException` to `409`; verify with new `FightResourceTests` cases for 200 (body has `fight` and `fighters.hero`/`fighters.villain`), 404 and 409
- [ ] 3.2 Add a `FightResourceIT` case that replays a persisted fight and asserts a new id, unchanged original via `GET /api/fights/{id}`, and the new fight in `GET /api/fights`; verify with `cd rest-fights && ./mvnw verify`
- [ ] 3.3 Add replay rows (`200`, `404`, `409`) to the endpoint table in `docs/src/main/resources/content/rest-fights.md` and verify the table renders consistently with existing rows

## 4. Contract (Pact)

- [ ] 4.1 Add "A request to replay a fight" (provider state for an existing fight) and "A request to replay a fight that does not exist" interactions to `rest-fights/src/test/resources/pacts/ui-super-heroes-rest-fights.json`, and matching `@State` handlers in `ContractVerificationTests` (stub `Fight.findById` via `PanacheMock`); verify with `cd rest-fights && ./mvnw test -Dtest=ContractVerificationTests`

## 5. UI

- [ ] 5.1 Add `replayFight(id)` to `ui-super-heroes/src/main/webui/src/app/shared/api/fight-service.js` and verify with a new case in `fight-service.test.js` asserting `POST /api/fights/{id}/replay` and returned data
- [ ] 5.2 Add a "Replay" button column to `FightList.js` calling an `onReplay(fight)` prop; verify with `FightList.test.js` cases that each row renders the button and clicking it calls `onReplay` with that row's fight
- [ ] 5.3 Wire `App.js` (`onReplay` → `replayFight`, store result, refresh list, keep state on error) and `Fight.js` (`replay` prop → set fighters, location, fight result; clear narration and image); verify with `App.test.js`/`Fight.test.js` cases that the panel shows replayed hero, villain, location and winner, the list reloads, and a failed replay leaves the panel unchanged
- [ ] 5.4 Run the UI test suite and verify it passes (`cd ui-super-heroes && ./mvnw clean verify`)

## 6. Integration check

- [ ] 6.1 Run `./mvnw clean verify` for `rest-fights` and `ui-super-heroes` and verify both builds pass
