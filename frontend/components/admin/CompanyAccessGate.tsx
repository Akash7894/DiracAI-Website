"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useAuth from "@/hooks/useAuth";
import { CompanyAccess } from "@/context/CompanyAccess";
import { getAdminAccessToken, getEmployeeAccessToken } from "@/lib/auth-tokens";

export default function CompanyAccessGate({
  children,
  panel = "admin",
}: { children: React.ReactNode; panel?: "admin" | "hr" }) {
  const { authFetch } = useAuth();
  const router = useRouter();
  const [role, setRole] = useState<"admin" | "hr" | "denied" | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        if (panel === "admin" && getAdminAccessToken()) {
          const response = await authFetch("/api/dashboard-role/", {}, "admin");
          if (response.ok && (await response.json()).role === "admin") {
            if (active) { setRole("admin"); setError(false); }
            return;
          }
        }
        if (getEmployeeAccessToken()) {
          const response = await authFetch("/api/dashboard-role/", {}, "employee");
          if (response.ok && (await response.json()).role === "hr") {
            if (active) { setRole("hr"); setError(false); }
            return;
          }
        }
        if (active) { setRole("denied"); setError(false); }
      } catch {
        if (active) { setRole(null); setError(true); }
      }
    }
    void verify();
    const timer = window.setInterval(verify, 15000);
    window.addEventListener("focus", verify);
    window.addEventListener("authChanged", verify);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", verify);
      window.removeEventListener("authChanged", verify);
    };
  }, [authFetch, panel]);

  useEffect(() => {
    if (role === "hr" && panel !== "hr") router.replace("/hr/dashboard");
    if (role === "denied") router.replace(getEmployeeAccessToken() ? "/employee/dashboard" : "/login");
  }, [role, panel, router]);

  if (error) return <p role="alert" className="p-24">Could not verify dashboard access.</p>;
  if (role !== panel) {
    return <p role="status" className="p-24">Checking dashboard access…</p>;
  }
  return <CompanyAccess.Provider value={panel}>{children}</CompanyAccess.Provider>;
}
