CREATE TABLE IF NOT EXISTS processes (
 process_id text PRIMARY KEY, client text NOT NULL, month text NOT NULL, worker_id text NOT NULL,
 definition text NOT NULL, conversation text, authorized_by text, status text NOT NULL, report_hash text, report text, reason text
);
CREATE TABLE IF NOT EXISTS process_events(event_id text PRIMARY KEY,process_id text,kind text,body text);
CREATE TABLE IF NOT EXISTS web_events(event_id text PRIMARY KEY,status text,attempts integer,body text);
CREATE TABLE IF NOT EXISTS publications(key text PRIMARY KEY,process_id text,report_hash text,report text);
CREATE TABLE IF NOT EXISTS used_review_tokens(token_id text PRIMARY KEY,process_id text,decision text,delivered integer DEFAULT 0);
CREATE TABLE IF NOT EXISTS step_runs(key text PRIMARY KEY,n integer);
