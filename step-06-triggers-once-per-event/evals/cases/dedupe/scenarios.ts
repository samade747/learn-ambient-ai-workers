import { it, expect } from "vitest";
import { eventKey, actionKey, claimable, unique } from "../../../src/triggers/dedupe";
import data from "../../../sources/data.json";
const rows = data[0].items.filter((x: any) => !x.private);
const [a, b] = rows.filter((x) => x.id === "asif");
for (const p of ["cpu", "workers-ai"]) {
  const key = (x: any, org = "sunrise") => eventKey(org, p, x);
  it(p + " duplicate", () => expect(key(a)).toBe(key(b)));
  it(p + " tenant", () => expect(key(a)).not.toBe(key(a, "crescent")));
  it(p + " mail identity", () =>
    expect(key(a)).not.toBe(key({ ...a, messageId: "new" })),
  );
  it(p + " bank row", () =>
    expect(key(rows[0])).not.toBe(key({ ...rows[0], id: "another" })),
  );
  it(p + " same invoice across forwards", () =>
    expect(actionKey({ ...a, invoice: "A" })).toBe(
      actionKey({ ...b, invoice: "A", messageId: "new" }),
    ),
  );
  it(p + " supplier boundary", () =>
    expect(actionKey({ ...a, invoice: "A" })).not.toBe(
      actionKey({ ...a, invoice: "A", supplier: "other" }),
    ),
  );
  it(p + " revision", () =>
    expect(key(rows[1])).not.toBe(key({ ...rows[1], revision: 2 })),
  );
  it(p + " double delivery", () =>
    expect(unique([...rows, ...rows], key)).toEqual(unique(rows, key)),
  );
  it(p + " 49 routine", () =>
    expect(unique(rows, key).filter((x) => x.routine)).toHaveLength(49),
  );
  it(p + " fresh", () => expect(claimable(undefined, 0)).toBe(true));
  it(p + " processing", () =>
    expect(claimable({ status: "processing", until: 5 }, 4)).toBe(false),
  );
  it(p + " retry", () =>
    expect(claimable({ status: "processing", until: 5 }, 5)).toBe(true),
  );
  it(p + " done", () =>
    expect(claimable({ status: "done", until: 5 }, 6)).toBe(false),
  );
  it(p + " calendar occurrence", () =>
    expect(key(rows[3])).not.toBe(key({ ...rows[3], at: "tomorrow" })),
  );
  it(p + " duplicate before inference", () =>
    expect(unique([a, b], key)).toEqual([a]),
  );
}
