"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function EmployeePrivateProjectsLandingPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/employee/dashboard?tab=projects");
  }, [router]);

  return (
    <div className="min-h-screen pt-24 flex flex-col items-center justify-center bg-slate-50 text-slate-500 text-sm">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent mb-3" />
      Redirecting to Private Projects...
    </div>
  );
}

