import type { SearchResults } from "@flowboard/shared";
import { api } from "./client";

export const searchApi = {
  async search(query: string): Promise<SearchResults> {
    const { data } = await api.get<SearchResults>("/search", { params: { q: query } });
    return data;
  },
};
