CREATE TABLE IF NOT EXISTS workers (
  id text PRIMARY KEY,
  role_contract text NOT NULL,
  current_release text NOT NULL
);
CREATE TABLE IF NOT EXISTS releases (
  worker_id text NOT NULL REFERENCES workers(id),
  version text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT current_timestamp,
  PRIMARY KEY (worker_id, version)
);
INSERT INTO workers (id,role_contract,current_release)
VALUES ('brightline-ap','ap-v1','33.1') ON CONFLICT DO NOTHING;
INSERT INTO releases (worker_id,version)
VALUES ('brightline-ap','33.1') ON CONFLICT DO NOTHING;
