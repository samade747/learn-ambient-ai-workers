import { FIXTURES } from "./fixtures";
import { models, qwenTiers, cost } from "./model";

// With a finite recording, even the most expensive answer on every turn
// must fit the per-invoice allowance before we accept work.
export function turnLimit(model: string, fixture: string) {
  const price = model === "economy" ? qwenTiers.short : models.haiku.peak;
  const highest = Math.max(
    ...FIXTURES[model][fixture].rules.map(({ usage }) => {
      if (usage.input > 32000)
        throw new Error("Recording exceeds short context pricing");
      return cost(
        { inputM: usage.input / 1e6, outputM: usage.output / 1e6 },
        price,
      );
    }),
  );
  if (!Number.isFinite(highest) || highest * 12 > 0.05)
    throw new Error("Recording exceeds invoice budget");
  return 12;
}
