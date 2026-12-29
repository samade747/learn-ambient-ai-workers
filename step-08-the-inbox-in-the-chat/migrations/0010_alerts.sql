DO $$
DECLARE t text;
BEGIN
CREATE TABLE intake.alert_tasks(org_id text,stream text,task text,PRIMARY KEY(org_id,stream,task));
CREATE TABLE intake.alert_revisions(org_id text,stream text,task text,rev int CHECK(rev>0),body jsonb NOT NULL,PRIMARY KEY(org_id,stream,task,rev),FOREIGN KEY(org_id,stream,task) REFERENCES intake.alert_tasks);
CREATE TABLE intake.alerts(org_id text,stream text,task text,rev int,delivery text NOT NULL,PRIMARY KEY(org_id,stream,task,rev),UNIQUE(org_id,stream,delivery),FOREIGN KEY(org_id,stream,task,rev) REFERENCES intake.alert_revisions);
CREATE TABLE intake.alert_trials(org_id text,id text,body jsonb NOT NULL,PRIMARY KEY(org_id,id));
FOREACH t IN ARRAY ARRAY['alert_tasks','alert_revisions','alerts','alert_trials'] LOOP
 EXECUTE format('ALTER TABLE intake.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('ALTER TABLE intake.%I FORCE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY scoped ON intake.%I USING (org_id=current_setting(''app.org_id'',true)) WITH CHECK (org_id=current_setting(''app.org_id'',true))',t);
 EXECUTE format('GRANT SELECT,INSERT ON intake.%I TO ambient_step02_worker',t);
 EXECUTE format('GRANT SELECT ON intake.%I TO ambient_step02_check',t);
END LOOP;
END $$;
