import { expect, test } from "bun:test"
import { PcbTraceLinter } from "../lib/srj"
import { makeSrj, wire } from "./fixtures/make-srj"

test("lints reverse-traversed and inner-layer via connections across physical via spans", () => {
  const throughVia = {
    route_type: "via" as const,
    x: 2,
    y: 1,
    from_layer: "top",
    to_layer: "bottom",
  }

  const reverseSolver = new PcbTraceLinter({
    input: makeSrj([wire(0, 0, "bottom"), throughVia, wire(4, 2, "top")]),
  })
  reverseSolver.solve()
  expect(
    reverseSolver.getOutput().map((issue) => [issue.segmentIndex, issue.layer]),
  ).toEqual([
    [0, "bottom"],
    [1, "top"],
  ])

  const fourLayerSrj = {
    ...makeSrj([wire(0, 0, "inner1"), throughVia, wire(4, 2, "bottom")]),
    layerCount: 4,
  }
  const innerTapSolver = new PcbTraceLinter({ input: fourLayerSrj })
  innerTapSolver.solve()
  expect(
    innerTapSolver
      .getOutput()
      .map((issue) => [issue.segmentIndex, issue.layer]),
  ).toEqual([
    [0, "inner1"],
    [1, "bottom"],
  ])

  const blindViaSrj = {
    ...makeSrj([
      wire(0, 0, "inner1"),
      {
        route_type: "via" as const,
        x: 2,
        y: 1,
        from_layer: "top",
        to_layer: "inner1",
      },
      wire(4, 2, "bottom"),
    ]),
    layerCount: 4,
  }
  const blindViaSolver = new PcbTraceLinter({ input: blindViaSrj })
  blindViaSolver.solve()
  expect(
    blindViaSolver
      .getOutput()
      .map((issue) => [issue.segmentIndex, issue.layer]),
  ).toEqual([[0, "inner1"]])
})
