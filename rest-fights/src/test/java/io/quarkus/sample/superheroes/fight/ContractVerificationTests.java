package io.quarkus.sample.superheroes.fight;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import io.quarkus.vertx.http.HttpServer;

import org.bson.types.ObjectId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.TestTemplate;
import org.junit.jupiter.api.extension.ExtendWith;

import io.quarkus.mongodb.panache.reactive.ReactivePanacheQuery;
import io.quarkus.panache.common.Page;
import io.quarkus.panache.common.Sort;
import io.quarkus.panache.mock.PanacheMock;
import io.quarkus.test.junit.QuarkusTest;

import au.com.dius.pact.provider.junit5.HttpTestTarget;
import au.com.dius.pact.provider.junit5.PactVerificationContext;
import au.com.dius.pact.provider.junit5.PactVerificationInvocationContextProvider;
import au.com.dius.pact.provider.junitsupport.Provider;
import au.com.dius.pact.provider.junitsupport.State;
import au.com.dius.pact.provider.junitsupport.loader.PactBrokerConsumerVersionSelectors;
import au.com.dius.pact.provider.junitsupport.loader.PactFolder;
import au.com.dius.pact.provider.junitsupport.loader.SelectorBuilder;
import io.smallrye.mutiny.Uni;

@QuarkusTest
@Provider("rest-fights")
@PactFolder("pacts")
// You could comment out the @PactFolder annotation
// if you'd like to use a Pact broker. You'd also un-comment the following 2 annotations
//@PactBroker(url = "https://quarkus-super-heroes.pactflow.io")
//@EnabledIfSystemProperty(named = "pactbroker.auth.token", matches = ".+", disabledReason = "pactbroker.auth.token system property not set")
public class ContractVerificationTests {
  private static final String NO_FIGHTS_FOUND_STATE = "No fights exist";
  private static final String FIGHT_EXISTS_STATE = "A fight exists";
  private static final String EXISTING_FIGHT_ID = "653bea9d188984908cd12429";

  @TestTemplate
  @ExtendWith(PactVerificationInvocationContextProvider.class)
  void pactVerificationTestTemplate(PactVerificationContext context) {
    context.verifyInteraction();
  }

  @BeforeEach
  void beforeEach(PactVerificationContext context, HttpServer httpServer) {
    context.setTarget(new HttpTestTarget("localhost", httpServer.getPort()));

    // Have to do this here because the CDI context doesn't seem to be available
    // in the @State method below
    var isNoFightsFoundState = hasProviderState(context, NO_FIGHTS_FOUND_STATE);

    if (isNoFightsFoundState) {
      PanacheMock.mock(Fight.class);

      when(Fight.listAll())
        .thenReturn(Uni.createFrom().item(List.of()));

      @SuppressWarnings({"unchecked", "rawtypes"})
      ReactivePanacheQuery pagedQuery = mock(ReactivePanacheQuery.class);
      when(pagedQuery.page(any(Page.class))).thenReturn(pagedQuery);
      when(pagedQuery.list()).thenReturn(Uni.createFrom().item(List.of()));
      when(Fight.findAll(any(Sort.class))).thenReturn(pagedQuery);
    }

    if (hasProviderState(context, FIGHT_EXISTS_STATE)) {
      Fight.persistOrUpdate(createExistingFight())
        .await().atMost(Duration.ofSeconds(10));
    }
  }

  private static boolean hasProviderState(PactVerificationContext context, String stateName) {
    return Optional.ofNullable(context.getInteraction().getProviderStates())
      .orElseGet(List::of)
      .stream()
      .anyMatch(state -> stateName.equals(state.getName()));
  }

  private static Fight createExistingFight() {
    var fight = new Fight();
    fight.id = new ObjectId(EXISTING_FIGHT_ID);
    fight.fightDate = Instant.parse("2075-10-27T16:51:41.787Z");
    fight.winnerName = "Super Baguette";
    fight.winnerLevel = 42;
    fight.winnerPowers = "eats baguette really quickly";
    fight.winnerPicture = "https://somewhere.com/super_baguette.png";
    fight.winnerTeam = "heroes";
    fight.loserName = "Super Chocolatine";
    fight.loserLevel = 15;
    fight.loserPowers = "does not eat pain au chocolat";
    fight.loserPicture = "https://somewhere.com/super_chocolatine.png";
    fight.loserTeam = "villains";
    fight.location = new FightLocation(
      "Gotham City",
      "An American city rife with corruption and crime, the home of its iconic protector Batman.",
      "https://somewhere.com/gotham_city.png"
    );

    return fight;
  }

  @PactBrokerConsumerVersionSelectors
  public static SelectorBuilder consumerVersionSelectors() {
    return new SelectorBuilder()
      .branch(System.getProperty("pactbroker.consumer.branch", "main"));
  }

  @State(NO_FIGHTS_FOUND_STATE)
  public void clearData() {
    // Already handled in beforeEach
  }

  @State(FIGHT_EXISTS_STATE)
  public void fightExists() {
    // Already handled in beforeEach
  }
}
