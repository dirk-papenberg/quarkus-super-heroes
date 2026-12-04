package io.quarkus.sample.superheroes.fight.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import java.time.Instant;

import org.bson.types.ObjectId;
import org.junit.jupiter.api.Test;

import io.quarkus.sample.superheroes.fight.Fight;
import io.quarkus.sample.superheroes.fight.FightLocation;
import io.quarkus.sample.superheroes.fight.FightRequest;
import io.quarkus.sample.superheroes.fight.client.Hero;
import io.quarkus.sample.superheroes.fight.client.Villain;

/**
 * Unit tests for {@link FightService#toFightRequest(Fight, String, String)}
 */
class FightReplayRequestTests {
  private static final String HEROES = "heroes";
  private static final String VILLAINS = "villains";
  private static final Hero HERO = new Hero("Luke Skywalker", 10, "luke.png", "Uses light sabre, The force");
  private static final Villain VILLAIN = new Villain("Darth Vader", 3, "vader.png", "Uses light sabre, dark side of the force");
  private static final FightLocation LOCATION = new FightLocation("Gotham City", "A city rife with crime", "gotham.png");
  private static final FightRequest EXPECTED_REQUEST = new FightRequest(HERO, VILLAIN, LOCATION);

  @Test
  void heroWonFight() {
    var fight = createFight(HEROES, VILLAINS);
    fight.winnerName = HERO.name();
    fight.winnerLevel = HERO.level();
    fight.winnerPicture = HERO.picture();
    fight.winnerPowers = HERO.powers();
    fight.loserName = VILLAIN.name();
    fight.loserLevel = VILLAIN.level();
    fight.loserPicture = VILLAIN.picture();
    fight.loserPowers = VILLAIN.powers();

    assertThat(FightService.toFightRequest(fight, HEROES, VILLAINS))
      .isEqualTo(EXPECTED_REQUEST);
  }

  @Test
  void villainWonFight() {
    var fight = createFight(VILLAINS, HEROES);
    fight.winnerName = VILLAIN.name();
    fight.winnerLevel = VILLAIN.level();
    fight.winnerPicture = VILLAIN.picture();
    fight.winnerPowers = VILLAIN.powers();
    fight.loserName = HERO.name();
    fight.loserLevel = HERO.level();
    fight.loserPicture = HERO.picture();
    fight.loserPowers = HERO.powers();

    assertThat(FightService.toFightRequest(fight, HEROES, VILLAINS))
      .isEqualTo(EXPECTED_REQUEST);
  }

  @Test
  void unrecognizableTeams() {
    var fight = createFight("Heroes of old", "Villains of old");
    fight.winnerName = HERO.name();
    fight.loserName = VILLAIN.name();

    assertThatExceptionOfType(UnreplayableFightException.class)
      .isThrownBy(() -> FightService.toFightRequest(fight, HEROES, VILLAINS))
      .withMessageContaining("Heroes of old");
  }

  @Test
  void bothSidesOnSameTeam() {
    var fight = createFight(HEROES, HEROES);

    assertThatExceptionOfType(UnreplayableFightException.class)
      .isThrownBy(() -> FightService.toFightRequest(fight, HEROES, VILLAINS));
  }

  private static Fight createFight(String winnerTeam, String loserTeam) {
    var fight = new Fight();
    fight.id = new ObjectId();
    fight.fightDate = Instant.now();
    fight.winnerLevel = 1;
    fight.loserLevel = 1;
    fight.winnerTeam = winnerTeam;
    fight.loserTeam = loserTeam;
    fight.location = LOCATION;
    return fight;
  }
}
