DO $$
BEGIN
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
GRANT SELECT,INSERT,UPDATE,DELETE ON intake.corrections TO ambient_step02_worker;
END $$;
