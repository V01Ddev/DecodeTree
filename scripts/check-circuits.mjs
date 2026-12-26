// Simulates every circuit for every input combination and checks the outputs
// against an expectation written independently of its netlist, plus that every wire in each drawing carries a signal the netlist produces.
// Run with `npm run check`; exits non-zero on any failure.
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, logLevel: 'error' })
const { CIRCUITS } = await server.ssrLoadModule('/src/circuits.ts')
const { simulate, truthTable } = await server.ssrLoadModule('/src/sim.ts')
await server.close()

// Slide 16 truth table, segments a..g for digits 0-9; 1010-1111 are blank.
const SEG = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011']

// Expected outputs per circuit id, from the input values alone: v holds the
// inputs, k is their value in binary. '-' marks an output that isn't checked.
const oneHot = (size) => (v, k) => Array.from({ length: size }, (_, j) => (v.EN !== 0 && j === k ? 1 : 0)).join('')
const bin = (x, n) => x.toString(2).padStart(n, '0')
const active = (v, n) => Array.from({ length: n }, (_, i) => i).filter((i) => v[`d${i}`])
const EXPECT = {
  'flat-1': oneHot(2),
  'flat-2': oneHot(4),
  'flat-2e': oneHot(4),
  'flat-3': oneHot(8),
  'flat-4': oneHot(16),
  'tree-3': oneHot(8),
  'tree-4': oneHot(16),
  'bcd-7seg': (_, k) => SEG[k] ?? '0000000',
  // S = parity, C = majority.
  'dec-full-adder': ({ X, Y, Z }) => `${(X + Y + Z) % 2}${X + Y + Z >= 2 ? 1 : 0}`,
  'mux-fn': (_, k) => ([1, 2, 6, 7].includes(k) ? '1' : '0'),
  // Several active inputs: the ORs give the bitwise OR of their indices.
  'enc-8': (v) => bin(active(v, 8).reduce((acc, i) => acc | i, 0), 3),
  // Highest active input; with none active only V means anything.
  'penc-4': (v) => (active(v, 4).length ? `${bin(Math.max(...active(v, 4)), 2)}1` : '--0'),
  // Multiplexers: Y is the data input the select lines point at.
  'mux-2': (v) => `${v[`I${v.S}`]}`,
  'mux-4-dec': (v) => `${v[`I${2 * v.S1 + v.S0}`]}`,
  'mux-4-tree': (v) => `${v[`I${2 * v.S1 + v.S0}`]}`,
  'mux-8': (v) => `${v[`I${4 * v.S2 + 2 * v.S1 + v.S0}`]}`,
}

let failures = 0
for (const c of CIRCUITS) {
  const before = failures
  const expect = EXPECT[c.id]
  if (!expect) {
    failures++
    console.error(`FAIL ${c.id}: no expected outputs defined in EXPECT`)
    continue
  }
  const n = c.inputs.length
  for (let k = 0; k < 1 << n; k++) {
    for (const en of c.enable ? [0, 1] : [1]) {
      const assign = c.enable ? { EN: en } : {}
      c.inputs.forEach((name, i) => (assign[name] = (k >> (n - 1 - i)) & 1))
      const v = simulate(c.gates, assign)
      const want = expect(assign, k)
      const got = c.outputs.map((o, i) => (want[i] === '-' ? '-' : v[o])).join('')
      if (got !== want) {
        failures++
        console.error(`FAIL ${c.id} ${JSON.stringify(assign)}: got ${got}, want ${want}`)
      }
    }
  }

  const v = simulate(c.gates, { EN: 1, ...Object.fromEntries(c.inputs.map((x) => [x, 0])) })
  const d = c.drawing
  const sigs = [
    ...d.wires,
    ...d.dots,
    ...d.consts,
    ...d.inPins,
    ...d.outPins,
    ...d.gates.map((g) => ({ sig: g.out })),
    ...d.blocks.flatMap((b) => b.pins),
    ...(d.sevenSeg?.sigs ?? []).map((sig) => ({ sig })),
  ].map((x) => x.sig)
  const unknown = [...new Set(sigs.filter((s) => !(s in v)))]
  if (unknown.length) {
    failures++
    console.error(`FAIL ${c.id}: drawing uses unknown signals ${unknown.join(', ')}`)
  }
  const rows = truthTable(c).length
  if (failures === before) console.log(`ok  ${c.id.padEnd(14)} ${rows} truth-table rows`)
}

if (failures) {
  console.error(`\n${failures} failure(s)`)
  process.exit(1)
}
