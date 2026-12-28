import trials from "../migrations/0006_trials.sql?raw";
import requests from "../migrations/0005_model_requests.sql?raw";
import answers from "../migrations/0004_ambient_answers.sql?raw";
import m3 from "../migrations/0003_processes.sql?raw";
// Every migration in migrations/, in order, bundled as text. The local stand-in for Postgres
// (src/db.ts) applies them; on Neon, apply the same files yourself.
// Step 5: when you add migrations/0001_workers.sql, import it here and add a line.
import m0001 from "../migrations/0001_workers.sql?raw";
export const MIGRATIONS: [string, string][] = [
  ["0001_workers", m0001],
  ["0003_processes", m3],
  ["0004_ambient_answers", answers],
  ["0005_model_requests", requests],
  ["0006_trials", trials],
];
