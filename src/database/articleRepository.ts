import database from "./database";
import { getWikipediaArticleUrl } from "../wiki/wikiUrl";

export function findReusableArticleByTitle(
  title: string,
): Article | undefined {
  return database
    .prepare(`
      SELECT
        id,
        title,
        wikipedia_url,
        created_at
      FROM articles
      WHERE title = ?
      ORDER BY id DESC
      LIMIT 1
    `)
    .get(title) as Article | undefined;
}

export function getLatestArticleId(): number {
  const row = database
    .prepare(`
      SELECT id
      FROM articles
      ORDER BY id DESC
      LIMIT 1
    `)
    .get() as { id: number } | undefined;

  return row?.id ?? 0;
}

export function shouldSaveArticleTitle(
  title: string,
  currentArticleId: number,
): boolean {
  const previousArticle =
    findReusableArticleByTitle(title);

  if (!previousArticle) {
    return true;
  }

  const distance =
    currentArticleId - previousArticle.id;

  return distance > 1000;
}
export interface Article {
  id: number;
  title: string;
  wikipedia_url: string;
  created_at: string;
  active: number;
  print_content: string | null;
  translated_content: string | null;
}

export interface ArticleLink {
  id: number;
  article_id: number;
  title: string;
  position: number;
}

export function createArticle(
  title: string,
): number {
  const wikipediaUrl =
    getWikipediaArticleUrl(title);

  const result = database
    .prepare(`
      INSERT INTO articles (
        title,
        wikipedia_url,
        active
      )
      VALUES (?, ?, 0)
    `)
    .run(title, wikipediaUrl);

  return Number(result.lastInsertRowid);
}

export interface CreateArticleWithLinksInput {
  title: string;
  printContent: string;
  links: readonly ArticleLinkInput[];
}

export function createArticleWithLinks(
  input: CreateArticleWithLinksInput,
): number {
  const transaction = database.transaction(
    (
      data: CreateArticleWithLinksInput,
    ) => {
      const wikipediaUrl =
        getWikipediaArticleUrl(data.title);

      const articleResult = database
        .prepare(`
          INSERT INTO articles (
            title,
            wikipedia_url,
            active,
            print_content
          )
          VALUES (?, ?, 0, ?)
        `)
        .run(
          data.title,
          wikipediaUrl,
          data.printContent,
        );

      const articleId =
        Number(articleResult.lastInsertRowid);

      const insertLink =
        database.prepare(`
          INSERT INTO article_links (
            article_id,
            title,
            position
          )
          VALUES (?, ?, ?)
        `);

      for (const link of data.links) {
        insertLink.run(
          articleId,
          link.title,
          link.position,
        );
      }

      return articleId;
    },
  );

  return transaction(input);
}

export function getNextArticle(
  articleId: number,
): Article | undefined {
  return database
    .prepare(`
      SELECT
        id,
        title,
        wikipedia_url,
        created_at,
        active,
        print_content,
        translated_content
      FROM articles
      WHERE id > ?
      ORDER BY id ASC
      LIMIT 1
    `)
    .get(articleId) as Article | undefined;
}

export function getPreviousArticle(
  articleId: number,
): Article | undefined {
  return database
    .prepare(`
      SELECT
        id,
        title,
        wikipedia_url,
        created_at,
        active,
        print_content,
        translated_content
      FROM articles
      WHERE id < ?
      ORDER BY id DESC
      LIMIT 1
    `)
    .get(articleId) as Article | undefined;
}

export function activateNextArticle(): Article | undefined {
  const activeArticle =
    getActiveArticle();

  if (!activeArticle) {
    return undefined;
  }

  const nextArticle =
    getNextArticle(activeArticle.id);

  if (!nextArticle) {
    return undefined;
  }

  activateArticle(nextArticle.id);

  return getArticleById(nextArticle.id);
}

export function activatePreviousArticle(): Article | undefined {
  const activeArticle =
    getActiveArticle();

  if (!activeArticle) {
    return undefined;
  }

  const previousArticle =
    getPreviousArticle(activeArticle.id);

  if (!previousArticle) {
    return undefined;
  }

  activateArticle(previousArticle.id);

  return getArticleById(previousArticle.id);
}

export function getActiveArticle(): Article | undefined {
  return database
    .prepare(`
      SELECT
        id,
        title,
        wikipedia_url,
        created_at,
        active,
        print_content,
        translated_content
      FROM articles
      WHERE active = 1
      LIMIT 1
    `)
    .get() as Article | undefined;
}

export function activateArticle(
  articleId: number,
): void {
  const transaction = database.transaction(
    (id: number) => {
      database
        .prepare(`
          UPDATE articles
          SET
            active = 0,
            print_content = NULL,
            translated_content = NULL
          WHERE active = 1
            AND id != ?
        `)
        .run(id);

      const result = database
        .prepare(`
          UPDATE articles
          SET active = 1
          WHERE id = ?
        `)
        .run(id);

      if (result.changes !== 1) {
        throw new Error(
          "Article not found: " + id,
        );
      }
    },
  );

  transaction(articleId);
}

export function getArticleById(
  id: number,
): Article | undefined {
  return database
    .prepare(`
      SELECT
        id,
        title,
        wikipedia_url,
        created_at,
        active,
        print_content,
        translated_content
      FROM articles
      WHERE id = ?
    `)
    .get(id) as Article | undefined;
}

export function addArticleLink(
  articleId: number,
  title: string,
  position: number,
): number {
  const result = database
    .prepare(`
      INSERT INTO article_links (
        article_id,
        title,
        position
      )
      VALUES (?, ?, ?)
    `)
    .run(articleId, title, position);

  return Number(result.lastInsertRowid);
}

export interface ArticleLinkInput {
  title: string;
  position: number;
}

export function addArticleLinks(
  articleId: number,
  links: readonly ArticleLinkInput[],
): void {
  const insert = database.prepare(`
    INSERT INTO article_links (
      article_id,
      title,
      position
    )
    VALUES (?, ?, ?)
  `);

  const insertMany = database.transaction(
    (
      items: readonly ArticleLinkInput[],
    ) => {
      for (const link of items) {
        insert.run(
          articleId,
          link.title,
          link.position,
        );
      }
    },
  );

  insertMany(links);
}

export function getArticleTranslatedContent(
  articleId: number,
): string | undefined {
  const row = database
    .prepare(`
      SELECT translated_content
      FROM articles
      WHERE id = ?
    `)
    .get(articleId) as
    | { translated_content: string | null }
    | undefined;

  return row?.translated_content ?? undefined;
}

export function getArticlePrintContent(
  articleId: number,
): string | undefined {
  const row = database
    .prepare(`
      SELECT print_content
      FROM articles
      WHERE id = ?
    `)
    .get(articleId) as
    | { print_content: string | null }
    | undefined;

  return row?.print_content ?? undefined;
}

export function getArticleLinks(
  articleId: number,
): readonly ArticleLink[] {
  return database
    .prepare(`
      SELECT
        id,
        article_id,
        title,
        position
      FROM article_links
      WHERE article_id = ?
      ORDER BY position ASC
    `)
    .all(articleId) as ArticleLink[];
}

export function updateArticlePrintContent(
  articleId: number,
  printContent: string,
): void {
  database
    .prepare(`
      UPDATE articles
      SET print_content = ?
      WHERE id = ?
    `)
    .run(printContent, articleId);
}

export function updateArticleTranslation(
  articleId: number,
  translatedContent: string,
): void {
  database
    .prepare(`
      UPDATE articles
      SET translated_content = ?
      WHERE id = ?
    `)
    .run(translatedContent, articleId);
}
