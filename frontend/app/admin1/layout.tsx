"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useAuth from "@/hooks/useAuth";
import { getAdminAccessToken, cleanLegacyAuthData } from "@/lib/auth-tokens";

// Simple layout — no sidebar. Navigation is handled by the horizontal tab bar inside each page.
export default function Admin1Layout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const auth = useAuth("admin");

  useEffect(() => {
    cleanLegacyAuthData();
    if (auth.adminLoading || (auth as any).isLoggingOut) return;
    const token = getAdminAccessToken();
    if (!token) {
      router.replace("/login?mode=admin");
      return;
    }
  }, [auth.adminLoading, (auth as any).isLoggingOut, router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-purple-50/10">
      {children}
    </div>
  );
}
