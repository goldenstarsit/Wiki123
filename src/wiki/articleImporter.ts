import {
  createArticleWithLinks,
  getLatestArticleId,
  shouldSaveArticleTitle,
  activateArticle,
} from "../database/articleRepository";

import {
  fetchWikipediaArticle,
} from "./wikipediaClient";

export async function importWikipediaArticle(
  title: string,
): Promise<number> {
  const article =
    await fetchWikipediaArticle(title);

  const currentArticleId =
    getLatestArticleId();

  if (
    !shouldSaveArticleTitle(
      article.title,
      currentArticleId,
    )
  ) {
    throw new Error(
      "Article recently imported: " +
        article.title,
    );
  }

  const articleId =
    createArticleWithLinks({
      title: article.title,
      printContent: article.extract,
      links: article.links.map(
      (link, index) => ({
        title: link.title,
        position: index + 1,
      }),
    ),
  });

  activateArticle(articleId);

  return articleId;
}
