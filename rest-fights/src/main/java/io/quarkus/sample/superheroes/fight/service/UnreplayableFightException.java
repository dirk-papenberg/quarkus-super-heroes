package io.quarkus.sample.superheroes.fight.service;

/**
 * Signals that a stored fight cannot be replayed because its winner and loser teams
 * do not identify one hero and one villain under the currently configured team names.
 */
public class UnreplayableFightException extends RuntimeException {
  public UnreplayableFightException(String message) {
    super(message);
  }
}
