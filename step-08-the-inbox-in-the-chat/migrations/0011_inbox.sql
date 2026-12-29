DO $$ BEGIN
CREATE TABLE intake.private_notes(org_id text,person text,note text NOT NULL,PRIMARY KEY(org_id,person));
INSERT INTO intake.private_notes VALUES ('sunrise','Nadia','Dr. Haroon, 11:00, Thursday');
ALTER TABLE intake.private_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE intake.private_notes FORCE ROW LEVEL SECURITY;
CREATE POLICY private_owner ON intake.private_notes FOR SELECT USING (org_id=current_setting('app.org_id',true) AND person=current_setting('app.owner',true));
GRANT SELECT ON intake.private_notes TO ambient_step02_worker;
END $$;
