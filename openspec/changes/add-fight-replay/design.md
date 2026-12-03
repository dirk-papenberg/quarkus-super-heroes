# Design

## Context

See proposal.md for motivation and specs/fight-replay/spec.md for the required behavior.

Current state relevant to the approach:

- `rest-fights` is contract-first: `src/main/resources/openapi/openapi.yml` generates the `FightsResource` JAX-RS interface, implemented by `FightResource`, which maps between API models and domain objects through `FightApiMapper`.
- A stored `Fight` (Mongo entity, reactive Panache) keeps no hero/villain ids. It only keeps a winner and loser snapshot (`*Name`, `*Level`, `*Powers`, `*Picture`), `winnerTeam` / `loserTeam` and a `FightLocation` (name, description, picture).
- `winnerTeam` / `loserTeam` hold `fight.hero.team-name` / `fight.villain.team-name`, which default to `heroes` / `villains` and can be configured per deployment.
- `FightService.performFight(FightRequest)` decides the winner (`determineWinner`), sets `fightDate`, persists the fight and emits the Avro fight event (`persistFight`). `FightService.findFightById` returns `null` when nothing is found, and `FightResource.getFight` turns that into a `404`.
- In the UI, `Fight.js` owns `fighters`, `location` and `fightResult` as local state. `App.js` owns the fight list, and `FightList.js` is a presentational table. The UI decides who is the hero only through `fighters.hero` / `fighters.villain`.
- `rest-fights` verifies the UI's consumer contract from the checked-in pact file `src/test/resources/pacts/ui-super-heroes-rest-fights.json` (`ContractVerificationTests`, provider states via `@State`).

## Goals / Non-Goals

**Goals:**
- Reuse the existing fight pipeline (winner rules, persistence, event emission) so replayed fights can't drift from regular fights.
- Keep the change local to `rest-fights` and `ui-super-heroes`.

**Non-Goals:**
- Changing the `Fight` schema, the Mongo document or the Avro `Fight` event.
- Refreshing fighter data from `rest-heroes` / `rest-villains` / `grpc-locations`.
- Replay from anywhere other than the recent fights table (for example a rematch button in the fight panel).

## Decisions

### 1. Server-side replay endpoint that delegates to `performFight`

```mermaid
sequenceDiagram
  participant UI as ui-super-heroes
  participant R as FightResource
  participant S as FightService
  participant DB as MongoDB
  participant K as Kafka
  UI->>R: POST /api/fights/{id}/replay
  R->>S: replayFight(id)
  S->>DB: findById(id)
  alt not found
    S-->>R: empty (null)
    R-->>UI: 404
  else teams not mappable
    S-->>R: failure (FightNotReplayableException)
    R-->>UI: 409
  else ok
    S->>S: toFightRequest(stored fight)
    S->>S: performFight(request)
    S->>DB: persist new fight
    S->>K: emit fight event
    S-->>R: FightReplay(fight, fighters)
    R-->>UI: 200 FightReplay
  end
```

`FightService.replayFight(String id)` finds the fight, rebuilds a `FightRequest` and calls the existing `performFight`. That way validation, winner logic, `fightDate`, persistence and event emission are shared.

*Alternatives:* rebuilding the request in the UI and calling `POST /api/fights` would need no backend change, but it would put the winner/loser to hero/villain mapping and the server's team names in the browser. Rejected during exploration.

### 2. Map winner/loser back to hero/villain through the configured team names

In a stored fight, the side whose team equals `fightConfig.hero().teamName()` is the hero, and the side whose team equals `fightConfig.villain().teamName()` is the villain. This is exactly how `heroWonFight` / `villainWonFight` write them. The mapping is valid only when one side matches the hero team and the other side matches the villain team, so either `winnerTeam=hero, loserTeam=villain` or the reverse. In every other case, the service fails with a dedicated `FightNotReplayableException`, and the resource maps it to `409 Conflict`. Comparison is exact (case-sensitive), as written.

