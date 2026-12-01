"use client";

import React, { useEffect, useState } from "react";
import AdminSidebar from "@/components/admin/AdminSidebar";
import EmployeeTicketManagement from "@/components/admin/EmployeeTicketManagement";
import { API_URL } from "@/lib/config";
import useAuth from "@/hooks/useAuth";

function AdminTicketsContent() {
  const auth = useAuth();
  const [employees, setEmployees] = useState<any[]>([]);

  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const response = await auth.authFetch(`${API_URL}/api/employees/`, {
          method: "GET",
        });

        if (!response.ok) return;

        const data = await response.json();
        const result = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
            ? data.results
            : [];

        setEmployees(result.filter((e: any) => e?.id && String(e?.status || "").toLowerCase() === "active"));
      } catch (error) {
        console.error("Failed to load employees for tickets page:", error);
      }
    };

    loadEmployees();
  }, [auth]);

  const username = (auth as any)?.user?.username || (auth as any)?.user?.name || "Admin";

  return (
    <div className="relative min-h-screen bg-slate-50/70 flex">
      {/* Left Admin Sidebar */}
      <AdminSidebar username={username} />

      {/* Main Content Area (Offset below site fixed header top-[72px] with pt-24) */}
      <div className="flex-1 lg:pl-64 transition-all duration-300 w-full min-w-0 pt-24 pb-16">
        <div className="container mx-auto px-4 md:px-8">
          <EmployeeTicketManagement employees={employees} />
        </div>
      </div>
    </div>
  );
}

export default function AdminTicketsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">

          <p className="text-sm font-medium">Loading tickets...</p>

        </div>
      }
    >
      <AdminTicketsContent />
    </React.Suspense>
  );
}

