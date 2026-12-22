"use client";

/**
 * useAuthGuard
 * Call at the top of any protected page/component.
 * If the user is not authenticated, redirects to /login?return=<current path>.
 */

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export function useAuthGuard() {
  const { isLoggedIn, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading || isLoggedIn) return;
    router.replace(`/login?return=${encodeURIComponent(pathname)}`);
  }, [loading, isLoggedIn, router, pathname]);

  return { ready: !loading && isLoggedIn, loading };
}
