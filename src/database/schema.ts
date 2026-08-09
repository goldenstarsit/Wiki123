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
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    active INTEGER NOT NULL DEFAULT 0,
    print_content TEXT,
    translated_content TEXT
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

/*
 * Existing database migrations.
 */

function addColumnIfMissing(
  column: string,
  definition: string,
): void {
  try {
    database.exec(`
      ALTER TABLE articles
      ADD COLUMN ${column} ${definition}
    `);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : String(error);

    if (
      !message.includes(
        `duplicate column name: ${column}`,
      )
    ) {
      throw error;
    }
  }
}

addColumnIfMissing(
  "active",
  "INTEGER NOT NULL DEFAULT 0",
);

addColumnIfMissing(
  "print_content",
  "TEXT",
);

addColumnIfMissing(
  "translated_content",
  "TEXT",
);

/*
 * There must never be more than one active article.
 *
 * First normalize existing data so the latest article
 * becomes the only active article.
 */

database.exec(`
  UPDATE articles
  SET
    active = 0,
    print_content = NULL,
    translated_content = NULL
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
  database
    .prepare(`
      UPDATE articles
      SET active = 1
      WHERE id = ?
    `)
    .run(latestArticle.id);
}

/*
 * Enforce exactly one active article at the database level.
 */

database.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS
    idx_articles_single_active
    ON articles(active)
    WHERE active = 1;
`);

console.log(
  "Database schema initialized successfully",
);

database.close();
