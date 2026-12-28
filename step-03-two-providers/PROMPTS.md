# Step 03 instructions

1. Start Step 03 after merging the verified Step 02 implementation.
2. The learner delegated the model qualification decision with “do it on my behalf”.
3. Replace the blocked OpenAI calls with free CPU-hosted inference and run the remaining trials.
4. Resolve the Managed AI Gateway 502, fix Qwen and SmolLM2 failures, test live and merge Step 03 into the learner’s fork.
   The original JSON prompt caused over-refusal and incorrect response types. The updated prompt in src/models/source.ts requests one document class, then code extracts facts from the source.
