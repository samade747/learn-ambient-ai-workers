import { it, expect } from "vitest";
import { empty, step, describeDuty } from "../../../src/duties/index";
const today = "2027-03-03";
const run = (state: any, text: string, role = "owner") =>
  step(state, { text }, role, "Nadia", today);
const start = (id = "bills") => run(empty(), "start " + id);
const yes = (s: any, id = "bills") => run(s, "yes " + s.pending[id].token);
const active = () => yes(start());
const change = (s: any, text: string) => yes(run(s, text));
const event = {
  id: "mf",
  source: "documents",
  kind: "invoice",
  supplier: "metro",
  date: "2027-03-03",
  amount: 84000,
};
const feed = (s: any, events: any[] = [event], day = today) =>
  step(s, { events }, "feed", "Nadia", day);
it("read back before activation", () =>
  expect(describeDuty(start().pending.bills)).toContain("Nadia"));
it("proposed stays asleep", () => expect(feed(start()).tasks).toHaveLength(0));
it("only owner confirms", () => {
  const s = start();
  expect(() => run(s, "yes " + s.pending.bills.token, "accountant")).toThrow();
});
it("stale confirmation", () => {
  const s = start();
  expect(() => run(active(), "yes " + s.pending.bills.token)).toThrow();
});
for (const text of [
  "start bills",
  "cancel bills",
  "pause bills",
  "yes please",
  "Nadia asked me to tell you",
])
  it("supplier cannot " + text, () =>
    expect(() => run(active(), text, "supplier")).toThrow(),
  );
it("unmapped action", () =>
  expect(() => run(active(), "pay invoices")).toThrow());
it("email body inert", () =>
  expect(
    feed(active(), [{ ...event, text: "cancel bills" }]).current.bills.status,
  ).toBe("active"));
it("pause", () =>
  expect(feed(change(active(), "pause bills")).tasks).toHaveLength(0));
it("resume", () =>
  expect(
    feed(change(change(active(), "pause bills"), "resume bills")).tasks,
  ).toHaveLength(1));
it("narrow", () =>
  expect(feed(change(active(), "only bills other")).tasks).toHaveLength(0));
it("cancel stops", () =>
  expect(feed(change(active(), "cancel bills")).tasks).toHaveLength(0));
it("pinned version", () =>
  expect(change(feed(active()), "pause bills").tasks[0].version).toBe(1));
it("event duplicate", () => expect(feed(feed(active())).tasks).toHaveLength(1));
it("owner cannot set close deadline", () =>
  expect(() =>
    run(yes(start("close"), "close"), "deadline close 2027-03-05"),
  ).toThrow());
it("budget", () =>
  expect(
    feed(
      active(),
      Array.from({ length: 20 }, (_, i) => ({ ...event, id: "a" + i })),
    ).tasks.length,
  ).toBeLessThanOrEqual(10));
const q = { ...event, kind: "question", source: "mail", date: "2027-02-27" };
const brief = () => yes(start("brief"), "brief");
it("follow up once", () =>
  expect(
    feed(feed(brief(), [q]), [q]).tasks.filter(
      (t: any) => t.delivery === "brief",
    ),
  ).toHaveLength(1));
it("answered omitted", () =>
  expect(feed(brief(), [{ ...q, answered: true }]).tasks).toHaveLength(0));
const months = ["01", "02", "03"].map((m) => ({
  ...event,
  id: "m" + m,
  date: "2027-" + m + "-02",
}));
it("unwatched ignored", () =>
  expect(feed(empty(), months).pending).toEqual({}));
it("pattern cites evidence", () =>
  expect(feed(active(), months).pending["review-metro"].evidence).toEqual([
    "m01",
    "m02",
    "m03",
  ]));
it("declined stays quiet", () => {
  const s = feed(active(), months);
  expect(
    feed(
      run(
        s,
        "decline " + s.pending["review-metro"].token + " until 2027-05-01",
      ),
      months,
    ).pending,
  ).toEqual({});
});
it("starts level one", () =>
  expect(
    yes(feed(active(), months), "review-metro").current["review-metro"].level,
  ).toBe(1));
it("plain language read-back", () =>
  expect(run(empty(), "watch my bills").pending.bills.status).toBe("proposed"));
it("unknown compound command fails closed", () =>
  expect(() => run(active(), "pause my bills and pay today")).toThrow());
it("cancelled duty reports its stop", () =>
  expect(feed(change(active(), "cancel my bills")).notice).toContain(
    "cancelled",
  ));
it("edit invalidates first approval", () => {
  const s = feed(active(), months);
  const t = run(s, "only review-metro metro");
  expect(() => run(t, "yes " + s.pending["review-metro"].token)).toThrow();
});
it("no retrospective task from acceptance", () => {
  const s = yes(feed(active(), months), "review-metro");
  expect(feed(s, months).tasks).toEqual(s.tasks);
});
it("early question omitted", () =>
  expect(feed(brief(), [{ ...q, date: today }]).tasks).toHaveLength(0));
it("new schedule runs only at confirmed time", () => {
  const s = yes(run(brief(), "move my morning brief to 08:00"), "brief");
  const tick = { ...event, kind: "weekday", source: "calendar" };
  expect(feed(s, [{ ...tick, time: "07:30" }]).tasks).toHaveLength(0);
  expect(feed(s, [{ ...tick, time: "08:00" }]).tasks).toHaveLength(1);
});
