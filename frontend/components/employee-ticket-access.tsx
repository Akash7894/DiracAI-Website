"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useAuth from "@/hooks/useAuth";
import { getEmployeeAccessToken } from "@/lib/auth-tokens";

export default function EmployeeTicketAccess({ children }: { children: React.ReactNode }) {
  const { authFetch } = useAuth("employee");
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function verify() {
      if (!getEmployeeAccessToken()) {
        router.replace("/login?mode=employee");
        return;
      }
      try {
        const response = await authFetch("/api/dashboard-role/", { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!response.ok) {
          router.replace("/login?mode=employee");
          return;
        }
        const { role } = await response.json();
        if (controller.signal.aborted) return;
        if (role === "hr") router.replace("/hr/dashboard");
        else setAllowed(true);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }

    void verify();
    return () => controller.abort();
  }, [authFetch, router]);

  if (error) return <p className="p-24" role="alert">Could not verify ticket access.</p>;
  if (!allowed) return <p className="p-24" role="status">Checking ticket access…</p>;
  return children;
}
