# Design

## Context

`rest-fights` is contract-first: `FightsResource` and its DTOs are generated from `src/main/resources/openapi/openapi.yml`, implemented by `FightResource`, backed by `FightService`. A `Fight` Mongo document stores a denormalized snapshot of the matchup — `winnerName/Level/Powers/Picture/Team`, `loserName/Level/Powers/Picture/Team`, and an embedded `location` (`name`, `description`, `picture`) — but it does **not** store which side (hero or villain) won. It only stores `winnerTeam`/`loserTeam`, which hold the configured team names (`fight.hero.team-name`, default `heroes`; `fight.villain.team-name`, default `villains`; see `FightConfig`). `FightService.performFight(FightRequest)` already runs `determineWinner` (random/level-based, see `shouldHeroWin`/`shouldVillainWin`/`getRandomWinner`) and persists the resulting `Fight`; a fresh `POST /api/fights` with the same `FightRequest` already yields a new, independently randomized result — "replay" only needs to get that same `FightRequest` back out of a historical `Fight` record. `GET /api/fights/{id}` already exists to fetch a `Fight` by id. See `proposal.md` - Why / What Changes for the feature motivation; see `specs/fight-replay/spec.md` for the behavior contract.

## Goals / Non-Goals

**Goals:**
- Reconstruct the original hero/villain/location from a stored `Fight` record and run them through the existing fight-determination logic to get a fresh, independently randomized result.
- Keep the hero-vs-villain reconstruction logic in `rest-fights` (the service that already owns `winnerTeam`/`loserTeam`/team-name config), not duplicated in the UI.
- Reuse the existing fight-result UI instead of building a parallel "replay result" view.

**Non-Goals:**
- Changing the `Fight` Mongo schema or adding a hero/villain id or a "replayed-from" link — replay only needs the fields already stored.
- Calling out to `rest-heroes`/`rest-villains`/`grpc-locations` to re-validate or refresh hero/villain/location data before replaying — replay intentionally reuses the exact snapshot (name/level/powers/picture) stored on the original fight, even if the character or location has since changed or been removed upstream.
- Any way to replay a fight with the *original* fixed outcome (undo/redo) — replay always re-determines the winner.

## Decisions

### Replay is a new `rest-fights` endpoint, not client-side reconstruction
**Decision**: Add `POST /api/fights/{id}/replay` (operationId `replayFight`) to the contract-first OpenAPI spec. It loads the `Fight` with the given id, derives a `Hero` and `Villain` from its winner/loser fields (comparing `winnerTeam`/`loserTeam` against `fightConfig.hero().teamName()` / `fightConfig.villain().teamName()` to know which side was which), builds a `FightRequest` from that plus the stored `location`, and runs the existing `determineWinner` → `persistFight` pipeline — the same path `performFight` already uses. It returns `200` with the new `Fight` (mirroring `performFight`'s response shape), or `404` if no fight exists for the given id (mirroring `getFight`).

**Alternatives considered**:
- *Client reconstructs the `FightRequest` from fields already present in the fight-history row and calls the existing `POST /api/fights`.* Rejected: it works with zero backend changes, but it would duplicate the hero/villain team-name matching logic in JavaScript, and that logic would silently drift from the backend if `fight.hero.team-name`/`fight.villain.team-name` were ever reconfigured. Keeping it server-side matches where that config and the matching logic already live.
- *Store an explicit `heroName`/`villainName` (or ids) on `Fight` instead of inferring from team names.* Rejected as unnecessary schema change for this feature — `winnerTeam`/`loserTeam` already disambiguate hero vs. villain unambiguously as long as the two team names differ, which `FightConfig` already requires implicitly (they default to `heroes`/`villains` and nothing in the system treats them as interchangeable).

### Replay endpoint takes no request body
**Decision**: `POST /api/fights/{id}/replay` takes only the path `id`; no request body. All data needed (hero, villain, location) comes from the stored fight.

**Alternatives considered**: Accepting an optional body to override e.g. the location while keeping hero/villain. Rejected — out of scope per the ticket ("same hero, villain, and location"); can be added later as a separate capability if ever needed.

### UI: Replay button in `FightList`, result flows back through `Fight`
**Decision**: Add a "Replay" button per row in `FightList.js`. Clicking it calls a new `replayFight(id)` client in `fight-service.js` (`POST /api/fights/{id}/replay`), and the result is handed to the same state/display path `Fight.js` already uses to show a fight result (winner highlighting, narrate/generate-image actions), then `onFight()` is invoked as it is after a normal fight so the history list refreshes and shows the new entry. Exact prop/callback wiring between `App.js`, `Fight.js`, and `FightList.js` to pass a replay result "up and back down" is an implementation detail for `tasks.md`, not fixed here.

**Alternatives considered**: A separate, standalone "replay result" panel. Rejected — it would duplicate the winner-highlighting/narrate/generate-image UI that `Fight.js` already provides for no behavioral benefit.

## Risks / Trade-offs

- **Team-name inference breaks if `fight.hero.team-name` and `fight.villain.team-name` are ever configured to the same value, or changed between when a fight was recorded and when it's replayed.** → Out of scope to fix generically here; the two team names are already implicitly required to stay distinct for the existing winner/loser display logic to make sense, so replay relies on an invariant the system already depends on. If this ever becomes a real problem, consider storing an explicit hero/villain discriminator on `Fight` (a separate, larger change).
- **Replaying a fight whose hero/villain/location have since changed or been deleted upstream still "succeeds" with stale data**, since replay never calls `rest-heroes`/`rest-villains`/`grpc-locations`. → Accepted as correct per the ticket: replay reproduces the *recorded* matchup, not today's version of that hero/villain/location.
- **Adding a path-based sub-resource (`/api/fights/{id}/replay`) is a new contract-first OpenAPI operation**, which touches the generated resource interface. → Mitigated by following the exact same pattern already used for `performFight`/`getFight` in `openapi.yml`, so codegen and mapper wiring (`FightApiMapper`) follow existing conventions.

## Migration Plan

Additive change: a new OpenAPI operation, a new `FightService`/`FightResource` method, and new UI affordance. No existing endpoint, schema, or stored data changes shape. No data migration or backfill needed. Can be deployed and rolled back independently of other services (`rest-heroes`, `rest-villains`, `grpc-locations`, `rest-narration`, `event-statistics` are all untouched).
