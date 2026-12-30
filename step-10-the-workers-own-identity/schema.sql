CREATE SCHEMA IF NOT EXISTS identity10;
CREATE TABLE IF NOT EXISTS identity10.workers(org text PRIMARY KEY, principal jsonb NOT NULL, rows jsonb NOT NULL DEFAULT '[]', version bigint NOT NULL DEFAULT 0);
INSERT INTO identity10.workers(org,principal)
SELECT o,jsonb_build_object('org',o,'actor','ledger-'||o,'owner',n,'company',c,'address',o||'@ledger.test','contact',lower(n)||'@ledger.test','limits',jsonb_build_object('task',250000,'duty',2000000,'company',10000000))
FROM (VALUES ('sunrise','Nadia','Sunrise Bakery'),('crescent','Bilal','Crescent Sweets')) v(o,n,c) ON CONFLICT DO NOTHING;
GRANT USAGE ON SCHEMA identity10 TO ambient_worker10;
GRANT SELECT,UPDATE(rows,version) ON identity10.workers TO ambient_worker10;
ALTER TABLE identity10.workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity10.workers FORCE ROW LEVEL SECURITY;
CREATE POLICY bakery ON identity10.workers USING(org=current_setting('app.org_id',true)) WITH CHECK(org=current_setting('app.org_id',true));
CREATE SCHEMA intake; GRANT USAGE ON SCHEMA intake TO ambient_worker10;
CREATE TABLE IF NOT EXISTS intake.corrections (
 org_id text NOT NULL, person text NOT NULL, supplier text NOT NULL,
 preference text NOT NULL CHECK(preference='exclude-early'),
 provenance text NOT NULL CHECK(provenance='owner-confirmed'),
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '30 days',
 PRIMARY KEY(org_id,person,supplier),
 CHECK(expires_at>created_at AND expires_at<=created_at+interval '30 days')
);
ALTER TABLE intake.corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE intake.corrections FORCE ROW LEVEL SECURITY;
CREATE POLICY person_scope ON intake.corrections USING(org_id=current_setting('app.org_id',true) AND person=current_setting('app.owner',true)) WITH CHECK(org_id=current_setting('app.org_id',true) AND person=current_setting('app.owner',true));
GRANT SELECT,INSERT,UPDATE,DELETE ON intake.corrections TO ambient_worker10;
