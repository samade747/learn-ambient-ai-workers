# Step 04 • A decision that survives restart

Use the synthetic bill endpoint described in [run.md](run.md). The two options at 08:00 are replaced by one conditional Monday request at 08:30. The invoice and approved payment run never change. No payment or external message is sent.

The CPU comparison requires a running local inference process and an unexpired Gateway credential. Workers AI is the default. An existing decision is served from Neon even if inference is offline.

See [benchmark counts](benchmarks/step04.json) and [design notes](NOTES.md). Qualification, level-zero and product baseline files carried over from Step 03 are historical evidence.
