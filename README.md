# DecodeTree

Interactive decoder, encoder and multiplexer circuits with live truth tables, in the style of Logisim's poke tool.

**Live site:** https://decodetree.v01d.dev
**Write-up:** [Vibe coding as a backend developer](https://v01d.dev/blog/vibe_coding_as_a_backend_developer/)

## Circuits

- **Gate-level decoders:** 1-to-2, 2-to-4, 2-to-4 with enable, 3-to-8, 4-to-16
- **Decoders built from 2-to-4 blocks:** 3-to-8, 4-to-16
- **Applications:** BCD to 7-segment, with a live display
- **Functions:** full adder from a 3-to-8 decoder, F = Σm(1,2,6,7) with a 4-to-1 MUX
- **Encoders:** 8-to-3 binary encoder, 4-to-2 priority encoder
- **Multiplexers:** 2-to-1, 4-to-1 from a 2-to-4 decoder, 4-to-1 from three 2-to-1 MUXes, 8-to-1 from two 4-to-1 and a 2-to-1

Click an input pin to toggle it, or click a truth-table row to apply it. On a keyboard, `0`–`7` toggle the numbered inputs, `X` `Y` `Z` and `a` `b` `c` toggle the inputs with those names, `E` toggles enable, `S` steps the select lines, `↑`/`↓` step through the truth table and `R` resets. On a phone, pinch to zoom the schematic.

Link straight to a circuit with a hash, e.g. [`#tree-4`](https://decodetree.v01d.dev/#tree-4) or [`#bcd-7seg`](https://decodetree.v01d.dev/#bcd-7seg).

Add `:<bits>` to set the inputs too, one bit per input in truth-table column order (`EN` first if the circuit has it): [`#tree-4:11011`](https://decodetree.v01d.dev/#tree-4:11011) is EN = 1 and A3–A0 = 1011. The address bar follows the inputs as you change them, so you can copy it at any point. Malformed bits are ignored and the circuit opens with its default inputs.

Ids: `flat-1`, `flat-2`, `flat-2e`, `flat-3`, `flat-4`, `tree-3`, `tree-4`, `bcd-7seg`, `dec-full-adder`, `mux-fn`, `enc-8`, `penc-4`, `mux-2`, `mux-4-dec`, `mux-4-tree`, `mux-8`.

## Development

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check and build the static site into dist/
npm run check    # simulate every circuit against its expected truth table
```

Circuits are defined in `src/circuits.ts` (netlist + drawing). The simulator and truth-table builder are in `src/sim.ts`.

Pushes to `main` are built, checked and deployed to Vercel by GitHub Actions (`.github/workflows/ci.yml`).
