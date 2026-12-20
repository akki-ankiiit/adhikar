PRAGMA foreign_keys=ON;
PRAGMA journal_mode=WAL;
PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS contractors(owner TEXT PRIMARY KEY, book TEXT NOT NULL CHECK(json_valid(book)), version INTEGER NOT NULL DEFAULT 0, sequence INTEGER NOT NULL DEFAULT 0);
-- Nested JSON preserves the exact customer/site, branding, measurements, rates and terms for each revision.
CREATE TABLE IF NOT EXISTS quotations(
 owner TEXT NOT NULL REFERENCES contractors(owner), id TEXT NOT NULL, number TEXT NOT NULL, created TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1, status TEXT NOT NULL DEFAULT 'Draft', archived INTEGER DEFAULT 0, reusable INTEGER DEFAULT 0,
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot)), totals TEXT, PRIMARY KEY(owner,id), UNIQUE(owner,number));
CREATE TABLE IF NOT EXISTS documents(owner TEXT NOT NULL,id TEXT NOT NULL,pdf BLOB NOT NULL,PRIMARY KEY(owner,id),FOREIGN KEY(owner,id) REFERENCES quotations(owner,id) ON DELETE CASCADE);
