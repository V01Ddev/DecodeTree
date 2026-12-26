import { CIRCUITS } from './circuits'
import { inputColumns, type Bit, type CircuitDef, type Values } from './sim'

// Links look like #tree-4 or #tree-4:11011: a circuit id, then optionally one
// bit per input in truth-table column order (EN first if the circuit has it).

const FALLBACK = 'tree-4'

export function defaults(c: CircuitDef): Values {
  const v: Values = {}
  c.inputs.forEach((n) => (v[n] = 0))
  if (c.enable) v.EN = 1
  return v
}

const bitsOf = (c: CircuitDef, v: Values) =>
  inputColumns(c)
    .map((n) => v[n] ?? 0)
    .join('')

/** Unknown ids fall back to tree-4; malformed bits fall back to the circuit's defaults. */
export function parseHash(hash: string): { circuit: CircuitDef; inputs: Values } {
  const [, id, bits] = /^#?([^:]*)(?::(.*))?$/.exec(hash) ?? []
  const known = CIRCUITS.find((c) => c.id === id)
  const circuit = known ?? CIRCUITS.find((c) => c.id === FALLBACK)!
  const inputs = defaults(circuit)
  const cols = inputColumns(circuit)
  if (known && bits?.length === cols.length && /^[01]+$/.test(bits)) {
    cols.forEach((n, i) => (inputs[n] = Number(bits[i]) as Bit))
  }
  return { circuit, inputs }
}

export function formatHash(c: CircuitDef, inputs: Values): string {
  const bits = bitsOf(c, inputs)
  return `#${c.id}${bits === bitsOf(c, defaults(c)) ? '' : `:${bits}`}`
}

/** Keep the address bar in step, without adding history entries. */
export function writeHash(c: CircuitDef, inputs: Values) {
  const next = formatHash(c, inputs)
  const cur = window.location.hash
  // A bare URL already means "tree-4 with default inputs"; leave it clean.
  if (cur === next || (!cur && next === `#${FALLBACK}`)) return
  try {
    window.history.replaceState(null, '', next)
  } catch {
    // Safari throws after 100 calls in 30 s (e.g. holding an arrow key down).
    // A briefly stale URL is better than crashing the app.
  }
}
