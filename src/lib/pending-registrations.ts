import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listarPendentes } from "@/lib/cadastros.functions";
import { supabase } from "@/integrations/supabase/client";

/** Shared admin-only cache; never loads client records from the topbar. */
export function usePendingRegistrations(admin: boolean) {
  const listPending = useServerFn(listarPendentes);
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    if (!admin) return;
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active) setUserId(data.user?.id ?? null);
    });
    return () => { active = false; };
  }, [admin]);
  return useQuery({
    queryKey: ["admin-cadastros-pendentes", userId],
    enabled: admin && Boolean(userId),
    queryFn: () => listPending(),
    staleTime: 30_000,
    refetchInterval: 45_000,
    refetchOnWindowFocus: "always",
  });
}