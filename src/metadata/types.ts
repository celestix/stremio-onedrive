export interface Meta {
  name: string;
  year?: string;
}

export type ContentType = "movie" | "series";

export interface MetaProviderInput {
  type: ContentType;
  id: string; // base id without :season:episode
}