*Alternatives:* guessing the hero from name lookups in `rest-heroes` would need new remote calls and could still be ambiguous. Treating "the winner is the hero" would be wrong half the time.

### 3. Response type `FightReplay { fight: Fight, fighters: Fighters }`

The response gets a new OpenAPI schema made of the existing `Fight` and `Fighters` schemas. The UI fight panel shows the hero on the left and the villain on the right, and today it decides who is who only through a `Fighters` object. Because team names are deployment configuration, a plain `Fight` response would force the UI to duplicate that configuration. Returning the reconstructed `Fighters` keeps the UI free of team-name knowledge. The location is already in `fight.location`.

On the domain side, a small record `FightReplay(Fight fight, Fighters fighters)` in `io.quarkus.sample.superheroes.fight` is mapped by `FightApiMapper` (MapStruct) to the generated API model.

*Alternatives:* returning only `Fight` (simpler contract, but the UI would hard-code `villains` / `heroes`). Adding a `heroTeam` flag to `Fight` (would change the shared schema and the event; out of scope).

### 4. Error mapping

- Not found: `replayFight` returns a `Uni` that resolves to `null`, and `FightResource.replayFight` returns `Response` (`x-return-type: jakarta.ws.rs.core.Response`, like `getFight`) and maps `null` to `404`.
- Not replayable: a `FightNotReplayableException` is thrown inside the `Uni` and mapped to `409` by a `@ServerExceptionMapper` next to the existing `NotFoundExceptionMapper` (or by recovering in the resource). Either way, it fails before `performFight`, so nothing is persisted or emitted.

### 5. UI wiring: lift the replay result into the fight panel through a prop

- `fight-service.js`: `replayFight(id)` → `POST ${basePath}/api/fights/${encodeURIComponent(id)}/replay`, returns `response.data`.
- `FightList.js`: gets an optional `onReplay(fight)` prop and renders a "Replay" button in a new last column (`aria-label="Replay fight <id>"`).
- `App.js`: holds `replayRequest` state. `onReplay` calls `replayFight(fight.id)` (wrapped in `trackPromise` for the existing spinner), stores the result, then refreshes the list (`refreshFights`). Errors are logged and leave the state untouched.
- `Fight.js`: accepts an optional `replay` prop (`FightReplay`). A `useEffect` keyed on it sets `fighters` to `replay.fighters`, `location` to `replay.fight.location`, `fightResult` to `replay.fight`, and clears narration and the generated image. Narrate / generate image then work on the replayed result unchanged.

*Alternative:* moving all fight-panel state up into `App` would be a larger refactor than this feature needs.

### 6. Contract and docs

- Add interactions to `ui-super-heroes-rest-fights.json`: replay success (provider state "A fight exists", a fixed id) and replay not found (provider state "No fight exists"). Add the matching `@State` handlers in `ContractVerificationTests` that stub `Fight.findById` through `PanacheMock`, following the existing `NO_FIGHTS_FOUND_STATE` pattern. The emitter is the in-memory connector in tests.
- Add replay rows (`200`, `404`, `409`) to the endpoint table in `docs/src/main/resources/content/rest-fights.md`.

## Risks / Trade-offs

- [The pact file is checked in and not generated by a UI consumer test in this repo] → Edit it by hand, following the structure of the existing interactions. Provider verification in `rest-fights` will catch mismatches.
- [Fights recorded under a different team-name configuration can't be replayed] → An explicit `409` with a message, as the spec requires. No data migration.
- [Fallback fights (placeholder fighters recorded while a service was down) replay with the placeholders] → Accepted, because replays use the stored snapshot by design.
- [Replaying an old fight whose picture URLs no longer resolve] → Same as viewing the old fight today. No mitigation needed.
- [The new `FightReplay` schema is one more type in the generated API] → Small, and it is built only from existing schemas.

## Migration Plan

Additive only: a new endpoint and new UI controls. No data migration. Rollback means reverting the change. Older UIs simply don't call the endpoint.
