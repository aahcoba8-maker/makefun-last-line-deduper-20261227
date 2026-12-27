# Last-Line Deduper: fastest Node 22 dedup

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/aahcoba8-maker/makefun-last-line-deduper-20261227/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/aahcoba8-maker/makefun-last-line-deduper-20261227/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

Entry for the make.fun bounty "Last-Line Deduper: fastest Node 22 dedup".

The program (`main.ts`, run as `node main.ts`) reads the only file in
`/input` and writes `/output/<id>.out`: each distinct line of the input
once, the copy at its last occurrence, in order of those last occurrences,
byte-exact, every line ended by one LF.

## How it works

- The input is read as one `Buffer` and walked backwards line by line; a
  line ends at LF and nowhere else.
- While scanning a line's bytes backwards, a polynomial hash of the whole
  line is accumulated, so the start, middle and end bytes all feed it.
- An open-addressing table in a typed array maps hash to the kept copy's
  position. A probe hit counts as the same line only after a full byte
  comparison, so lines that collide under any 32-bit hash, or share their
  length and both ends, are never merged.
- Kept lines are compacted in place towards the tail of the buffer, so
  the answer is one slice written with a single `writeFileSync`.

Node 22 builtins only, no dependencies.
