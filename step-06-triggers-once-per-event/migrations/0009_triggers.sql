DO $$
DECLARE t text;
BEGIN
CREATE SCHEMA intake;
GRANT USAGE ON SCHEMA intake TO ambient_step02_worker,ambient_step02_check;
CREATE TABLE intake.event_keys(org_id text,id text,stream text NOT NULL,status text NOT NULL CHECK(status IN ('processing','done')),lease bigint NOT NULL,claim text NOT NULL,body jsonb NOT NULL,PRIMARY KEY(org_id,id));
CREATE TABLE intake.drafts(org_id text,id text,stream text NOT NULL,task text NOT NULL,body jsonb NOT NULL,PRIMARY KEY(org_id,id));
CREATE TABLE intake.inbox(org_id text,id text,notify boolean NOT NULL,PRIMARY KEY(org_id,id),FOREIGN KEY(org_id,id) REFERENCES intake.drafts);
CREATE TABLE intake.runs(org_id text,id text,stream text NOT NULL,report jsonb NOT NULL,PRIMARY KEY(org_id,id));
FOREACH t IN ARRAY ARRAY['event_keys','drafts','inbox','runs'] LOOP
 EXECUTE format('ALTER TABLE intake.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('ALTER TABLE intake.%I FORCE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY scoped ON intake.%I USING (org_id=current_setting(''app.org_id'',true)) WITH CHECK (org_id=current_setting(''app.org_id'',true))',t);
 EXECUTE format('GRANT SELECT,INSERT ON intake.%I TO ambient_step02_worker',t);
 EXECUTE format('GRANT SELECT ON intake.%I TO ambient_step02_check',t);
END LOOP;
GRANT UPDATE(status,lease,claim) ON intake.event_keys TO ambient_step02_worker;
END $$;
