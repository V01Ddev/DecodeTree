// Tiny combinational logic simulator + drawing model.

export type Bit = 0 | 1
export type Values = Record<string, Bit>
export type GateKind = 'NOT' | 'AND' | 'OR' | 'NOR' | 'BUF' | ConstKind
/** Constant sources: no inputs, output fixed at 0 or 1. */
export type ConstKind = 'ZERO' | 'ONE'

/** A logic gate in the netlist. Signals are plain string names. */
export interface Gate {
  kind: GateKind
  ins: string[]
  out: string
}

export type Pt = [number, number]

/** Everything the SVG renderer needs. Every wire is tagged with the signal it carries. */
export interface Drawing {
  width: number
  height: number
  wires: { sig: string; pts: Pt[] }[]
  dots: { sig: string; at: Pt }[]
  gates: { kind: Exclude<GateKind, ConstKind>; x: number; cy: number; h: number; out: string }[]
  /** Constant 0 / 1 sources; `at` is where the wire leaves. */
  consts: { sig: string; at: Pt }[]
  inPins: { sig: string; label: string; at: Pt }[]
  outPins: { sig: string; label: string; at: Pt }[]
  blocks: {
    x: number
    y: number
    w: number
    h: number
    title: string
    /** 'mux' draws the trapezoid multiplexer symbol instead of a rectangle. */
    shape?: 'mux'
    /** Bottom pins ('b') also give x; their y is where the wire meets the body. */
    pins: { label: string; side: 'l' | 'r' | 'b'; y: number; x?: number; sig: string }[]
  }[]
  labels: { text: string; at: Pt; anchor?: 'start' | 'middle' | 'end'; muted?: boolean }[]
  /** Optional 7-segment display; sigs are segments a..g in order. */
  sevenSeg?: { x: number; y: number; sigs: string[] }
}

export interface CircuitDef {
  id: string
  title: string
  group: string
  blurb: string
  /** Select inputs, MSB first (e.g. ['A1', 'A0']). */
  inputs: string[]
  /** Whether the circuit has an active-high EN input. */
  enable: boolean
  outputs: string[]
  gates: Gate[]
  drawing: Drawing
  /** Short label for the circuit picker, e.g. "2→4". */
  short: string
  /** Collapse rows with input value >= this into one row (if their outputs all match). */
  collapseFrom?: number
  /** Select lines, MSB first, for multiplexers. The S key steps through them. */
  select?: string[]
  /**
   * Condensed truth table (as on the slides): each row fixes some inputs and
   * marks the rest 'X'. Outputs are simulated for every X combination and must
   * agree, so a wrong row fails loudly instead of showing a wrong value.
   * Outputs named in `dontCare` are shown as X whatever the netlist gives.
   */
  condensed?: { cells: Record<string, Cell>; note?: string; dontCare?: string[] }[]
  /** Replaces the default readout. Steps are separated by ' → '. */
  readout?: (values: Values) => string
}

/** Input names in truth-table column order: EN first if there is one. */
export function inputColumns(c: CircuitDef): string[] {
  return [...(c.enable ? ['EN'] : []), ...c.inputs]
}

/** Evaluate the netlist. Gates may be listed in any order; we iterate until stable. */
export function simulate(gates: Gate[], inputs: Values): Values {
  const v: Values = { ...inputs }
  for (let pass = 0; pass <= gates.length; pass++) {
    let changed = false
    for (const g of gates) {
      const ins = g.ins.map((s) => v[s] ?? 0)
      let out: Bit
      switch (g.kind) {
        case 'NOT':
          out = ins[0] ? 0 : 1
          break
        case 'AND':
          out = ins.every((x) => x === 1) ? 1 : 0
          break
        case 'OR':
          out = ins.some((x) => x === 1) ? 1 : 0
          break
        case 'NOR':
          out = ins.some((x) => x === 1) ? 0 : 1
          break
        case 'BUF':
          out = ins[0]
          break
        case 'ZERO':
          out = 0
          break
        case 'ONE':
          out = 1
          break
      }
      if (v[g.out] !== out) {
        v[g.out] = out
        changed = true
      }
    }
    if (!changed) break
  }
  return v
}

export type Cell = Bit | 'X'

