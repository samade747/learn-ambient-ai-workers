import { it, expect } from "vitest";
import { due, quiet, brief, valid } from "../../../src/triggers/plan";
import data from "../../../sources/data.json";
const at = (h: string) => "2027-03-03T" + h + ":00+05:00";
for (const [time, result] of [
  ["07:29", false],
  ["07:30", true],
  ["09:00", true],
] as const)
  it("scheduled " + time, () =>
    expect(due(at("07:00"), at(time), "07:30", "Asia/Karachi")).toBe(result),
  );
it("already ran", () =>
  expect(due(at("07:30"), at("09:00"), "07:30", "Asia/Karachi")).toBe(false));
it("Dubai clock", () =>
  expect(due(at("07:00"), at("07:30"), "07:30", "Asia/Dubai")).toBe(false));
it("weekend", () =>
  expect(
    due(at("07:00"), "2027-03-06T07:30:00+05:00", "07:30", "Asia/Karachi"),
  ).toBe(false));
for (const [time, result] of [
  ["21:00", true],
  ["06:59", true],
  ["07:00", false],
  ["12:00", false],
] as const)
  it("quiet " + time, () =>
    expect(quiet(time, "21:00–07:00 PKT")).toBe(result),
  );
it("tenant mismatch", () =>
  expect(valid({ tenant: "crescent", source: "sunrise" })).toBe(false));
it("private brief", () =>
  expect(JSON.stringify(brief(data[0].items))).not.toContain("personal"));
it("Bilal", () => expect(brief(data[2].items).balance).toBe(330000));
import { consume } from "../../../src/triggers/consume";
import { sign } from "../../../src/triggers/envelope";
it("a valid signature cannot override source ownership", async () => {
  const payload = JSON.stringify({
    id: crypto.randomUUID(),
    tenant: "sunrise",
    source: "crescent",
    provider: "cpu",
    mode: "day",
    rows: [],
  });
  const env = { REPLAY_KEY: crypto.randomUUID() } as Env;
  await expect(
    consume(env, { payload, signature: await sign(env.REPLAY_KEY!, payload) }),
  ).rejects.toThrow("Scope mismatch");
});
it("a changed envelope fails before database access", async () => {
  await expect(
    consume({ REPLAY_KEY: "test" } as Env, {
      payload: "{}",
      signature: "wrong",
    }),
  ).rejects.toThrow("Invalid source");
});
