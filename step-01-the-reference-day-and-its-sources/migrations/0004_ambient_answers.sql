CREATE TABLE IF NOT EXISTS ambient_step01_answers (
  tenant text NOT NULL CHECK (tenant IN ('sunrise', 'crescent')),
  run_id text NOT NULL,
  scenario_time text NOT NULL,
  model text NOT NULL,
  citation_count integer NOT NULL CHECK (citation_count >= 0),
  recorded_at timestamptz NOT NULL DEFAULT current_timestamp,
  PRIMARY KEY (tenant, run_id)
);
