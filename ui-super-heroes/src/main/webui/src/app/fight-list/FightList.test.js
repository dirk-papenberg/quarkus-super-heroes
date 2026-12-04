import React from "react"
import {fireEvent, render, screen, within} from "@testing-library/react"
import "@testing-library/jest-dom"
import {FightList} from "./FightList"
import {act} from "react"

jest.mock("../shared/api/fight-service")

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
  location: {
    name: "Gotham City",
    picture: "https://dummyimage.com/240x320/1e8fff/ffffff&text=Gotham"
  }
}

describe("the fight list", () => {
  it("handles missing fights gracefully", async () => {
    await act(async () => {
      render(<FightList/>)
    })

    // We don't care too much if it renders headings or shows blank, we just want there not to be an error
  })

  it("renders no data rows when fights is an empty list", async () => {
    await act(async () => {
      render(<FightList fights={[]}/>)
    })

    const table = screen.getByRole("grid")
    const tbody = within(table).getAllByRole("rowgroup")[1]
    expect(within(tbody).queryAllByRole("row")).toHaveLength(0)
  })

  it("renders a table with column headings", async () => {
    await act(async () => {
      render(<FightList fights={[fight]}/>)
    })

    const table = screen.getByRole("grid")
    expect(table).toBeInTheDocument()

    const thead = within(table).getAllByRole('rowgroup')[0]
    const headRows = within(thead).getAllByRole("rowheader")
    const headCols = within(headRows[0]).getAllByRole("columnheader")

    expect(headCols).toHaveLength(6)
    expect(headCols[0]).toHaveTextContent("Id")
    expect(headCols[1]).toHaveTextContent("Fight Date")
    expect(headCols[2]).toHaveTextContent("Winner")
    expect(headCols[3]).toHaveTextContent("Loser")
    expect(headCols[4]).toHaveTextContent("Location")
    expect(headCols[5]).toHaveTextContent("Actions")
  })

  it("renders rows for the fights", async () => {
    await act(async () => {
      render(<FightList fights={[fight]}/>)
    })

    const table = screen.getByRole("grid")
    const tbody = within(table).getAllByRole('rowgroup')[1];
    const bodyRows = within(tbody).getAllByRole('row');
    const rowCols = within(bodyRows[0]).getAllByRole("cell")

    expect(rowCols).toHaveLength(6)
    expect(rowCols[0]).toHaveTextContent(fight.id)
    expect(rowCols[1]).toHaveTextContent(fight.fightDate)
    expect(rowCols[2]).toHaveTextContent(fight.winnerName)
    expect(rowCols[3]).toHaveTextContent(fight.loserName)
    expect(rowCols[4]).toHaveTextContent(fight.location.name)
    expect(screen.getByText(fight.location.name).closest("a")).toHaveAttribute("href", fight.location.picture)
    expect(within(rowCols[5]).getByRole("button", {name: `Replay fight ${fight.id}`})).toHaveTextContent("Replay")
  })

  it("renders a replay button on each row", async () => {
    const otherFight = {...fight, id: 201}

    await act(async () => {
      render(<FightList fights={[fight, otherFight]}/>)
    })

    expect(screen.getAllByRole("button", {name: /Replay fight/})).toHaveLength(2)
    expect(screen.getByRole("button", {name: "Replay fight 200"})).toBeInTheDocument()
    expect(screen.getByRole("button", {name: "Replay fight 201"})).toBeInTheDocument()
  })

  it("calls onReplay with the fight of the clicked row", async () => {
    const otherFight = {...fight, id: 201}
    const onReplay = jest.fn()

    await act(async () => {
      render(<FightList fights={[fight, otherFight]} onReplay={onReplay}/>)
    })

    await act(async () => {
      fireEvent.click(screen.getByRole("button", {name: "Replay fight 201"}))
    })

    expect(onReplay).toHaveBeenCalledTimes(1)
    expect(onReplay).toHaveBeenCalledWith(otherFight)
  })

  it("does not fail when clicking replay without an onReplay handler", async () => {
    await act(async () => {
      render(<FightList fights={[fight]}/>)
    })

    fireEvent.click(screen.getByRole("button", {name: "Replay fight 200"}))
  })
})
