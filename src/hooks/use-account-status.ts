"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchAccountStatus } from "@/lib/safety";

/** Blocked / admin / posts today for the signed-in person. Pass null when signed out. */
export function useAccountStatus(userId: string | null) {
  return useQuery({
    queryKey: ["account-status", userId],
    queryFn: fetchAccountStatus,
    enabled: !!userId,
    staleTime: 60_000,
  });
}
