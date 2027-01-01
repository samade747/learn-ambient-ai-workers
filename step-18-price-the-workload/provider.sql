CREATE TABLE isolation18.routing(org text PRIMARY KEY,allowed text[] NOT NULL,qualified text[] NOT NULL,ref text);
INSERT INTO isolation18.routing VALUES
('sunrise','{workers-ai,cpu}','{workers-ai,cpu}','SUNRISE_V1'),
('crescent','{cpu}','{cpu}','CRESCENT_BYOK');
CREATE TABLE isolation18.egress(org text NOT NULL,id text PRIMARY KEY,provider text NOT NULL,at timestamptz DEFAULT clock_timestamp(),ref text);
ALTER TABLE isolation18.routing ENABLE ROW LEVEL SECURITY;
ALTER TABLE isolation18.egress ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON isolation18.routing USING(org=current_setting('app.org_id',true));
CREATE POLICY tenant ON isolation18.egress USING(org=current_setting('app.org_id',true));
GRANT SELECT ON isolation18.routing, isolation18.egress TO ambient_worker18;
GRANT INSERT ON isolation18.egress TO ambient_worker18;
