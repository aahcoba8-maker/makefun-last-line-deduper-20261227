// Last-Line Deduper: keep each distinct line once, at its last occurrence,
// in order of those last occurrences, byte-exact.
//
// The input is read as one Buffer and walked backwards line by line. While
// scanning a line's bytes backwards a polynomial hash of the whole line is
// accumulated, so every byte (start, middle and end) feeds the hash. An
// open-addressing table in a typed array maps hash -> position of the kept
// copy; a probe hit is only treated as the same line after a full byte
// comparison, so hash collisions never merge different lines. Kept lines
// are compacted in place towards the tail of the buffer: walking backwards
// and writing each kept line (with its LF) at a pointer that only moves
// backwards leaves the final answer as one slice, written once.
//
// A line ends at LF (byte 10) and nowhere else; all other bytes, including
// CR-free unicode line separators, BOMs and blanks, are ordinary content.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const name = readdirSync('/input').find((f) => f.endsWith('.in'));
const buf = readFileSync('/input/' + name);
const n = buf.length;

if (n === 0) {
  writeFileSync('/output/' + name.slice(0, -3) + '.out', buf);
} else {
  // Table slots: power of two, at least n / 4. Benchmarking on the kit
  // practice file showed this smaller table (better cache behaviour at
  // roughly 0.45 load) beating one twice the size. Each slot is two
  // int32s: the line hash and the kept copy's start offset plus one
  // (zero marks an empty slot). A file of very short, mostly distinct
  // lines could still fill it, so the table doubles whenever the load
  // passes 0.7; rehashing only needs the stored hashes.
  let size = 1024;
  let bits = 10;
  while (size * 4 < n) {
    size <<= 1;
    bits++;
  }
  let mask2 = size * 2 - 1;
  let shift = 32 - bits;
  let table = new Int32Array(size * 2);
  let kept = 0;

  function grow() {
    const old = table;
    size <<= 1;
    bits++;
    mask2 = size * 2 - 1;
    shift = 32 - bits;
    table = new Int32Array(size * 2);
    for (let k = 0; k < old.length; k += 2) {
      const sp1 = old[k + 1];
      if (sp1 === 0) continue;
      const hh = old[k];
      let slot = (Math.imul(hh, 0x9e3779b1) >>> shift) * 2;
      while (table[slot + 1] !== 0) slot = (slot + 2) & mask2;
      table[slot] = hh;
      table[slot + 1] = sp1;
    }
  }

  let write = n; // compaction pointer; answer is buf[write..n]
  let lineEnd = n - 1; // index of the LF ending the current line
  let i = n - 2;

  for (;;) {
    // Scan this line backwards, hashing every byte.
    let h = 0;
    while (i >= 0 && buf[i] !== 10) {
      h = (Math.imul(h, 31) + buf[i]) | 0;
      i--;
    }
    const start = i + 1;
    const len = lineEnd - start;
    const hh = (h ^ Math.imul(len + 1, 0x9e3779b1)) | 0;
    // Multiply-shift spreads short-line hashes over the whole table.
    let slot = (Math.imul(hh, 0x9e3779b1) >>> shift) * 2;
    for (;;) {
      const sp1 = table[slot + 1];
      if (sp1 === 0) {
        // First time seen from the end: this is the last occurrence.
        // Copy line + LF to the tail; the target never starts before the
        // source, and copying backwards makes the overlap safe.
        write -= len + 1;
        for (let j = len; j >= 0; j--) buf[write + j] = buf[start + j];
        table[slot] = hh;
        table[slot + 1] = write + 1;
        if (++kept * 10 > size * 7) grow();
        break;
      }
      if (table[slot] === hh) {
        // Same hash: only the same line if every byte matches and the
        // kept copy ends exactly there (its next byte is the LF).
        const s = sp1 - 1;
        let j = 0;
        while (j < len && buf[s + j] === buf[start + j]) j++;
        if (j === len && buf[s + len] === 10) break; // duplicate: drop
      }
      slot = (slot + 2) & mask2;
    }
    if (i < 0) break;
    lineEnd = i;
    i--;
  }

  writeFileSync('/output/' + name.slice(0, -3) + '.out', buf.subarray(write, n));
}
