# Spec Delta

## Purpose

Lets users replay a previously recorded fight's matchup (same hero, villain and location) to get a new, independently determined fight result, from the fights API and from the UI fight history.

## ADDED Requirements

### Requirement: Replay a recorded fight by id
The fights service SHALL expose `POST /api/fights/{id}/replay`. For an existing fight, it SHALL perform a new fight between the same hero and villain at the same location and respond with `200`. The body SHALL contain the new fight and the replayed fighters, identifying which one is the hero and which one the villain.

#### Scenario: Replay an existing fight
- **GIVEN** a recorded fight with id `X` between hero "Luke Skywalker" and villain "Darth Vader" at location "Gotham City"
- **WHEN** a client sends `POST /api/fights/X/replay`
- **THEN** the response status is `200`
- **AND** the body's fight has "Luke Skywalker" and "Darth Vader" as winner and loser (in either order) and "Gotham City" as location
- **AND** the body's fighters list "Luke Skywalker" as hero and "Darth Vader" as villain

### Requirement: Replay produces an independent new fight
A replay SHALL produce a new fight with its own id and the current fight date, with the winner determined by the same rules as a regular fight, independently of the original outcome. The original fight SHALL remain unchanged.

#### Scenario: New identity and date
- **GIVEN** a recorded fight with id `X`
- **WHEN** the fight is replayed
- **THEN** the returned fight has an id different from `X` and a fight date not earlier than the time of the replay request
- **AND** `GET /api/fights/X` still returns the original fight unchanged

#### Scenario: Outcome is determined afresh
- **GIVEN** a recorded fight that the hero won
- **WHEN** the fight is replayed and the winner rules select the villain
- **THEN** the returned fight has the villain as winner and the hero as loser

### Requirement: Replay uses the recorded fighter snapshot
A replay SHALL use the hero's and villain's name, level, powers and picture, and the location's name, description and picture, exactly as recorded in the original fight. It SHALL NOT fetch current fighter or location data from other services.

#### Scenario: Fighter attributes come from the recorded fight
- **GIVEN** a recorded fight in which the hero had level 10 and the villain level 3
- **AND** the hero's level has since changed in the heroes service
- **WHEN** the fight is replayed
- **THEN** the new fight records the hero with level 10 and the villain with level 3

### Requirement: Replayed fights are recorded like regular fights
A replayed fight SHALL be persisted and published as a fight event in the same way and format as a regular fight. It SHALL NOT carry a reference to the original fight.

#### Scenario: Replay appears in history and events
- **WHEN** a fight is replayed
- **THEN** the new fight is returned by `GET /api/fights` and `GET /api/fights/{newId}`
- **AND** one fight event for the new fight is published in the existing fight event format

### Requirement: Replay of an unknown fight is rejected
The fights service SHALL respond with `404` and SHALL NOT perform, persist or publish a fight when no fight exists for the given id.

#### Scenario: Unknown fight id
- **GIVEN** no fight with id `unknown` exists
- **WHEN** a client sends `POST /api/fights/unknown/replay`
- **THEN** the response status is `404`
- **AND** no new fight is persisted or published

### Requirement: Replay of a fight with unmappable teams is rejected
When the recorded fight's winner and loser teams do not match the configured hero team and villain team names, the fights service SHALL respond with `409` and SHALL NOT perform, persist or publish a fight.

#### Scenario: Team names no longer match configuration
- **GIVEN** a recorded fight whose winner team is "Avengers" and loser team is "Villains" while the configured hero team name is "Heroes"
- **WHEN** a client sends a replay request for that fight
- **THEN** the response status is `409`
- **AND** no new fight is persisted or published

### Requirement: Replay from the UI fight history
The UI SHALL show a "Replay" button on each row of the recent fights table. Activating it SHALL replay that fight, show the replayed hero, villain, location and new winner in the fight panel, and refresh the recent fights list.

#### Scenario: User replays a fight from the list
- **GIVEN** the recent fights table lists a fight between "Luke Skywalker" and "Darth Vader" at "Gotham City"
- **WHEN** the user clicks that row's "Replay" button
- **THEN** the fight panel shows "Luke Skywalker" as hero, "Darth Vader" as villain, "Gotham City" as location and the winner of the new fight
- **AND** the recent fights list is reloaded and includes the new fight

#### Scenario: Replay fails
- **WHEN** the user clicks "Replay" and the replay request fails
- **THEN** the fight panel keeps its previous fighters, location and result
