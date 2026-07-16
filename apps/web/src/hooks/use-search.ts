"use client";

import { useQuery } from "@tanstack/react-query";
import type { SearchResults } from "@flowboard/shared";
import { api } from "@/lib/api";

export function useSearch(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: ["search", trimmed],
    queryFn: async () => {
      const { data } = await api.get<SearchResults>("/search", { params: { q: trimmed } });
      return data;
    },
    enabled: trimmed.length > 0,
    staleTime: 10_000,
  });
}
