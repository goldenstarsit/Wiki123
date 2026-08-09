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
        wikipedia_url
      )
      VALUES (?, ?)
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
            print_content
          )
          VALUES (?, ?, ?)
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
