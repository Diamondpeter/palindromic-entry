// Longest palindromic substring length, one answer per input line.
//
// The grader hands this program a single file in /input and takes the
// answers from the matching file in /output. Every character is printable
// ASCII, so a character is one byte and the whole job can run on the raw
// bytes: case, spaces and punctuation all compare exactly as written.
//
// Method: Manacher's algorithm in its two-radii form (odd centres and even
// centres kept apart), which needs no marker characters at all. That
// matters here, because the classic marker version breaks when the line
// itself contains the marker. Linear time per line, so a 5,000-character
// line of one repeated character is no slower than any other.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Radii scratch space, reused for every line. Lines run to 5,000 bytes,
// but size it from the longest line actually seen, just in case.
let odd = new Int32Array(8192);
let even = new Int32Array(8192);

function longestInLine(bytes: Buffer, start: number, end: number): number {
  const n = end - start;
  if (n === 0) return 0;
  if (n > odd.length) {
    odd = new Int32Array(n);
    even = new Int32Array(n);
  }

  let best = 1;

  // Odd palindromes: odd[i] counts palindromes centred on byte i, so the
  // longest one there spans 2*odd[i]-1 bytes.
  let left = 0;
  let right = -1;
  for (let i = 0; i < n; i++) {
    let radius = i > right ? 1 : Math.min(odd[left + right - i], right - i + 1);
    while (
      i - radius >= 0 &&
      i + radius < n &&
      bytes[start + i - radius] === bytes[start + i + radius]
    ) {
      radius++;
    }
    odd[i] = radius;
    if (i + radius - 1 > right) {
      left = i - radius + 1;
      right = i + radius - 1;
    }
    const length = 2 * radius - 1;
    if (length > best) best = length;
    if (best === n) return best; // the whole line already wins
  }

  // Even palindromes: even[i] counts palindromes centred between bytes
  // i-1 and i, so the longest one there spans 2*even[i] bytes.
  left = 0;
  right = -1;
  for (let i = 0; i < n; i++) {
    let radius = i > right ? 0 : Math.min(even[left + right - i + 1], right - i + 1);
    while (
      i - radius - 1 >= 0 &&
      i + radius < n &&
      bytes[start + i - radius - 1] === bytes[start + i + radius]
    ) {
      radius++;
    }
    even[i] = radius;
    if (i + radius - 1 > right) {
      left = i - radius;
      right = i + radius - 1;
    }
    const length = 2 * radius;
    if (length > best) best = length;
  }

  return best;
}

function solve(data: Buffer): string {
  const answers: string[] = [];
  let lineStart = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] === 0x0a) {
      answers.push(String(longestInLine(data, lineStart, i)));
      lineStart = i + 1;
    }
  }
  // The file ends with LF, so anything after the last LF is not a line.
  // Only if a file somehow lacks that final LF does the tail count.
  if (lineStart < data.length) {
    answers.push(String(longestInLine(data, lineStart, data.length)));
  }
  return answers.length === 0 ? "" : answers.join("\n") + "\n";
}

const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
if (!inputName) throw new Error(`no .in file in ${inputDir}`);
const outputName = inputName.slice(0, -".in".length) + ".out";

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, outputName), solve(readFileSync(join(inputDir, inputName))));
