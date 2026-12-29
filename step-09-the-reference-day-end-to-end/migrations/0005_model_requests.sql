CREATE TABLE IF NOT EXISTS ambient_step03_requests (
 request_id text PRIMARY KEY,
 tenant text NOT NULL,
 duty text NOT NULL,
 provider text NOT NULL,
 model_id text NOT NULL,
 model_version text NOT NULL,
 evidence text NOT NULL CHECK(evidence IN ('recorded','live')),
 started_at timestamptz NOT NULL DEFAULT current_timestamp,
 completed_at timestamptz,
 status text NOT NULL CHECK(status IN ('started','accepted','unqualified','budget','invalid','timeout','failed')),
 input_tokens integer CHECK (input_tokens >= 0),
 output_tokens integer CHECK (output_tokens >= 0),
 cost_usd numeric(18,10) CHECK(cost_usd >= 0)
);
