CREATE TABLE isolation19.routing(org text PRIMARY KEY,allowed text[] NOT NULL,qualified text[] NOT NULL,ref text);
INSERT INTO isolation19.routing VALUES
('sunrise','{workers-ai,cpu}','{workers-ai,cpu}','SUNRISE_V1'),
('crescent','{cpu}','{cpu}','CRESCENT_BYOK');
CREATE TABLE isolation19.egress(org text NOT NULL,id text PRIMARY KEY,provider text NOT NULL,at timestamptz DEFAULT clock_timestamp(),ref text);
ALTER TABLE isolation19.routing ENABLE ROW LEVEL SECURITY;
ALTER TABLE isolation19.egress ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON isolation19.routing USING(org=current_setting('app.org_id',true));
CREATE POLICY tenant ON isolation19.egress USING(org=current_setting('app.org_id',true));
GRANT SELECT ON isolation19.routing, isolation19.egress TO ambient_worker19;
GRANT INSERT ON isolation19.egress TO ambient_worker19;
