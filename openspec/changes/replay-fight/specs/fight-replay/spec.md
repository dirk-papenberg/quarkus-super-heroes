# Spec Delta

## Purpose

Lets users rerun a previously recorded fight with the same hero, villain and location, producing a new and independently determined battle result.

## ADDED Requirements

### Requirement: Replay a recorded fight via the API
The fights service SHALL accept `POST /api/fights/{id}/replay` without a request body and, when a fight with that id exists, perform a new fight between the same hero, villain and location and return the new fight with status `200`.

#### Scenario: Replay an existing fight
- **GIVEN** a recorded fight with id `F1` between hero "Luke Skywalker" and villain "Darth Vader" at location "Gotham City"
- **WHEN** a client sends `POST /api/fights/F1/replay`
- **THEN** the response status is `200`
- **AND** the body is a fight whose id differs from `F1`
- **AND** its winner and loser are "Luke Skywalker" and "Darth Vader" in some order
- **AND** its location is "Gotham City"
- **AND** its fight date is the time of the replay, not the original fight date

### Requirement: Replay uses the fighters as recorded in the original fight
A replay SHALL use the name, level, powers and picture of the hero and villain and the name, description and picture of the location exactly as stored in the original fight, regardless of their current data in the heroes, villains or locations services.

#### Scenario: Fighter stats come from the original fight
- **GIVEN** a recorded fight in which the hero had level 10 and the villain level 3
- **WHEN** the fight is replayed
- **THEN** the replayed fight reports level 10 for the hero and level 3 for the villain

#### Scenario: Replay works when other services are unavailable
- **GIVEN** a recorded fight and the heroes, villains and locations services are unreachable
- **WHEN** the fight is replayed
- **THEN** the replay succeeds with the hero, villain and location of the original fight

### Requirement: Replay keeps hero and villain sides
A replay SHALL keep the hero on the heroes team and the villain on the villains team, regardless of which side won the original fight, so the winner's and loser's teams in the result match the fighter who won and lost.

#### Scenario: Original fight won by the villain
- **GIVEN** a recorded fight won by villain "Darth Vader" over hero "Luke Skywalker"
- **WHEN** the fight is replayed and the hero wins
- **THEN** the winner is "Luke Skywalker" with the heroes team name
- **AND** the loser is "Darth Vader" with the villains team name

### Requirement: Replay result is determined anew
The winner of a replay SHALL be determined by the same fight rules as a newly requested fight, independently of the original fight's outcome.

#### Scenario: Outcome may differ from the original
- **GIVEN** a recorded fight won by the hero
- **WHEN** the fight is replayed several times
- **THEN** each replay's winner is decided by the fight rules and may be the villain

### Requirement: Replay is recorded as a normal new fight
A replayed fight SHALL be stored and published to the fight event stream like any other new fight, and SHALL NOT carry any reference to the fight it was replayed from. The original fight SHALL remain unchanged.

#### Scenario: Replay appears in the fight history
- **WHEN** a fight is replayed
- **THEN** the new fight is returned first by `GET /api/fights?page=0`
- **AND** `GET /api/fights/{originalId}` still returns the original fight unchanged

#### Scenario: Replay is published as a fight event
- **WHEN** a fight is replayed
- **THEN** a fight event for the new fight is published, in the same format as for any other fight

### Requirement: Replay of an unknown fight is rejected
The fights service SHALL respond with status `404` and SHALL NOT create a fight when `POST /api/fights/{id}/replay` is called with an id that matches no recorded fight or is not a valid fight id.

#### Scenario: Fight does not exist
- **WHEN** a client sends `POST /api/fights/{id}/replay` for an id with no recorded fight
- **THEN** the response status is `404`
- **AND** no new fight is stored or published

#### Scenario: Malformed fight id
- **WHEN** a client sends `POST /api/fights/not-an-id/replay`
- **THEN** the response status is `404`

### Requirement: Replay of a fight with unrecognizable sides is rejected
The fights service SHALL respond with status `409` and SHALL NOT create a fight when the recorded fight's winner and loser teams do not identify one hero and one villain under the currently configured team names.

#### Scenario: Team names changed since the fight was recorded
- **GIVEN** a recorded fight whose winner team and loser team match neither the configured heroes team name nor the configured villains team name
- **WHEN** a client sends `POST /api/fights/{id}/replay` for that fight
- **THEN** the response status is `409`
- **AND** no new fight is stored or published

### Requirement: Replay from the fight history in the UI
The UI SHALL show a "Replay" action on each fight in the fight history. Activating it SHALL replay that fight and show the result in the fight arena.

#### Scenario: User replays a fight from the history
- **GIVEN** the fight history lists a fight between hero "Luke Skywalker" and villain "Darth Vader" at "Gotham City"
- **WHEN** the user clicks "Replay" on that row
- **THEN** the arena shows "Luke Skywalker" as hero, "Darth Vader" as villain and "Gotham City" as location
- **AND** the arena shows the winner of the new fight, with the narrate action available
- **AND** the fight history is refreshed and shows the new fight first

#### Scenario: Arena continues normally after a replay
- **GIVEN** the arena shows a replayed fight
- **WHEN** the user clicks "NEW FIGHTERS" or "NEW LOCATION" and then "FIGHT !"
- **THEN** a regular fight with the selected fighters and location is performed
