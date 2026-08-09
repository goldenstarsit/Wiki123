export interface WikipediaArticleLink {
  readonly title: string;
}

export interface WikipediaArticle {
  readonly pageId: number;
  readonly title: string;
  readonly extract: string;
  readonly url: string;
  readonly links: readonly WikipediaArticleLink[];
}
