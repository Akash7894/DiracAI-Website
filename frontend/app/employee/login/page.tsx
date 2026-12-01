"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function EmployeeLoginPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/login?mode=employee");
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-secondary/20 p-4">
      <div className="text-center text-muted-foreground">
        Redirecting to login...
      </div>
    </div>
  );
}
