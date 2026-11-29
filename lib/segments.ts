import type { Point, SimpleRouteJson } from "./types"

export interface TraceSegment {
  traceIndex: number
  segmentIndex: number
  endRouteIndex: number
  pcb_trace_id: string
  connectionName?: string
  layer: string
  width: number
  start: Point
  end: Point
}

/** Via-adjacent wires count; vertical layer changes and through-obstacle jumps do not. */
export function* getTraceSegments(
  srj: SimpleRouteJson,
): Generator<TraceSegment> {
  const stack = ["top"]
  for (let layerIdx = 1; layerIdx <= srj.layerCount - 2; layerIdx++) {
    stack.push(`inner${layerIdx}`)
  }
  if (srj.layerCount > 1) stack.push("bottom")
  for (const [traceIndex, trace] of (srj.traces ?? []).entries()) {
    for (let i = 0; i < trace.route.length - 1; i++) {
      const a = trace.route[i]
      const b = trace.route[i + 1]
      if (!a || !b) continue
      let layer: string
      let width: number
      if (a.route_type === "wire" && b.route_type === "wire") {
        if (a.layer !== b.layer) continue
        layer = a.layer
        width = a.width
      } else if (a.route_type === "wire" && b.route_type === "via") {
        const fromIdx = stack.indexOf(b.from_layer)
        const toIdx = stack.indexOf(b.to_layer)
        const wireIdx = stack.indexOf(a.layer)
        const connectsVia =
          fromIdx >= 0 && toIdx >= 0 && wireIdx >= 0
            ? wireIdx >= Math.min(fromIdx, toIdx) &&
              wireIdx <= Math.max(fromIdx, toIdx)
            : b.from_layer === a.layer || b.to_layer === a.layer
        if (!connectsVia) continue
        layer = a.layer
        width = a.width
      } else if (a.route_type === "via" && b.route_type === "wire") {
        const fromIdx = stack.indexOf(a.from_layer)
        const toIdx = stack.indexOf(a.to_layer)
        const wireIdx = stack.indexOf(b.layer)
        const connectsVia =
          fromIdx >= 0 && toIdx >= 0 && wireIdx >= 0
            ? wireIdx >= Math.min(fromIdx, toIdx) &&
              wireIdx <= Math.max(fromIdx, toIdx)
            : a.from_layer === b.layer || a.to_layer === b.layer
        if (!connectsVia) continue
        layer = b.layer
        width = b.width
      } else {
        continue
      }
      yield {
        traceIndex,
        segmentIndex: i,
        endRouteIndex: i + 1,
        pcb_trace_id: trace.pcb_trace_id,
        connectionName: trace.connection_name,
        layer,
        width,
        start: { x: a.x, y: a.y },
        end: { x: b.x, y: b.y },
      }
    }
  }
}
