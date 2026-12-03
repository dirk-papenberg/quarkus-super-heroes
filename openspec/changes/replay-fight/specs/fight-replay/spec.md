# Spec Delta

## Purpose

Lets a user re-run a previously recorded fight's exact matchup (same hero, same villain, same location) to see a freshly determined outcome, without having to manually reconstruct that matchup.

## ADDED Requirements

### Requirement: Replay Fight By Id
The system SHALL allow replaying any previously recorded fight by its identifier, producing a new fight record that uses the same hero, villain, and location as the original fight, with the outcome newly and independently determined.

#### Scenario: Successful replay
- **WHEN** a client requests a replay of an existing fight's id
- **THEN** the system creates and persists a new fight record using the same hero, villain, and location as the original fight
- **AND** returns the new fight record, including its own id and fight date

#### Scenario: Replay outcome is independently determined
- **WHEN** a fight is replayed
- **THEN** the system determines the replay's winner using the same outcome rules applied to a freshly initiated fight, not a copy of the original fight's result
- **AND** the replay's winner is allowed to differ from the original fight's winner

### Requirement: Replay Of Missing Fight Is Rejected
The system SHALL reject a replay request for a fight id that has no matching fight record, and SHALL NOT create a new fight record in that case.

#### Scenario: Replay with unknown id
- **WHEN** a client requests a replay for a fight id that does not match any existing fight record
- **THEN** the system responds with a not-found error
- **AND** no new fight record is created

### Requirement: Replays Are Recorded As New History Entries
Replaying a fight SHALL add a new, independent entry to fight history rather than modifying the original fight record, so the same original fight can be replayed any number of times.

#### Scenario: Original fight unchanged after replay
- **WHEN** a fight is replayed
- **THEN** the original fight record's stored winner, loser, and fight date remain unchanged
- **AND** the new fight appears as a separate, additional entry in fight history

#### Scenario: Same fight replayed multiple times
- **WHEN** a user replays the same original fight more than once
- **THEN** each replay produces its own distinct new fight record

### Requirement: Fight History Offers Replay
The system SHALL let a user trigger a replay directly from an entry in the fight history, without manually re-selecting the hero, villain, and location.

#### Scenario: Replay from fight history
- **WHEN** a user selects the replay action on a fight history entry
- **THEN** the system requests a replay of that entry's fight id
- **AND** displays the resulting new fight as the current fight result
