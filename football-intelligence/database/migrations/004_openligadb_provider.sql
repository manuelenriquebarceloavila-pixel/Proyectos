ALTER TABLE providers DROP CONSTRAINT IF EXISTS providers_code_check;
ALTER TABLE providers ADD CONSTRAINT providers_code_check
 CHECK (code IN ('api-football','football-data','thesportsdb','openligadb'));
INSERT INTO providers(code,name) VALUES('openligadb','OpenLigaDB') ON CONFLICT(code) DO NOTHING;
