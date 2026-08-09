import database from "./database";


database.exec(`
  CREATE TABLE IF NOT EXISTS migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    wikipedia_url TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS article_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    article_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    position INTEGER NOT NULL,

    FOREIGN KEY (article_id)
      REFERENCES articles(id)
      ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS
    idx_article_links_article_id
    ON article_links(article_id);

  CREATE INDEX IF NOT EXISTS
    idx_article_links_title
    ON article_links(title);
`);

console.log("Database schema initialized successfully");

database.close();
