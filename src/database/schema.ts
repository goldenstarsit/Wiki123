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



/*
 * Active article migration.
 *
 * Exactly one article may be active.
 * Only the active article is allowed to retain article content.
 */
try {
  database.exec(`
    ALTER TABLE articles
    ADD COLUMN active INTEGER NOT NULL DEFAULT 0
  `);
} catch (error) {
  const message =
    error instanceof Error
      ? error.message
      : String(error);

  if (!message.includes("duplicate column name: active")) {
    throw error;
  }
}

database.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS
    idx_articles_single_active
    ON articles(active)
    WHERE active = 1;
`);

const latestArticle = database
  .prepare(`
    SELECT id
    FROM articles
    ORDER BY id DESC
    LIMIT 1
  `)
  .get() as { id: number } | undefined;

if (latestArticle) {
  database.exec(`
    UPDATE articles
    SET
      active = 0,
      print_content = NULL,
      translated_content = NULL
    WHERE active = 1;
  `);

  database
    .prepare(`
      UPDATE articles
      SET active = 1
      WHERE id = ?
    `)
    .run(latestArticle.id);
}

console.log("Active article migration initialized");

database.close();
