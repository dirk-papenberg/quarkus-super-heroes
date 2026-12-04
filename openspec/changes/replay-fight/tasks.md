# Tasks

## 1. rest-fights API contract

- [ ] 1.1 Add operation `replayFight` (`POST /api/fights/{id}/replay`, tag `fights`, path param `id`, `x-return-type: jakarta.ws.rs.core.Response`, responses `200` Fight with example, `404`, `409`) to `rest-fights/src/main/resources/openapi/openapi.yml`; verify `cd rest-fights && ./mvnw compile` regenerates `FightsResource` with the new method (build fails until 2.3 implements it, which is expected)

## 2. rest-fights replay logic

- [ ] 2.1 Implement the pure mapping from a stored `Fight` to a `FightRequest` (hero/villain chosen by comparing `winnerTeam`/`loserTeam` with `FightConfig` team names; unrecognizable sides signalled with a dedicated exception) and verify with unit tests for hero-won, villain-won and unrecognizable-team fights (`FightMapperTests` or `FightServiceTests`)
- [ ] 2.2 Add `FightService.replayFight(String id)` with `@WithSpan`: invalid `ObjectId` or missing fight yields empty, otherwise rebuild the request and delegate to `performFight`; verify in `FightServiceTests` that a replay persists and emits a new fight with the original fighters' stats and location, new id and new date, that the original fight is unchanged, and that not-found/invalid ids emit nothing
- [ ] 2.3 Implement `replayFight` in `FightResource` mapping results to `200`, `404` and `409`; verify with `FightResourceTests` (mocked service: 200 body, 404 not found, 404 malformed id, 409 unrecognizable sides) and `cd rest-fights && ./mvnw test -Dtest=FightResourceTests`
- [ ] 2.4 Add a replay case to `FightResourceIT` (create a fight, replay it, check `GET /api/fights?page=0` lists the new fight first and `GET /api/fights/{originalId}` is unchanged; replay of an unknown id returns 404); verify with `cd rest-fights && ./mvnw verify`
- [ ] 2.5 Document the endpoint (`200`, `404`, `409`, note that replays use the stored fighter stats and are not linked to the original) in the "Exposed Endpoints" table of `docs/src/main/resources/content/rest-fights.md`; verify the table renders with the new rows in the docs dev site or by Markdown preview

## 3. Contract test

- [ ] 3.1 Add the interaction "A request to replay a fight" (provider state "A fight exists", `POST /api/fights/{fixed-id}/replay`, `200` with Fight body matchers like "A request to perform a fight") to `rest-fights/src/test/resources/pacts/ui-super-heroes-rest-fights.json` and a matching `@State("A fight exists")` in `ContractVerificationTests` that persists a fight with that fixed id; verify `cd rest-fights && ./mvnw test -Dtest=ContractVerificationTests` passes

## 4. UI replay

- [ ] 4.1 Add `replayFight(id)` to `ui-super-heroes/src/main/webui/src/app/shared/api/fight-service.js` posting to `/api/fights/{id}/replay`; verify with a Jest test (mocked axios) that the correct URL is called and the response data returned
- [ ] 4.2 Add an "Actions" column with a "Replay" button per row to `FightList.js` that calls an `onReplay(fight)` prop; verify in `FightList.test.js` that each row renders the button and clicking it calls `onReplay` with that row's fight
- [ ] 4.3 Add the helper that splits a fight into `{hero, villain}` (side with team `heroes` case-insensitively is the hero, fallback: winner is hero) and the `replayedFight` prop in `Fight.js` that loads fighters, location and result and clears narration/image; verify in `Fight.test.js` that a replayed fight shows the hero, villain, location and winner text with the narrate button, and that NEW FIGHTERS / NEW LOCATION / FIGHT still behave as before
- [ ] 4.4 Wire `App.js`: `handleReplay` calls `replayFight` inside `trackPromise`, passes the result to `<Fight replayedFight=...>` and refreshes the fight history; verify with an `App` Jest test (mocked API) that clicking Replay shows the new result in the arena and reloads page 0 of the history
- [ ] 4.5 Run the UI test suite and build; verify `cd ui-super-heroes && ./mvnw clean verify` passes

## 5. Integration check

- [ ] 5.1 Run the full build and verify `./mvnw clean verify` passes in the repository root
- [ ] 5.2 Start rest-fights and ui-super-heroes in dev mode, perform a fight, click Replay on it in the history and verify the arena shows the same matchup with a new result and the history lists the new fight first
