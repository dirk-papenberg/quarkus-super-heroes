# Design

## Context

See proposal.md for motivation and specs/fight-replay/spec.md for the required behavior.

Relevant current state:

- `rest-fights` is contract-first: JAX-RS interfaces are generated from `src/main/resources/openapi/openapi.yml`; `FightResource` implements the generated `FightsResource`.
- `FightService.performFight(FightRequest)` runs `determineWinner` (random, level-weighted) and then `persistFight` (Mongo persist and Kafka emit via `FightMapper.toSchema`).
- A stored `Fight` holds `winner*`/`loser*` name, level, powers and picture, `winnerTeam`/`loserTeam` and a full `FightLocation`. It has no hero or villain ids. `FightRequest` is `(Hero hero, Villain villain, FightLocation location)` where `Hero`/`Villain` are `(name, level, picture, powers)`, so a stored fight carries all data needed to rebuild a request.
- Team names come from `FightConfig.hero().teamName()` / `villain().teamName()` (defaults `heroes` / `villains`).
- `FightService.findFightById` calls `new ObjectId(id)`, which throws on malformed ids; `getFight` maps a null result to `404`.
- UI: `App.js` owns the fight history and renders `<Fight onFight=.../>` and `<FightList fights=.../>`. `Fight.js` keeps `fighters`, `location`, `fightResult`, `narration` and `generatedImage` in local state.
- The UI → rest-fights Pact file `rest-fights/src/test/resources/pacts/ui-super-heroes-rest-fights.json` is checked in and verified by `ContractVerificationTests` (with provider states); the UI has no consumer test that generates it.

## Goals / Non-Goals

**Goals:**
- One server-side operation that turns a stored fight id into a new fight, reusing existing winner determination and persistence unchanged.
- UI replay in one click from the history, reusing the arena's existing result, narration and image display.

**Non-Goals:**
- Refreshing fighter or location data from rest-heroes, rest-villains or grpc-locations.
- Linking a replay to its original (no new fields in Mongo, OpenAPI or Avro).
- Replaying narration or generated images of the original fight.

## Decisions

### API shape: `POST /api/fights/{id}/replay`, no body, returns `Fight`
New operation `replayFight` in `openapi.yml` under tag `fights`, path parameter `id`, `x-return-type: jakarta.ws.rs.core.Response` like `getFight`, responses `200` (`Fight`), `404`, `409`. POST because it creates a fight.
- *Alternative*: client re-POSTs `/api/fights` with the rebuilt request. Rejected in explore: logic would live in the browser and other API clients would have to duplicate it.

### Rebuild the `FightRequest` in the service, then reuse `performFight`
Add `FightService.replayFight(String id)` (with `@WithSpan`):
1. Return an empty result if `ObjectId.isValid(id)` is false; otherwise `findFightById(id)`.
2. Map the stored `Fight` to a `FightRequest`: if `winnerTeam` equals the configured hero team name and `loserTeam` the villain team name, the winner is the hero; if the reverse, the winner is the villain; otherwise signal "unrecognizable sides".
3. Call `performFight(request)`, so the new fight goes through `determineWinner` and `persistFight` (new id, new `fightDate`, Kafka event).

The resource maps the outcomes to `200`, `404` (not found or invalid id) and `409` (unrecognizable sides). The mapping from `Fight` to `FightRequest` lives in a small, testable method (in the service, or in `FightMapper` if it fits its MapStruct style better); it is pure and needs the team names from `FightConfig`.
- *Alternative*: identify the side by comparing names with fighters from rest-heroes. Rejected: needs network calls and contradicts using the stored snapshot.
- *Alternative*: store hero/villain ids in new fights. Rejected: does not help existing fights and changes the schema.

### Representing outcomes without exceptions leaking
`replayFight` returns `Uni<Optional<Fight>>` (empty for not found / invalid id) and fails with a dedicated exception (e.g. `UnreplayableFightException`) for unrecognizable sides, which the resource maps to `409`. Validating the id before calling `findFightById` keeps `findFightById` unchanged.

### UI: lift the matchup into `App.js`, keep the arena's display logic in `Fight.js`
- `fight-service.js`: add `replayFight(id)` posting to `${basePath}/api/fights/${id}/replay`.
- `FightList.js`: new "Actions" column with a "Replay" button per row (accessible label containing the fight id), calling an `onReplay(fight)` prop.
- `App.js`: `handleReplay` calls `replayFight(fight.id)` inside `trackPromise`, stores the returned fight as `replayedFight` state, and calls `refreshFights()`.
- `Fight.js`: new optional prop `replayedFight`. A `useEffect` on it derives `fighters` (`{hero, villain}`) and `location` from the replayed fight, sets `fightResult` to it and clears narration and generated image. The existing winner highlighting (`winner === fighters.hero.name`) then works unchanged.
- Hero side in the UI: the UI has no access to the configured team names, so it treats the side whose team equals `heroes` (case-insensitive, the rest-fights default) as the hero, and falls back to treating the winner as the hero when neither side matches. This only affects which side of the arena a fighter is drawn on, never the stored result, and is kept in one small helper with its own Jest tests.
- *Alternative*: move all arena state to `App.js`. Rejected: larger refactor of `Fight.js` and its tests for no extra behavior.

### Contract and docs
Add an interaction "A request to replay a fight" (provider state "A fight exists", `POST /api/fights/{id}/replay`, `200` with Fight matchers as in "A request to perform a fight") to the checked-in UI pact, and a matching `@State` in `ContractVerificationTests` that persists a known fight and lets the interaction use its id (via provider-state-injected path or a fixed `ObjectId`). Document the endpoint rows (`200`, `404`, `409`) in `docs/src/main/resources/content/rest-fights.md`.

## Risks / Trade-offs

- [Stale stats: replays use levels and powers from the time of the original fight] → Intended (spec); documented in the docs page.
- [Team names changed in config make old fights unreplayable] → `409` with no fight created; acceptable edge case for a demo app.
- [With non-default team names the UI may draw the hero on the villain side] → Only cosmetic; the stored result and winner text are correct. Accepted for a demo app with default team names.
- [Replays inflate statistics in event-statistics] → Accepted (explore decision: replays are normal fights).
- [Pact provider state needs a fight with a predictable id] → Use a fixed `ObjectId` in the state setup and in the pact path.
