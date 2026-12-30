CREATE SCHEMA isolation;
CREATE TABLE isolation.books(org text NOT NULL,scenario text NOT NULL,seq bigint NOT NULL,state jsonb NOT NULL,PRIMARY KEY(org,scenario));
ALTER TABLE isolation.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE isolation.books FORCE ROW LEVEL SECURITY;
CREATE POLICY company ON isolation.books USING(org=current_setting('app.org_id',true)) WITH CHECK(org=current_setting('app.org_id',true));
GRANT USAGE ON SCHEMA isolation TO ambient_worker12;
GRANT SELECT,INSERT,UPDATE(seq,state) ON isolation.books TO ambient_worker12;
