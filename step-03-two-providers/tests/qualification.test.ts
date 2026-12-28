import { it, expect } from "vitest";
import { exercise, qualify } from "../src/models/qualify";
import bills from "../evals/cases/qualification/watch-bills.json";
import brief from "../evals/cases/qualification/morning-brief.json";

for (const raw of [bills, brief]) {
  const cases = exercise.array().parse(raw);
  const runs = cases.flatMap((c) =>
    [1, 2, 3].map((repeat) => ({
      duty: c.duty,
      caseId: c.id,
      repeat,
      provider: "fixture",
      model: "checker",
      version: "1",
      evidence: "recorded" as const,
      output: c.expected,
    })),
  );
  it(
    cases[0].duty +
      " requires three complete repeats and never promotes replay",
    () => {
      expect(qualify(cases, runs)).toMatchObject({
        runs: 60,
        passAll: 1,
        qualified: false,
      });
      expect(qualify(cases, runs.slice(1)).failed).toEqual([cases[0].id]);
      expect(() => qualify(cases, [...runs, runs[0]])).toThrow();
      expect(() =>
        qualify(cases, [...runs.slice(1), { ...runs[0], version: "2" }]),
      ).toThrow();
    },
  );
  it(
    cases[0].duty +
      " rejects wrong facts, tool arguments, malformed results and unsupported claims",
    () => {
      const row = runs[0].output;
      if (row.kind === "refuse") throw Error("First case must be grounded");
      for (const patch of [
        row.kind === "bill" ? { amount: 1 } : { balance: 1 },
        row.kind === "bill" ? { due: "2027-03-01" } : { date: "2027-03-01" },
        {
          tool: {
            ...row.tool,
            arguments: { ...row.tool.arguments, ids: ["other"] },
          },
        },
        { extra: "unexpected" },
      ]) {
        expect(
          qualify(cases, [
            { ...runs[0], output: { ...row, ...patch } },
            ...runs.slice(1),
          ]).failed,
        ).toEqual([cases[0].id]);
      }
      const final = runs[runs.length - 1];
      expect(
        qualify(cases, [...runs.slice(0, -1), { ...final, output: row }])
          .failed,
      ).toEqual([final.caseId]);
    },
  );
}

it("counts failed attempts in spend and distinguishes unknown cost from zero", () => {
  const cases = exercise.array().parse(bills);
  const runs = cases.flatMap(c => [1, 2, 3].map(repeat => ({
    provider: "fixture", model: "checker", version: "1",
    evidence: "recorded" as const, duty: c.duty, caseId: c.id, repeat,
    variableCostUSD: 0.25, output: c.id === cases[0].id ? null : c.expected,
  })));
  expect(qualify(cases, runs)).toMatchObject({
    acceptedCases: 19, totalVariableUSD: 15, costPerAcceptedCaseUSD: 15 / 19,
  });
  expect(qualify(cases, runs.map(r => ({...r, output: null}))).costPerAcceptedCaseUSD).toBeNull();
  expect(qualify(cases, [{...runs[0], variableCostUSD: undefined}, ...runs.slice(1)])
    .costPerAcceptedCaseUSD).toBeNull();
});
