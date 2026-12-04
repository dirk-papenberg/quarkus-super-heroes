import {splitFighters} from "./fight-sides"

const heroSide = {name: "Luke Skywalker", level: 10, picture: "https://luke.png", powers: "The force"}
const villainSide = {name: "Darth Vader", level: 3, picture: "https://vader.png", powers: "Dark side of the force"}

const fightWith = (winner, winnerTeam, loser, loserTeam) => ({
  id: "f1",
  winnerName: winner.name,
  winnerLevel: winner.level,
  winnerPicture: winner.picture,
  winnerPowers: winner.powers,
  winnerTeam,
  loserName: loser.name,
  loserLevel: loser.level,
  loserPicture: loser.picture,
  loserPowers: loser.powers,
  loserTeam,
})

describe("splitting a fight into hero and villain", () => {
  it("treats the winner as hero when the heroes team won", () => {
    expect(splitFighters(fightWith(heroSide, "heroes", villainSide, "villains")))
      .toStrictEqual({hero: heroSide, villain: villainSide})
  })

  it("treats the loser as hero when the villains team won", () => {
    expect(splitFighters(fightWith(villainSide, "villains", heroSide, "heroes")))
      .toStrictEqual({hero: heroSide, villain: villainSide})
  })

  it("matches the heroes team case-insensitively", () => {
    expect(splitFighters(fightWith(villainSide, "Villains", heroSide, "Heroes")))
      .toStrictEqual({hero: heroSide, villain: villainSide})
  })

  it("falls back to the winner as hero when no side is on the heroes team", () => {
    expect(splitFighters(fightWith(villainSide, "bad guys", heroSide, "good guys")))
      .toStrictEqual({hero: villainSide, villain: heroSide})
  })
})
