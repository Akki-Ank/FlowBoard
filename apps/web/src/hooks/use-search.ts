"use client";

import { useQuery } from "@tanstack/react-query";
import { searchApi } from "@/services/api";

export function useSearch(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: ["search", trimmed],
    queryFn: () => searchApi.search(trimmed),
    enabled: trimmed.length > 0,
    staleTime: 10_000,
  });
}
