import { neon } from "@neondatabase/serverless";
import { execFileSync } from "node:child_process";
const sql = neon(process.env.ADMIN_URL);
const [mode, prefix] = process.argv.slice(2);
const run = (op) =>
  execFileSync(process.execPath, ["scripts/switch-live.mjs", op, prefix], {
    stdio: "inherit",
    env: { ...process.env, ADMIN_URL: "" },
  });
const [base] = await sql`select * from isolation16.routing where org='sunrise'`;
if (
  base.allowed.length !== 2 ||
  !base.allowed.includes("cpu") ||
  !base.allowed.includes("workers-ai")
)
  throw Error("Unexpected test policy");
const setRef = async (ref) =>
  sql`update isolation16.routing set ref=${ref} where org='sunrise'`;
if (mode === "rotate") {
  await setRef("SUNRISE_V2");
  run("SUNRISE_V2");
  try {
    await setRef(null);
    run("revoked");
    await setRef("CRESCENT_BYOK");
    run("foreign");
  } finally {
    await setRef("SUNRISE_V2");
  }
} else if (mode === "ban") {
  try {
    const [start] =
      await sql`update isolation16.routing set allowed=array['workers-ai'] where org='sunrise' returning clock_timestamp() as at`;
    console.log(start.at);
    run("ban");
  } finally {
    const [end] =
      await sql`update isolation16.routing set allowed=${base.allowed} where org='sunrise' returning clock_timestamp() as at`;
    console.log(end.at);
  }
}
