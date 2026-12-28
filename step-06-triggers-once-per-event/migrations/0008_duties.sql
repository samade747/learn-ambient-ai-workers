DO $$
DECLARE t text;
BEGIN
ALTER TABLE duties ADD COLUMN config jsonb, ADD COLUMN proposed jsonb;
GRANT UPDATE(config,proposed) ON duties TO ambient_step02_worker;
ALTER TABLE tasks ADD COLUMN duty_version integer;
FOREACH t IN ARRAY ARRAY['duty_versions','duty_events','duty_requests','duty_tasks'] LOOP
 EXECUTE format('CREATE TABLE %I(org_id text, seq integer, data jsonb NOT NULL, PRIMARY KEY(org_id,seq))',t);
 EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY scoped ON %I USING (org_id=current_setting(''app.org_id'',true)) WITH CHECK (org_id=current_setting(''app.org_id'',true))',t);
 EXECUTE format('GRANT SELECT,INSERT ON %I TO ambient_step02_worker',t);
 EXECUTE format('GRANT SELECT ON %I TO ambient_step02_check',t);
END LOOP;
END $$;
