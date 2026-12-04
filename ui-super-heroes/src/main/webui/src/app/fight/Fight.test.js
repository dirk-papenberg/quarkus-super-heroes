import React from "react"
import {fireEvent, render, screen} from "@testing-library/react"
import "@testing-library/jest-dom"
import Fight from "./Fight"
import {generateImage, getRandomFighters, getRandomLocation, narrateFight, startFight} from "../shared/api/fight-service"
import {act} from "react"

jest.mock("../shared/api/fight-service")

const fighters = {
  hero: {
    name: 'Fake hero',
    level: 1,
    picture: 'https://dummyimage.com/240x320/1e8fff/ffffff&text=Fake+Hero',
    powers: 'Fake hero powers'
  },
  villain: {
    name: 'Fake villain',
    level: 42,
    picture: 'https://dummyimage.com/240x320/b22222/ffffff&text=Fake+Villain',
    powers: 'Fake villain powers'
  }
}

const location = {
  name: "Gotham City",
  picture: 'https://dummyimage.com/240x320/b22222/ffffff&text=Gotham',
  description: "This is Gotham City"
}

const fight = {
  fightDate: "2023-10-24T21:34:47.617598Z",
  id: 200,
  loserLevel: 1,
  loserName: "Fake hero",
  loserPicture: "https://dummyimage.com/240x320/1e8fff/ffffff&text=Mock+Hero",
  loserPowers: "Being fake",
  loserTeam: "heroes",
  winnerLevel: 42,
  winnerName: "Fake villain",
  winnerPicture: "https://dummyimage.com/240x320/b22222/ffffff&text=Mock+Villain",
  winnerPowers: "Dissimulation",
  winnerTeam: "villains",
  location: location
}

const narration = "Ooh, it was a close fight but in the end the villain prevailed by sitting on the hero."

const narrationImage = {
  imageUrl: "https://dummyimage.com/240x320/1e8fff/ffffff&text=Fallback+Image"
}

