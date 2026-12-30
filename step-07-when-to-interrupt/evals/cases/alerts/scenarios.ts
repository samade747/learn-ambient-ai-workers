import { it, expect } from "vitest";
import key from "../../../fixtures/answer-key/alerts@v2.json";
import { decide, policy } from "../../../src/alerts/rules";
for (const { event, material, urgent } of key.cases.filter(
  (x) => !x.day.startsWith("holdout"),
))
  it("locked " + event.id, () => {
    for (const vote of [true, false]) {
      const d = decide(event, policy(event.duty), vote);
      expect(d.notify).toBe(material);
      expect(d.urgent).toBe(urgent);
    }
  });
for (const time of ["22:00", "23:59", "00:00", "06:59", "07:00", "21:59"])
  it("quiet boundary " + time, () => {
    const e = {
      at: "2027-03-03T" + time + ":00+05:00",
      source: "message",
      fact: "terms-conflict",
      task: "invoice",
    };
    expect(decide(e, policy("bills"), true).notify).toBe(
      time >= "07:00" && time < "22:00",
    );
    expect(
      decide({ ...e, fact: "payroll-failed" }, policy("bills"), true).notify,
    ).toBe(false);
    expect(
      decide(
        { ...e, fact: "payroll-failed", source: "bank" },
        policy("bills"),
        false,
      ).notify,
    ).toBe(true);
  });
