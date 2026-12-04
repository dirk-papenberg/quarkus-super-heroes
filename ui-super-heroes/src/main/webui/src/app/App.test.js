import React from "react";
import {fireEvent, render, screen} from "@testing-library/react";
import App from "./App";
import "@testing-library/jest-dom";
import {act} from "react";
import {getFights, getRandomFighters, getRandomLocation, replayFight, startFight} from "./shared/api/fight-service";

jest.mock("./shared/api/fight-service")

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
  loserName: "Some hero",
  loserPicture: "https://dummyimage.com/240x320/1e8fff/ffffff&text=Mock+Hero",
  loserPowers: "Being fake",
  loserTeam: "heroes",
  winnerLevel: 42,
  winnerName: "Some villain",
  winnerPicture: "https://dummyimage.com/240x320/b22222/ffffff&text=Mock+Villain",
  winnerPowers: "Dissimulation",
  winnerTeam: "villains",
  location: location
}

describe("renders the elements", () => {
  beforeEach(() => {
    getRandomFighters.mockResolvedValue(fighters)
    getRandomLocation.mockResolvedValue(location)
    startFight.mockResolvedValue(fight)

    // To make the row-counting test work, we need the behavior of getFights to change on each call
    getFights.mockResolvedValueOnce([fight])
    getFights.mockResolvedValueOnce([{...fight, id: 201}, fight])
    getFights.mockResolvedValueOnce([{...fight, id: 202}, {...fight, id: 201}, fight])
  })

  afterAll(() => {
    jest.resetAllMocks()
  })

  it('renders a suitable title', async () => {
    await act(async () => {
      render(<App />);
    })

    expect(screen.getByText(/Super Heroes/i)).toBeInTheDocument();
  });

  it("refreshes the fight list on a fight", async () => {
    await act(async () => {
      render(<App/>)
    })

    const getFightCallCount = getFights.mock.calls.length
    await act(async () => {
      fireEvent.click(screen.getByText(/FIGHT !/i))
    })

    expect(getFights).toHaveBeenCalledTimes(getFightCallCount + 1)
    expect(getFights).toHaveBeenLastCalledWith({page: 0, size: 20})
  })

  it("renders a new fight row on a fight", async () => {
    await act(async () => {
      render(<App/>)
    })

    // Do a fight, to get all the fight output populated so we can count properly
    await act(async () => {
      fireEvent.click(screen.getByText(/FIGHT !/i))
    })

    const winners = screen.queryAllByText("Some villain")
    const winnerCount = winners.length
    await act(async () => {
      fireEvent.click(screen.getByText(/FIGHT !/i))
    })

    // There should be an extra row, which means an extra occurrence of the villain name
    const newWinners = screen.queryAllByText("Some villain")
    expect(newWinners).toHaveLength(winnerCount + 1)
  })
})

describe("fight list pagination", () => {
  beforeEach(() => {
    getRandomFighters.mockResolvedValue(fighters)
    getRandomLocation.mockResolvedValue(location)
    startFight.mockResolvedValue(fight)
    getFights.mockReset()
  })

  afterAll(() => {
    jest.resetAllMocks()
  })

  it("requests the first page of 20 fights on load", async () => {
    getFights.mockResolvedValue([fight])
    await act(async () => {
      render(<App/>)
    })
    expect(getFights).toHaveBeenCalledWith({page: 0, size: 20})
  })

  it("enables Next when the page is full and loads the next page on click", async () => {
    const page0 = Array.from({length: 20}, (_, i) => ({...fight, id: 300 + i}))
    const page1 = [{...fight, id: 401}]
    getFights.mockResolvedValueOnce(page0).mockResolvedValueOnce(page1)

    await act(async () => {
      render(<App/>)
    })

    const next = screen.getByRole("button", {name: /next page of fights/i})
    expect(next).not.toBeDisabled()

    await act(async () => {
      fireEvent.click(next)
    })

    expect(getFights).toHaveBeenLastCalledWith({page: 1, size: 20})
    expect(screen.getByText("401")).toBeInTheDocument()
  })

  it("disables Next when fewer than 20 fights are returned", async () => {
    getFights.mockResolvedValue([fight, {...fight, id: 201}])

    await act(async () => {
      render(<App/>)
    })

    expect(screen.getByRole("button", {name: /next page of fights/i})).toBeDisabled()
  })
})

