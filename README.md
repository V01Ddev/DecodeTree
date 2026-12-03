# DecodeTree

Interactive decoder and multiplexer circuits with live truth tables, in the style of Logisim's poke tool.

**Live site:** https://decodetree.v01d.dev
**Write-up:** [Vibe coding as a backend developer](https://v01d.dev/blog/vibe_coding_as_a_backend_developer/)

## Circuits

- **Gate-level decoders:** 1-to-2, 2-to-4, 2-to-4 with enable, 3-to-8, 4-to-16
- **Decoders built from 2-to-4 blocks:** 3-to-8, 4-to-16
- **Applications:** BCD to 7-segment, with a live display
- **Multiplexers:** 2-to-1, 4-to-1 from a 2-to-4 decoder, 4-to-1 from three 2-to-1 MUXes

Click an input pin to toggle it, or click a truth-table row to apply it. On a keyboard, `0`–`3` toggle inputs, `E` toggles enable, `S` steps the select lines, `↑`/`↓` step through the truth table and `R` resets. On a phone, pinch to zoom the schematic.

Link straight to a circuit with a hash, e.g. [`#tree-4`](https://decodetree.v01d.dev/#tree-4) or [`#bcd-7seg`](https://decodetree.v01d.dev/#bcd-7seg).

## Development

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check and build the static site into dist/
npm run check    # simulate every circuit against its expected truth table
```

Circuits are defined in `src/circuits.ts` (netlist + drawing). The simulator and truth-table builder are in `src/sim.ts`.

Pushes to `main` are built, checked and deployed to Vercel by GitHub Actions (`.github/workflows/ci.yml`).
