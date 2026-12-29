DO $$
DECLARE t text;
BEGIN
CREATE TABLE duties(org_id text, duty text, PRIMARY KEY(org_id,duty));
CREATE TABLE tasks(org_id text, id text, rev integer NOT NULL, duty text NOT NULL, PRIMARY KEY(org_id,id), FOREIGN KEY(org_id,duty) REFERENCES duties);
CREATE TABLE task_revisions(org_id text,id text,rev integer,detail jsonb NOT NULL,PRIMARY KEY(org_id,id,rev),FOREIGN KEY(org_id,id) REFERENCES tasks);
CREATE TABLE event_keys(org_id text,id text,event text,PRIMARY KEY(org_id,id,event),FOREIGN KEY(org_id,id) REFERENCES tasks);
CREATE TABLE drafts(org_id text,id text,rev integer,body jsonb NOT NULL,PRIMARY KEY(org_id,id,rev),FOREIGN KEY(org_id,id,rev) REFERENCES task_revisions);
FOREACH t IN ARRAY ARRAY['duties','tasks','task_revisions','event_keys','drafts'] LOOP
EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
EXECUTE format('CREATE POLICY scoped ON %I USING (org_id=current_setting(''app.org_id'',true)) WITH CHECK (org_id=current_setting(''app.org_id'',true))',t);
EXECUTE format('GRANT SELECT,INSERT ON %I TO ambient_step02_worker',t);
EXECUTE format('GRANT SELECT ON %I TO ambient_step02_check',t);
END LOOP;
GRANT UPDATE(rev) ON tasks TO ambient_step02_worker;
END $$;
