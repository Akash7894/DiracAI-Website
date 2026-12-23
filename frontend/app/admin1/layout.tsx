import CompanyAccessGate from "@/components/admin/CompanyAccessGate";

export default function Admin1Layout({ children }: { children: React.ReactNode }) {
  return (
    <CompanyAccessGate>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-purple-50/10">
        {children}
      </div>
    </CompanyAccessGate>
  );
}
