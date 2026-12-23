"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import useAuth from "@/hooks/useAuth";

type Assignment = { assigned: boolean; occupied: boolean; eligible: boolean };

export default function HRAssignment({ id, refreshEmployee }: { id: string; refreshEmployee: () => Promise<void> }) {
  const { authFetch, companyRole } = useAuth("admin");
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [confirm, setConfirm] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const url = `/api/admin/hr-assignment/${id}/`;

  const load = useCallback(async () => {
    const response = await authFetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load HR assignment status.");
    setAssignment(await response.json());
  }, [authFetch, url]);

  useEffect(() => {
    if (companyRole === "admin") void load().catch((err: Error) => setError(err.message));
  }, [companyRole, load]);

  async function save() {
    if (confirm === null) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await authFetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assigned: confirm }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not update HR assignment.");
      setAssignment(data);
      setMessage(confirm ? "HR role assigned." : "HR role revoked.");
      await Promise.all([load(), refreshEmployee()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update HR assignment.");
      await load().catch(() => undefined);
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  }

  if (companyRole !== "admin") return null;
  return (
    <section className="min-w-0 max-w-56">
      <div className="flex items-center gap-3">
        <label htmlFor="assigned-hr" className="text-sm font-medium text-slate-700">Assigned as HR</label>
        <button
          type="button" id="assigned-hr" role="switch" aria-checked={assignment?.assigned ?? false}
          aria-describedby="assigned-hr-status"
          disabled={saving || !assignment || assignment.occupied || (!assignment.assigned && !assignment.eligible)}
          className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 disabled:opacity-50 ${assignment?.assigned ? "bg-primary justify-end" : "bg-slate-400"}`}
          onClick={() => setConfirm(!assignment?.assigned)}
        >
          <span className="h-5 w-5 rounded-full bg-white shadow" />
        </button>
      </div>
      <p id="assigned-hr-status" className="text-xs text-muted-foreground empty:hidden">
        {assignment?.assigned ? "This employee holds the HR role." :
          assignment?.occupied ? "Another employee already holds the HR role." :
          assignment && !assignment.eligible ? "Only active employee accounts are eligible." :
          !assignment && !error ? "Loading assignment status…" : ""}
      </p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="text-sm text-green-700">{message}</p>}
      <Dialog open={confirm !== null} onOpenChange={open => { if (!open && !saving) setConfirm(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirm ? "Assign HR role" : "Revoke HR role"}</DialogTitle>
            <DialogDescription>
              {confirm
                ? "Are you sure you want to assign the HR role to this employee?"
                : "Are you sure you want to revoke the HR role from this employee?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={saving} onClick={() => setConfirm(null)}>Cancel</Button>
            <Button disabled={saving} onClick={save}>{saving ? "Saving…" : confirm ? "Assign" : "Revoke"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
