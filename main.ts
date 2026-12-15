// Kitchen Perfumery: an inspired-by La Vie Est Belle recipe.
// Gate (from the kit): /output/entry.txt must be UTF-8 text of
// 1 to 800 characters and not only white space. The judge weighs
// subject fit, faithful use of the public notes (blackcurrant and
// pear on top; iris, jasmine, orange blossom at the heart;
// praline, vanilla, patchouli, tonka bean at the base), grams a
// beginner can weigh, ordered mixing/maceration steps, and one
// closing patch-test note with nothing after it.
import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { dirname } from "node:path";

// Every ingredient is weighed in grams and the batch sums to
// exactly 30.0 g, so the recipe can be checked arithmetically.
const INGREDIENTS = [
  ["perfumer's alcohol", 24.0],
  ["blackcurrant", 0.6],
  ["pear", 0.9],
  ["iris", 0.8],
  ["jasmine", 1.0],
  ["orange blossom", 0.7],
  ["praline", 0.7],
  ["vanilla", 0.6],
  ["patchouli", 0.3],
  ["tonka bean", 0.4],
];

const ENTRY =
  "Inspired-by La Vie Est Belle, 30 g batch (fragrance oils): perfumer's alcohol 24.0 g; " +
  "top — blackcurrant 0.6 g, pear 0.9 g; heart — iris 0.8 g, jasmine 1.0 g, " +
  "orange blossom 0.7 g; base — praline 0.7 g, vanilla 0.6 g, patchouli 0.3 g, " +
  "tonka bean 0.4 g. 1) Weigh base, heart, then top oils into a clean glass bottle. " +
  "2) Add the alcohol, cap, and shake 30 seconds. 3) Macerate 14 days in a cool, " +
  "dark cupboard, shaking daily; rest 48 hours, then decant into a spray bottle. " +
  "Patch-test a drop on your inner elbow and wait 24 hours before wearing.";

const MAX_CHARS = 800;
const MIN_CHARS = 1;
const BATCH_GRAMS = 30.0;

// Notes must appear in pyramid order: top, heart, base, then
// the numbered steps, then the patch test as the last word.
const REQUIRED_IN_ORDER = [
  "Inspired-by La Vie Est Belle",
  "blackcurrant",
  "pear",
  "iris",
  "jasmine",
  "orange blossom",
  "praline",
  "vanilla",
  "patchouli",
  "tonka bean",
  "1) Weigh",
  "2) Add the alcohol",
  "3) Macerate 14 days",
  "Patch-test",
];

function fail(reason) {
  throw new Error(`gate check failed: ${reason}`);
}

function checkLength(text) {
  const chars = [...text].length;
  if (chars < MIN_CHARS) fail(`entry is ${chars} chars, minimum is ${MIN_CHARS}`);
  if (chars > MAX_CHARS) fail(`entry is ${chars} chars, maximum is ${MAX_CHARS}`);
  return chars;
}

function checkNotBlank(text) {
  if (text.trim().length === 0) fail("entry is only white space");
  if (text !== text.trim()) fail("entry has leading or trailing white space");
}

function checkSingleBlock(text) {
  if (/[\r\n]/.test(text)) fail("recipe must be one short block of text");
  if (/\t/.test(text)) fail("recipe must not contain tabs");
  if (/ {2,}/.test(text)) fail("recipe must not contain double spaces");
}

function checkKeywordOrder(text, phrases) {
  let cursor = -1;
  for (const phrase of phrases) {
    const at = text.indexOf(phrase);
    if (at === -1) fail(`required phrase missing: "${phrase}"`);
    if (at <= cursor) fail(`phrase out of order: "${phrase}"`);
    cursor = at;
  }
}

function checkGrams(text) {
  let total = 0;
  for (const [name, grams] of INGREDIENTS) {
    const label = `${name} ${grams.toFixed(1)} g`;
    if (!text.includes(label)) fail(`ingredient not weighed in text: "${label}"`);
    if (grams < 0.1) fail(`${name} at ${grams} g is too small to weigh at home`);
    total += grams;
  }
  if (Math.abs(total - BATCH_GRAMS) > 1e-9) {
    fail(`ingredients sum to ${total.toFixed(1)} g, batch claims ${BATCH_GRAMS} g`);
  }
  const weighed = text.match(/\d+\.\d g/g) || [];
  if (weighed.length !== INGREDIENTS.length) {
    fail(`expected ${INGREDIENTS.length} gram amounts, found ${weighed.length}`);
  }
}

function checkClosing(text) {
  if (!text.endsWith("before wearing.")) fail("patch-test note must close the recipe");
  const patchAt = text.indexOf("Patch-test");
  if (patchAt < text.length - 90) fail("patch-test note must be the final sentence");
  if (/cure|treat|heal/i.test(text)) fail("no medical claims allowed");
}

function validate(text) {
  const chars = checkLength(text);
  const stages = [
    ["blank", checkNotBlank],
    ["single-block", checkSingleBlock],
    ["note-order", (t) => checkKeywordOrder(t, REQUIRED_IN_ORDER)],
    ["grams", checkGrams],
    ["closing", checkClosing],
  ];
  for (const [, run] of stages) run(text);
  return chars;
}

function main() {
  const chars = validate(ENTRY);
  const out = process.env.ENTRY_OUT || "/output/entry.txt";
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, ENTRY + "\n", { encoding: "utf8", mode: 0o644 });
  chmodSync(out, 0o644);
  console.log(`wrote ${chars} chars to ${out}`);
}

main();
