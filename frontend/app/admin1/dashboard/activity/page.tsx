"use client";

import { Fragment, Suspense, useEffect, useState } from "react";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import useAuth from "@/hooks/useAuth";

type Activity = {
  id: number;
  actor: number | null;
  employee_id_snapshot: string;
  employee_name: string;
  role: string;
  module: string;
  activity_type: string;
  description: string;
  entity_id: string;
  created_at: string;
  activity_status: string;
  ip_address: string | null;
  device: string;
  session_correlation: string;
  changes: Record<string, unknown>;
};

const emptyFilters = { search: "", role: "", module: "", activity_type: "", activity_status: "", from: "", to: "" };
const columns = ["Employee ID", "Employee Name", "User Role", "Module", "Activity Type", "Action Details", "Date and Time", "Activity Status", ""];
const pageSize = 10;

function ActivityInfo() {
  const { authFetch } = useAuth("admin");
  const [filters, setFilters] = useState(emptyFilters);
  const [applied, setApplied] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{
    results: Activity[];
    count: number;
    previous: string | null;
    next: string | null;
  }>();
  const [detail, setDetail] = useState<Activity | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const query = new URLSearchParams({ page: String(page) });
    for (const [key, value] of Object.entries(applied)) if (value.trim()) query.set(key, value.trim());
    authFetch(`/api/admin/activity/?${query}`, { signal: controller.signal, cache: "no-store" })
      .then(response => {
        if (!response.ok) throw new Error("Could not load activity records.");
        return response.json();
      })
      .then(value => { if (!controller.signal.aborted) setResult(value); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [applied, page, authFetch, reload]);

  const count = result?.count ?? 0;
  const totalPages = Math.ceil(count / pageSize);
  const firstRecord = count ? (page - 1) * pageSize + 1 : 0;
  const lastRecord = count ? firstRecord + (result?.results.length ?? 0) - 1 : 0;
  const pageNumbers = [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter(number => number >= 1 && number <= totalPages)
    .sort((left, right) => left - right);

  return (
    <>
      <AdminSidebar />
      <main className="min-h-screen bg-slate-50 px-5 pb-12 pt-24 lg:pl-72">
        <h1 className="mb-5 text-3xl font-bold">Activity Info</h1>
        <form className="mb-5 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2 xl:grid-cols-4" onSubmit={event => {
          event.preventDefault();
          setPage(1);
          setApplied({ ...filters });
        }}>
          {([
            ["search", "Employee name or ID", "search"], ["module", "Module", "text"],
            ["activity_type", "Activity type", "text"], ["from", "From date", "date"], ["to", "To date", "date"],
          ] as const).map(([field, label, type]) => (
            <label key={field} className="space-y-1 text-sm">
              <span>{label}</span>
              <Input type={type} value={filters[field]} onChange={event => setFilters({ ...filters, [field]: event.target.value })} />
            </label>
          ))}
          {([
            ["role", "User role", ["admin", "hr", "employee", "user", "anonymous"]],
            ["activity_status", "Activity status", ["success", "failure"]],
          ] as const).map(([field, label, options]) => (
            <label key={field} className="space-y-1 text-sm">
              <span>{label}</span>
              <select className="block h-10 w-full rounded-md border bg-white px-3" value={filters[field]} onChange={event => setFilters({ ...filters, [field]: event.target.value })}>
                <option value="">All</option>
                {options.map(value => <option key={value}>{value}</option>)}
              </select>
            </label>
          ))}
          <div className="flex items-end gap-2">
            <Button type="submit">Apply filters</Button>
            <Button type="button" variant="outline" onClick={() => { setFilters(emptyFilters); setApplied(emptyFilters); setPage(1); }}>Reset</Button>
          </div>
        </form>
        <div className="overflow-x-auto rounded-xl border bg-white">
          {loading ? <p role="status" className="p-5">Loading activities…</p> :
            error ? <div className="p-5"><p role="alert">{error}</p><Button variant="outline" onClick={() => setReload(value => value + 1)}>Retry</Button></div> :
            !result?.results.length ? <p className="p-5">No activities match the current filters.</p> : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100">
                <tr>{columns.map((column, index) => <th scope="col" key={index} className="px-3 py-3">{column || "Details"}</th>)}</tr>
              </thead>
              <tbody>
                {result.results.map(item => (
                  <tr key={item.id} className="border-t">
                    {[item.employee_id_snapshot, item.employee_name, item.role, item.module, item.activity_type, item.description, new Date(item.created_at).toLocaleString()].map((value, index) => <td className="px-3 py-2" key={index}>{value || "—"}</td>)}
                    <td className="px-3 py-2"><Badge variant="secondary">{item.activity_status}</Badge></td>
                    <td className="px-3 py-2"><Button size="sm" variant="ghost" onClick={() => setDetail(item)}>View details</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!loading && !error && result && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm text-slate-600">Showing {firstRecord}–{lastRecord} of {count} records</p>
            {totalPages > 0 && (
              <nav aria-label="Activity pagination" className="flex flex-wrap items-center gap-1.5">
                <Button variant="outline" size="sm" disabled={!result.previous} onClick={() => setPage(page - 1)}>Previous</Button>
                {pageNumbers.map((number, index) => (
                  <Fragment key={number}>
                    {index > 0 && number > pageNumbers[index - 1] + 1 && <span aria-hidden="true" className="px-1 text-slate-600">…</span>}
                    <Button variant={number === page ? "default" : "outline"} size="sm"
                      aria-current={number === page ? "page" : undefined} aria-label={`Page ${number}`}
                      onClick={() => setPage(number)}>{number}</Button>
                  </Fragment>
                ))}
                <Button variant="outline" size="sm" disabled={!result.next} onClick={() => setPage(page + 1)}>Next</Button>
              </nav>
            )}
          </div>
        )}
      </main>
      <Dialog open={detail !== null} onOpenChange={open => { if (!open) setDetail(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Activity details</DialogTitle><DialogDescription>{detail?.description}</DialogDescription></DialogHeader>
          {detail && <dl className="grid gap-2 break-all text-sm">
            {Object.entries(detail).map(([key, value]) => <div key={key} className="grid grid-cols-2 gap-3">
              <dt className="font-medium capitalize">{key.replaceAll("_", " ")}</dt>
              <dd>{typeof value === "object" && value !== null ? JSON.stringify(value) : value || "—"}</dd>
            </div>)}
          </dl>}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function ActivityInfoPage() {
  return <Suspense fallback={<p role="status">Loading Activity Info…</p>}><ActivityInfo /></Suspense>;
}
