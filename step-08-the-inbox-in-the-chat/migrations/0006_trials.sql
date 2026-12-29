CREATE TABLE IF NOT EXISTS ambient_step03_trials (
  slot text PRIMARY KEY,
  reserved_micros int NOT NULL CHECK(reserved_micros BETWEEN 1 AND 2000),
  created_at timestamptz default now()
);
