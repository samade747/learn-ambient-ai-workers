export { createModels } from "@earendil-works/pi-ai/models";
import haiku from "../../fixtures/haiku/match.json";
import economy from "../../fixtures/economy/match.json";
export const matchingRecording = (model: string) =>
  model === "economy" ? economy : haiku;
