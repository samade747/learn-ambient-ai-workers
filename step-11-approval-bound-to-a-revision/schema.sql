CREATE SCHEMA IF NOT EXISTS approval11;
CREATE TABLE IF NOT EXISTS approval11.books(org text NOT NULL,scenario text NOT NULL,version bigint NOT NULL DEFAULT 0,state jsonb NOT NULL,PRIMARY KEY(org,scenario));
ALTER TABLE approval11.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval11.books FORCE ROW LEVEL SECURITY;
CREATE POLICY same_company ON approval11.books USING(org=current_setting('app.org_id',true)) WITH CHECK(org=current_setting('app.org_id',true));
GRANT USAGE ON SCHEMA approval11 TO ambient_step02_worker;
GRANT SELECT,INSERT,UPDATE(state,version) ON approval11.books TO ambient_step02_worker;
