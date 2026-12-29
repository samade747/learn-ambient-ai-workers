import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const output = execFileSync("npm", ["run", "evals"], { encoding: "utf8" });
const rows = output
  .split("\n")
  .filter((line) => line.includes("TRACE02 "))
  .map((line) => JSON.parse(line.split("TRACE02 ")[1]));
if (rows.length !== 10) throw Error("Incomplete reference day");
writeFileSync(
  "benchmarks/raw/" +
    (process.argv.includes("--fresh")
      ? "fresh"
      : new Date().toISOString().slice(0, 10)) +
    ".json",
  JSON.stringify(rows, null, 2),
  { flag: process.argv.includes("--fresh") ? "w" : "wx" },
);
