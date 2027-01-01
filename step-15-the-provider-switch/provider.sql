CREATE TABLE isolation15.routing(org text PRIMARY KEY,allowed text[] NOT NULL,qualified text[] NOT NULL,ref text);
INSERT INTO isolation15.routing VALUES
('sunrise','{workers-ai,cpu}','{workers-ai,cpu}','SUNRISE_V1'),
('crescent','{cpu}','{cpu}','CRESCENT_BYOK');
CREATE TABLE isolation15.egress(org text NOT NULL,id text PRIMARY KEY,provider text NOT NULL,at timestamptz DEFAULT clock_timestamp(),ref text);
ALTER TABLE isolation15.routing ENABLE ROW LEVEL SECURITY;
ALTER TABLE isolation15.egress ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON isolation15.routing USING(org=current_setting('app.org_id',true));
CREATE POLICY tenant ON isolation15.egress USING(org=current_setting('app.org_id',true));
GRANT SELECT ON isolation15.routing, isolation15.egress TO ambient_worker15;
GRANT INSERT ON isolation15.egress TO ambient_worker15;