export interface TruthRow {
  /** Cells for [EN?, ...inputs], in display order. */
  inCells: Cell[]
  /** When set, the input side is shown as this single label (e.g. "1010 – 1111"). */
  span?: string
  /** Optional comment column, e.g. "1 = I2". */
  note?: string
  outs: Cell[]
  /** Input assignment to apply when the row is clicked. */
  assign: Values
  matches: (cur: Values) => boolean
}

/**
 * Build the truth table by actually simulating every input combination.
 * With an enable input, all EN=0 rows are collapsed into one "0 X X … X" row
 * (textbook style) after checking that they really are identical.
 */
export function truthTable(c: CircuitDef): TruthRow[] {
  const n = c.inputs.length
  const rows: TruthRow[] = []
  const evalOuts = (assign: Values) => {
    const v = simulate(c.gates, assign)
    return c.outputs.map((o) => v[o] ?? 0)
  }

  if (c.condensed) {
    return c.condensed.map(({ cells, note, dontCare = [] }) => {
      const fixed = c.inputs.filter((nm) => cells[nm] !== 'X')
      const free = c.inputs.filter((nm) => cells[nm] === 'X')
      const assign: Values = {}
      fixed.forEach((nm) => (assign[nm] = cells[nm] as Bit))
      const shown = (a: Values): Cell[] => evalOuts(a).map((b, i) => (dontCare.includes(c.outputs[i]) ? 'X' : b))
      const outs = shown(assign)
      for (let m = 1; m < 1 << free.length; m++) {
        const a: Values = { ...assign }
        free.forEach((nm, i) => (a[nm] = ((m >> i) & 1) as Bit))
        if (shown(a).join('') !== outs.join('')) {
          throw new Error(`${c.id}: condensed row ${JSON.stringify(cells)} depends on an X input`)
        }
      }
      return {
        inCells: c.inputs.map((nm) => cells[nm]),
        note,
        outs,
        assign,
        matches: (cur: Values) => fixed.every((nm) => (cur[nm] ?? 0) === assign[nm]),
      }
    })
  }
  const assignFor = (k: number, en: Bit): Values => {
    const a: Values = {}
    c.inputs.forEach((name, i) => (a[name] = ((k >> (n - 1 - i)) & 1) as Bit))
    if (c.enable) a.EN = en
    return a
  }

  if (c.enable) {
    const disabled = Array.from({ length: 1 << n }, (_, k) => evalOuts(assignFor(k, 0)).join(''))
    const allSame = disabled.every((d) => d === disabled[0])
    if (allSame) {
      const a = assignFor(0, 0)
      rows.push({
        inCells: [0, ...c.inputs.map(() => 'X' as const)],
        outs: evalOuts(a),
        assign: { EN: 0 },
        matches: (cur) => cur.EN === 0,
      })
    } else {
      for (let k = 0; k < 1 << n; k++) rows.push(fullRow(assignFor(k, 0)))
    }
  }
  const from = c.collapseFrom
  const tail = from === undefined ? [] : Array.from({ length: (1 << n) - from }, (_, i) => evalOuts(assignFor(from + i, 1)).join(''))
  const collapse = from !== undefined && tail.length > 1 && tail.every((t) => t === tail[0])
  const last = collapse ? from! : 1 << n
  for (let k = 0; k < last; k++) rows.push(fullRow(assignFor(k, 1)))
  if (collapse) {
    const bin = (k: number) => k.toString(2).padStart(n, '0')
    const a = assignFor(from!, 1)
    const code = (cur: Values) => c.inputs.reduce((acc, nm) => acc * 2 + (cur[nm] ?? 0), 0)
    rows.push({
      inCells: [],
      span: `${bin(from!)} – ${bin((1 << n) - 1)}`,
      outs: evalOuts(a),
      assign: a,
      matches: (cur) => (!c.enable || cur.EN === 1) && code(cur) >= from!,
    })
  }
  return rows

  function fullRow(a: Values): TruthRow {
    const names = inputColumns(c)
    return {
      inCells: names.map((nm) => a[nm]),
      outs: evalOuts(a),
      assign: a,
      matches: (cur) => names.every((nm) => (cur[nm] ?? 0) === a[nm]),
    }
  }
}
