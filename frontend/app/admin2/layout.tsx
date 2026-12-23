import CompanyAccessGate from "@/components/admin/CompanyAccessGate";

export default function Admin2Layout({ children }: { children: React.ReactNode }) {
  return <CompanyAccessGate>{children}</CompanyAccessGate>;
}