describe("the fight visualisation", () => {

  describe("when the back end is missing", () => {

    beforeEach(() => {
      // Return undefined
      getRandomFighters.mockResolvedValue()
      getRandomLocation.mockResolvedValue()
    })

    afterAll(() => {
      jest.resetAllMocks()
    })

    it("renders a helpful message", async () => {
      await act(async () => {
        render(<Fight/>)
      })
      expect(screen.getByText(/back-end/i)).toBeInTheDocument()
    })
  })

  describe("when a back end is available", () => {
    const onFight = jest.fn()

    beforeEach(() => {
      getRandomFighters.mockResolvedValue(fighters)
      getRandomLocation.mockResolvedValue(location)
      startFight.mockResolvedValue(fight)
      narrateFight.mockResolvedValue(narration)
      generateImage.mockResolvedValue(narrationImage)
    })

    afterAll(() => {
      jest.resetAllMocks()
    })

    it("renders fighters", async () => {
      await act(async () => {
        render(<Fight onFight={onFight}/>)
      })

      expect(screen.getByText(fighters.hero.name)).toBeInTheDocument()
      expect(screen.getByText(fighters.villain.name)).toBeInTheDocument()
      expect(screen.getByText(/NEW FIGHTERS/i)).toBeInTheDocument()
      expect(screen.getByText(/NEW LOCATION/i)).toBeInTheDocument()
      expect(screen.queryByText(/NARRATE THE FIGHT/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/GENERATE NARRATION IMAGE/i)).not.toBeInTheDocument()
    })

    it("renders a fight button", async () => {
      await act(async () => {
        render(<Fight onFight={onFight}/>)
      })
      const button = screen.getByText(/FIGHT !/i)
      expect(button).toBeInTheDocument()
    })

    it("renders a get random location button", async() => {
      await act(async () => {
        render(<Fight onFight={onFight}/>)
      })
      const button = screen.getByText(/NEW LOCATION/i)
      expect(button).toBeInTheDocument()
    })

    it("renders winners when the fight button is clicked", async () => {
      await act(async () => {
        render(<Fight onFight={onFight}/>)
      })

      const nameCount = screen.getAllByText("Fake villain").length

      await act(async () => {
        fireEvent.click(screen.getByText(/FIGHT !/i))
      })
      expect(startFight).toHaveBeenLastCalledWith(fighters)
      expect(screen.getByText(/Winner is/i)).toBeInTheDocument()
      // The winner name is in a span by itself but there should be more occurrences of the name count
      expect(screen.getAllByText("Fake villain")).toHaveLength(nameCount + 1)
      expect(screen.queryByText(/NARRATE THE FIGHT/i)).toBeInTheDocument()
      expect(screen.queryByText(/GENERATE NARRATION IMAGE/i)).not.toBeInTheDocument()
    })

    it("renders location when the new location button is clicked", async () => {
      await act(async () => {
        render(<Fight onFight={onFight}/>)
      })

      await act(async() => {
        fireEvent.click(screen.getByText(/NEW LOCATION/i))
      })

      expect(screen.queryByTestId("location-name").innerHTML).toEqual(location.name + ": ")
      expect(screen.getByAltText("Location")).toHaveAttribute("src", location.picture)

      const locationDescs = screen.getAllByText(location.description)
      expect(locationDescs.length).toBeGreaterThan(0)

      locationDescs.forEach(locationDesc => expect(locationDesc).toBeInTheDocument())

      expect(screen.queryByText(/NARRATE THE FIGHT/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/GENERATE NARRATION IMAGE/i)).not.toBeInTheDocument()
    })

    it("renders narration when the narrate button is clicked", async () => {
      await act(async () => {
        render(<Fight onFight={onFight}/>)
      })

      await act(async () => {
        fireEvent.click(screen.getByText(/FIGHT !/i))
      })
      expect(screen.queryByText(narration)).not.toBeInTheDocument()
      expect(screen.queryByText(/GENERATE NARRATION IMAGE/i)).not.toBeInTheDocument()
      await act(async () => {
        fireEvent.click(screen.getByText(/Narrate/i))
      })
      expect(narrateFight).toHaveBeenLastCalledWith(fight)
      expect(screen.getByText(narration)).toBeInTheDocument()
      expect(screen.queryByText(/GENERATE NARRATION IMAGE/i)).toBeInTheDocument()
    })

    it("renders generated image when the generate image button is clicked", async () => {
      await act(async () => {
        render(<Fight onFight={onFight}/>)
      })

      await act(async () => {
        fireEvent.click(screen.getByText(/FIGHT !/i))
      })
      expect(screen.queryByText(narration)).not.toBeInTheDocument()
      expect(screen.queryByText(/GENERATE NARRATION IMAGE/i)).not.toBeInTheDocument()
      await act(async () => {
        fireEvent.click(screen.getByText(/Narrate/i))
      })
      expect(narrateFight).toHaveBeenLastCalledWith(fight)
      expect(screen.getByText(narration)).toBeInTheDocument()
      expect(screen.queryByText(/GENERATE NARRATION IMAGE/i)).toBeInTheDocument()

      await act(async () => {
        fireEvent.click(screen.getByText(/GENERATE NARRATION IMAGE/i))
      })
      expect(generateImage).toHaveBeenLastCalledWith(narration, fight.winnerPicture, fight.loserPicture)
    })

    describe("with a replayed fight", () => {
      const replayedFight = {
        fightDate: "2023-10-25T10:00:00.000000Z",
        id: 300,
        winnerName: "Replay villain",
        winnerLevel: 7,
        winnerPicture: "https://dummyimage.com/240x320/b22222/ffffff&text=Replay+Villain",
        winnerPowers: "Replaying",
        winnerTeam: "villains",
        loserName: "Replay hero",
        loserLevel: 5,
        loserPicture: "https://dummyimage.com/240x320/1e8fff/ffffff&text=Replay+Hero",
        loserPowers: "Being replayed",
        loserTeam: "heroes",
        location: {
          name: "Metropolis",
          picture: "https://dummyimage.com/240x320/b22222/ffffff&text=Metropolis",
          description: "This is Metropolis"
        }
      }

      it("shows the replayed hero, villain, location and winner", async () => {
        const {rerender} = render(<Fight onFight={onFight}/>)
        await act(async () => {})

        await act(async () => {
          rerender(<Fight onFight={onFight} replayedFight={replayedFight}/>)
        })

        expect(screen.getByRole("heading", {name: /Replay hero/})).toHaveClass("hero-name")
        expect(screen.getByRole("heading", {name: /Replay villain/})).toHaveClass("villain-name")
        expect(screen.getByTestId("hero-details-table")).toHaveTextContent("Being replayed")
        expect(screen.queryByTestId("location-name").innerHTML).toEqual("Metropolis: ")
        expect(screen.getByText(/Winner is/i)).toHaveTextContent("Winner is Replay villain!")
        expect(screen.getByText(/NARRATE THE FIGHT/i)).toBeInTheDocument()
        expect(screen.queryByText(/GENERATE NARRATION IMAGE/i)).not.toBeInTheDocument()
        expect(screen.queryByText(fighters.hero.name)).not.toBeInTheDocument()
      })

      it("clears a previous narration", async () => {
        const {rerender} = render(<Fight onFight={onFight}/>)
        await act(async () => {})

        await act(async () => {
          fireEvent.click(screen.getByText(/FIGHT !/i))
        })
        await act(async () => {
          fireEvent.click(screen.getByText(/Narrate/i))
        })
        expect(screen.getByText(narration)).toBeInTheDocument()

        await act(async () => {
          rerender(<Fight onFight={onFight} replayedFight={replayedFight}/>)
        })

        expect(screen.queryByText(narration)).not.toBeInTheDocument()
        expect(screen.getByText(/Winner is/i)).toHaveTextContent("Winner is Replay villain!")
      })

      it("narrates the replayed fight", async () => {
        render(<Fight onFight={onFight} replayedFight={replayedFight}/>)
        await act(async () => {})

        await act(async () => {
          fireEvent.click(screen.getByText(/Narrate/i))
        })

        expect(narrateFight).toHaveBeenLastCalledWith(replayedFight)
      })

      it("performs a regular fight with new fighters and location after a replay", async () => {
        const {rerender} = render(<Fight onFight={onFight}/>)
        await act(async () => {})

        await act(async () => {
          rerender(<Fight onFight={onFight} replayedFight={replayedFight}/>)
        })

        await act(async () => {
          fireEvent.click(screen.getByText(/NEW FIGHTERS/i))
        })
        await act(async () => {
          fireEvent.click(screen.getByText(/NEW LOCATION/i))
        })

        expect(screen.queryByText(/Winner is/i)).not.toBeInTheDocument()
        expect(screen.getByText(fighters.hero.name)).toBeInTheDocument()

        await act(async () => {
          fireEvent.click(screen.getByText(/FIGHT !/i))
        })

        expect(startFight).toHaveBeenLastCalledWith({...fighters, location})
        expect(screen.getByText(/Winner is/i)).toHaveTextContent("Winner is Fake villain!")
      })

      it("performs a fight with the replayed fighters when FIGHT is clicked directly", async () => {
        render(<Fight onFight={onFight} replayedFight={replayedFight}/>)
        await act(async () => {})

        await act(async () => {
          fireEvent.click(screen.getByText(/FIGHT !/i))
        })

        expect(startFight).toHaveBeenLastCalledWith({
          hero: {name: "Replay hero", level: 5, picture: replayedFight.loserPicture, powers: "Being replayed"},
          villain: {name: "Replay villain", level: 7, picture: replayedFight.winnerPicture, powers: "Replaying"},
          location: replayedFight.location
        })
      })
    })

     it("triggers the onFight callback", async () => {
      await act(async () => {
        render(<Fight onFight={onFight}/>)
      })

      await act(async () => {
        fireEvent.click(screen.getByText(/FIGHT !/i))
      })

      expect(onFight).toHaveBeenCalled()
    })
  })
})
