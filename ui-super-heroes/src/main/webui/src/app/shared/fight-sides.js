const HEROES_TEAM = "heroes"

const isHeroesTeam = team => (typeof team === "string") && (team.toLowerCase() === HEROES_TEAM)

const toFighter = (name, level, picture, powers) => ({name, level, picture, powers})

/**
 * Splits a recorded fight into its hero and villain.
 * <p>
 *   The side whose team is "heroes" (case-insensitive, the rest-fights default team name) is the hero.
 *   If neither side is on that team, the winner is treated as the hero.
 *   This only decides on which side of the arena a fighter is drawn, never the fight result.
 * </p>
 *
 * @param fight A fight as returned by the fights API
 * @returns {{hero: {name, level, picture, powers}, villain: {name, level, picture, powers}}}
 */
export function splitFighters(fight) {
  const winner = toFighter(fight.winnerName, fight.winnerLevel, fight.winnerPicture, fight.winnerPowers)
  const loser = toFighter(fight.loserName, fight.loserLevel, fight.loserPicture, fight.loserPowers)

  if (isHeroesTeam(fight.loserTeam) && !isHeroesTeam(fight.winnerTeam)) {
    return {hero: loser, villain: winner}
  }

  return {hero: winner, villain: loser}
}
