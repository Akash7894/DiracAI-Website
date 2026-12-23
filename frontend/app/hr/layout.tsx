import CompanyAccessGate from "@/components/admin/CompanyAccessGate";

export default function HRLayout({ children }: { children: React.ReactNode }) {
  return <CompanyAccessGate panel="hr">{children}</CompanyAccessGate>;
}