describe("replaying a fight from the history", () => {
  const replayedFight = {
    ...fight,
    id: 500,
    fightDate: "2023-10-25T10:00:00.000000Z",
    winnerName: "Some hero",
    winnerLevel: 1,
    winnerPicture: fight.loserPicture,
    winnerPowers: fight.loserPowers,
    winnerTeam: "heroes",
    loserName: "Some villain",
    loserLevel: 42,
    loserPicture: fight.winnerPicture,
    loserPowers: fight.winnerPowers,
    loserTeam: "villains"
  }

  beforeEach(() => {
    getRandomFighters.mockResolvedValue(fighters)
    getRandomLocation.mockResolvedValue({...location, name: "Random place"})
    startFight.mockResolvedValue(fight)
    replayFight.mockReset()
    getFights.mockReset()
  })

  afterAll(() => {
    jest.resetAllMocks()
  })

  it("shows the replayed fight in the arena and reloads the first page of the history", async () => {
    replayFight.mockResolvedValue(replayedFight)
    getFights.mockResolvedValueOnce([fight]).mockResolvedValueOnce([replayedFight, fight])

    await act(async () => {
      render(<App/>)
    })

    expect(screen.getByText("Fake hero")).toBeInTheDocument()
    const getFightCallCount = getFights.mock.calls.length

    await act(async () => {
      fireEvent.click(screen.getByRole("button", {name: "Replay fight 200"}))
    })

    expect(replayFight).toHaveBeenCalledWith(200)
    expect(screen.queryByText("Fake hero")).not.toBeInTheDocument()
    expect(screen.getByRole("heading", {name: /Some hero/})).toHaveClass("hero-name")
    expect(screen.getByRole("heading", {name: /Some villain/})).toHaveClass("villain-name")
    expect(screen.getByTestId("location-name").innerHTML).toEqual("Gotham City: ")
    expect(screen.getByText(/Winner is/i)).toHaveTextContent("Winner is Some hero!")
    expect(screen.getByText(/NARRATE THE FIGHT/i)).toBeInTheDocument()

    expect(getFights).toHaveBeenCalledTimes(getFightCallCount + 1)
    expect(getFights).toHaveBeenLastCalledWith({page: 0, size: 20})
    expect(screen.getByRole("button", {name: "Replay fight 500"})).toBeInTheDocument()
  })

  it("goes back to the first page of the history after a replay from another page", async () => {
    const page0 = Array.from({length: 20}, (_, i) => ({...fight, id: 300 + i}))
    const page1 = [{...fight, id: 401}]
    replayFight.mockResolvedValue(replayedFight)
    getFights.mockResolvedValueOnce(page0).mockResolvedValueOnce(page1).mockResolvedValueOnce([replayedFight, ...page0.slice(0, 19)])

    await act(async () => {
      render(<App/>)
    })
    await act(async () => {
      fireEvent.click(screen.getByRole("button", {name: /next page of fights/i}))
    })
    await act(async () => {
      fireEvent.click(screen.getByRole("button", {name: "Replay fight 401"}))
    })

    expect(replayFight).toHaveBeenCalledWith(401)
    expect(getFights).toHaveBeenLastCalledWith({page: 0, size: 20})
    expect(screen.getByText("Page 1")).toBeInTheDocument()
  })

  it("keeps the arena unchanged when the replay fails", async () => {
    jest.spyOn(console, 'error').mockImplementation(() => null)
    replayFight.mockRejectedValue(new Error("Request failed with status code 404"))
    getFights.mockResolvedValue([fight])

    await act(async () => {
      render(<App/>)
    })
    await act(async () => {
      fireEvent.click(screen.getByRole("button", {name: "Replay fight 200"}))
    })

    expect(screen.getByText("Fake hero")).toBeInTheDocument()
    expect(screen.queryByText(/Winner is/i)).not.toBeInTheDocument()
    expect(console.error).toHaveBeenCalled()
    console.error.mockRestore()
  })
})
