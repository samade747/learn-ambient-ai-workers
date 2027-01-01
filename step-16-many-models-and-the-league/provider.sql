CREATE TABLE isolation16.routing(org text PRIMARY KEY,allowed text[] NOT NULL,qualified text[] NOT NULL,ref text);
INSERT INTO isolation16.routing VALUES
('sunrise','{workers-ai,cpu}','{workers-ai,cpu}','SUNRISE_V1'),
('crescent','{cpu}','{cpu}','CRESCENT_BYOK');
CREATE TABLE isolation16.egress(org text NOT NULL,id text PRIMARY KEY,provider text NOT NULL,at timestamptz DEFAULT clock_timestamp(),ref text);
ALTER TABLE isolation16.routing ENABLE ROW LEVEL SECURITY;
ALTER TABLE isolation16.egress ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON isolation16.routing USING(org=current_setting('app.org_id',true));
CREATE POLICY tenant ON isolation16.egress USING(org=current_setting('app.org_id',true));
GRANT SELECT ON isolation16.routing, isolation16.egress TO ambient_worker16;
GRANT INSERT ON isolation16.egress TO ambient_worker16;
