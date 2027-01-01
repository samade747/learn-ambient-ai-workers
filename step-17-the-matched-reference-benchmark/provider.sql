CREATE TABLE isolation17.routing(org text PRIMARY KEY,allowed text[] NOT NULL,qualified text[] NOT NULL,ref text);
INSERT INTO isolation17.routing VALUES
('sunrise','{workers-ai,cpu}','{workers-ai,cpu}','SUNRISE_V1'),
('crescent','{cpu}','{cpu}','CRESCENT_BYOK');
CREATE TABLE isolation17.egress(org text NOT NULL,id text PRIMARY KEY,provider text NOT NULL,at timestamptz DEFAULT clock_timestamp(),ref text);
ALTER TABLE isolation17.routing ENABLE ROW LEVEL SECURITY;
ALTER TABLE isolation17.egress ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON isolation17.routing USING(org=current_setting('app.org_id',true));
CREATE POLICY tenant ON isolation17.egress USING(org=current_setting('app.org_id',true));
GRANT SELECT ON isolation17.routing, isolation17.egress TO ambient_worker17;
GRANT INSERT ON isolation17.egress TO ambient_worker17;
