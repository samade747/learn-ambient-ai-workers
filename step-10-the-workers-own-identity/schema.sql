CREATE SCHEMA IF NOT EXISTS identity10;
CREATE TABLE IF NOT EXISTS identity10.workers(org text PRIMARY KEY, principal jsonb NOT NULL, rows jsonb NOT NULL DEFAULT '[]', version bigint NOT NULL DEFAULT 0);
INSERT INTO identity10.workers(org,principal)
SELECT o,jsonb_build_object('org',o,'actor','ledger-'||o,'owner',n,'company',c,'address',o||'@ledger.test','contact',lower(n)||'@ledger.test','limits',jsonb_build_object('task',250000,'duty',2000000,'company',10000000))
FROM (VALUES ('sunrise','Nadia','Sunrise Bakery'),('crescent','Bilal','Crescent Sweets')) v(o,n,c) ON CONFLICT DO NOTHING;
GRANT USAGE ON SCHEMA identity10 TO ambient_step02_worker;
GRANT SELECT,UPDATE(rows,version) ON identity10.workers TO ambient_step02_worker;
ALTER TABLE identity10.workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity10.workers FORCE ROW LEVEL SECURITY;
CREATE POLICY bakery ON identity10.workers USING(org=current_setting('app.org_id',true)) WITH CHECK(org=current_setting('app.org_id',true));
