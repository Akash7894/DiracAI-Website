"use client";

import React, { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Ticket,
  AlertCircle,
  CheckCircle2,
  Send,
  Eye,
  Edit3,
  HelpCircle,
  Tag,
  Briefcase,
  FileText,
  Check,
  Loader2,
} from "lucide-react";

import { API_URL } from "@/lib/config";
import useAuth from "@/hooks/useAuth";
import { getEmployeeAccessToken } from "@/lib/auth-tokens";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";

type TicketPriority = "low" | "medium" | "high" | "urgent";
type TicketCreationMode = "project" | "standalone";

interface AssignedProject {
  id: number;
  title: string;
}

export default function EmployeeNewTicketPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [ticketMode, setTicketMode] = useState<TicketCreationMode>("project");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("medium");
  const [activeViewTab, setActiveViewTab] = useState<"write" | "preview">("write");

  const [projectId, setProjectId] = useState<string | null>(null);
  const [assignedProjects, setAssignedProjects] = useState<AssignedProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [fromUrl, setFromUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const getAuthHeader = useCallback(() => {
    const token = getEmployeeAccessToken();
    if (!token) {
      router.push("/login");
      throw new Error("No auth token");
    }
    return { Authorization: `Bearer ${token}` };
  }, [router]);

  // Fetch assigned projects and handle URL search parameters
  useEffect(() => {
    let isMounted = true;

    const fetchProjects = async () => {
      try {
        setLoadingProjects(true);
        const res = await fetch(`${API_URL}/api/private-projects/`, {
          headers: getAuthHeader(),
        });
        if (res.ok) {
          const data = await res.json();
          const list: any[] = Array.isArray(data) ? data : data?.results || [];
          const formatted: AssignedProject[] = list.map((p: any) => ({
            id: p.id || p.project_id,
            title:
              p.title ||
              p.project?.title ||
              p.project_name ||
              `Project #${p.id || p.project_id}`,
          }));

          if (isMounted) {
            setAssignedProjects(formatted);

            // Check URL search parameters
            if (typeof window !== "undefined") {
              const sp = new URLSearchParams(window.location.search);
              const pid = sp.get("projectId") || sp.get("project_id") || sp.get("project");
              const from = sp.get("from");
              if (from) {
                setFromUrl(from);
              }

              if (pid) {
                setProjectId(pid);
                setTicketMode("project");
              } else if (formatted.length > 0) {
                // Default to first project if available
                setProjectId(String(formatted[0].id));
                setTicketMode("project");
              } else {
                // No projects assigned to employee, default to standalone
                setProjectId(null);
                setTicketMode("standalone");
              }
            }
          }
        } else {
          console.warn("Failed to fetch private projects:", res.status);
          if (isMounted) {
            setTicketMode("standalone");
          }
        }
      } catch (err) {
        console.error("Error fetching private projects:", err);
        if (isMounted) {
          setTicketMode("standalone");
        }
      } finally {
        if (isMounted) {
          setLoadingProjects(false);
        }
      }
    };

    fetchProjects();

    return () => {
      isMounted = false;
    };
  }, [getAuthHeader]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMessage("Please enter a ticket title.");
      return;
    }

    if (ticketMode === "project") {
      if (!projectId) {
        setErrorMessage("Please select an assigned project for this ticket.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload: Record<string, any> = {
        title: trimmedTitle,
        priority: priority,
        description: description.trim(),
      };

      // In project mode, link to the chosen assigned project.
      // In standalone mode, do NOT pass project_id.
      if (ticketMode === "project" && projectId) {
        payload.project_id = parseInt(projectId, 10);
      }

      const res = await fetch(`${API_URL}/api/employee-tickets/`, {
        method: "POST",
        headers: {
          ...getAuthHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        const detail =
          errData?.detail ||
          errData?.message ||
          (errData?.project_id ? `Project: ${errData.project_id.join(", ")}` : null) ||
          (errData?.title ? `Title: ${errData.title.join(", ")}` : null) ||
          "Failed to create ticket. Please try again.";
        throw new Error(detail);
      }

      // Success! Redirect to employee dashboard tickets tab with filter=created
      if (fromUrl) {
        router.push(fromUrl);
      } else {
        router.push("/employee/dashboard?tab=tickets&filter=created&created=true");
      }
    } catch (err: any) {
      console.error("Error creating ticket:", err);
      setErrorMessage(err.message || "An unexpected error occurred.");
    } finally {
      setSubmitting(false);
    }
  };

  const priorityStyles: Record<
    TicketPriority,
    { label: string; badgeClass: string; desc: string }
  > = {
    low: {
      label: "Low",
      badgeClass: "bg-gray-100 text-gray-700 border-gray-200",
      desc: "Minor tasks, non-urgent queries, or routine inquiries.",
    },
    medium: {
      label: "Medium",
      badgeClass: "bg-blue-100 text-blue-700 border-blue-200",
      desc: "Standard operational requests and normal priority items.",
    },
    high: {
      label: "High",
      badgeClass: "bg-orange-100 text-orange-700 border-orange-200",
      desc: "Items blocking progress or requiring timely attention.",
    },
    urgent: {
      label: "Urgent",
      badgeClass: "bg-red-100 text-red-700 border-red-200",
      desc: "Critical blockers, system issues, or immediate deadlines.",
    },
  };

  const selectedProjectObj = assignedProjects.find(
    (p) => String(p.id) === String(projectId)
  );

  return (
    <div className="min-h-screen bg-slate-50 pt-20 md:pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Back navigation */}
        <div className="flex items-center justify-between">
          <Link
            href={fromUrl || "/employee/dashboard?tab=tickets"}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:text-blue-700 hover:border-blue-400 px-3.5 py-2 rounded-xl shadow-xs transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            {fromUrl ? "Back to Project" : "Back to Tickets"}
          </Link>

          <span className="text-xs text-slate-400">
            DiracAI Ticket System
          </span>
        </div>

        {/* Header */}
        <div className="border-b border-slate-200 pb-4">
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Ticket className="h-6 w-6 text-green-600" />
            Create New Ticket
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Log an issue, request support, or track tasks within an assigned project or as a standalone ticket.
          </p>
        </div>

        {errorMessage && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 text-sm text-red-800">
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{errorMessage}</div>
          </div>
        )}

        {/* Ticket Form */}
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 items-start">
            {/* Main Form Body */}
            <Card className="shadow-sm border-slate-200">
              <CardContent className="p-6 space-y-6">
                {/* 1. Ticket Creation Mode Selector */}
                <div className="space-y-2.5">
                  <Label className="text-sm font-semibold text-slate-800">
                    Ticket Mode <span className="text-red-500">*</span>
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Mode A: Ticket Within Project */}
                    <button
                      type="button"
                      onClick={() => {
                        setTicketMode("project");
                        if (!projectId && assignedProjects.length > 0) {
                          setProjectId(String(assignedProjects[0].id));
                        }
                      }}
                      className={`relative flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                        ticketMode === "project"
                          ? "border-blue-600 bg-blue-50/50 ring-2 ring-blue-600/20 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          ticketMode === "project"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <Briefcase className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-sm font-semibold ${
                              ticketMode === "project" ? "text-blue-950" : "text-slate-800"
                            }`}
                          >
                            Ticket Within Project
                          </span>
                          {ticketMode === "project" && (
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-white">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 leading-normal">
                          Associate this ticket with one of your assigned private projects.
                        </p>
                      </div>
                    </button>

                    {/* Mode B: Standalone Ticket */}
                    <button
                      type="button"
                      onClick={() => {
                        setTicketMode("standalone");
                        setProjectId(null);
                      }}
                      className={`relative flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                        ticketMode === "standalone"
                          ? "border-blue-600 bg-blue-50/50 ring-2 ring-blue-600/20 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          ticketMode === "standalone"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-sm font-semibold ${
                              ticketMode === "standalone" ? "text-blue-950" : "text-slate-800"
                            }`}
                          >
                            Standalone Ticket
                          </span>
                          {ticketMode === "standalone" && (
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-white">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 leading-normal">
                          General workplace ticket not linked to any project (displayed as No Project).
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* 2. Project Selection (Only in Project Mode) */}
                {ticketMode === "project" ? (
                  <div>
                    <Label htmlFor="project-select" className="text-sm font-semibold text-slate-800">
                      Assigned Project <span className="text-red-500">*</span>
                    </Label>
                    {loadingProjects ? (
                      <div className="mt-1.5 flex h-11 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 text-sm text-slate-500">
                        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                        <span>Loading your assigned projects...</span>
                      </div>
                    ) : assignedProjects.length > 0 ? (
                      <div className="mt-1.5">
                        <select
                          id="project-select"
                          value={projectId || ""}
                          onChange={(e) => setProjectId(e.target.value)}
                          className="w-full h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 shadow-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                          required
                        >
                          <option value="" disabled>
                            Select an assigned project...
                          </option>
                          {assignedProjects.map((p) => (
                            <option key={p.id} value={String(p.id)}>
                              {p.title}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1.5 text-xs text-slate-500">
                          Only private projects assigned to your employee account are available.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-1.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-800 space-y-1.5">
                        <div className="font-semibold text-amber-900 flex items-center gap-1.5">
                          <AlertCircle className="h-4 w-4 text-amber-600" />
                          No Assigned Projects Found
                        </div>
                        <p className="text-amber-700">
                          You are not currently assigned to any active private projects. You can create a Standalone Ticket instead.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setTicketMode("standalone");
                            setProjectId(null);
                          }}
                          className="font-semibold text-blue-700 hover:underline pt-1 block"
                        >
                          Switch to Standalone Ticket &rarr;
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
                    <FileText className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                    <div className="leading-relaxed">
                      <span className="font-semibold text-slate-700">Standalone Ticket: </span>
                      This ticket will be created directly under your employee profile and will not be associated with any project. It will be marked as <strong className="text-slate-800">No Project</strong> in employee and admin ticket lists.
                    </div>
                  </div>
                )}

                {/* 3. Title */}
                <div>
                  <Label htmlFor="ticket-title" className="text-sm font-semibold text-slate-800">
                    Title <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="ticket-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Title or concise summary of the issue..."
                    className="mt-1.5 h-11 text-base font-medium shadow-none focus-visible:ring-blue-600"
                    autoFocus
                    required
                  />
                </div>

                {/* 4. Description with Write / Preview tabs */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <Label className="text-sm font-semibold text-slate-800">
                      Description
                    </Label>
                    <div className="flex items-center rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => setActiveViewTab("write")}
                        className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all ${
                          activeViewTab === "write"
                            ? "bg-white text-slate-900 shadow-sm font-semibold"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveViewTab("preview")}
                        className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all ${
                          activeViewTab === "preview"
                            ? "bg-white text-slate-900 shadow-sm font-semibold"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </button>
                    </div>
                  </div>

                  {activeViewTab === "write" ? (
                    <Textarea
                      id="ticket-description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Add description, steps to reproduce, or requirements..."
                      rows={9}
                      className="font-mono text-sm leading-relaxed shadow-none focus-visible:ring-blue-600"
                    />
                  ) : (
                    <div className="min-h-[200px] rounded-md border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-700 whitespace-pre-wrap">
                      {description.trim() ? (
                        description
                      ) : (
                        <span className="text-slate-400 italic">Nothing to preview</span>
                      )}
                    </div>
                  )}
                  <p className="mt-1.5 text-xs text-slate-400 flex items-center gap-1">
                    <HelpCircle className="h-3.5 w-3.5" />
                    Styling with clear bullet points, steps, and expected outcome is recommended.
                  </p>
                </div>

                {/* Action buttons */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                  <Link href={fromUrl || "/employee/dashboard?tab=tickets"}>
                    <Button type="button" variant="outline" disabled={submitting}>
                      Cancel
                    </Button>
                  </Link>
                  <Button
                    type="submit"
                    disabled={
                      submitting ||
                      !title.trim() ||
                      (ticketMode === "project" && !projectId)
                    }
                    className="bg-green-600 hover:bg-green-700 text-white font-semibold flex items-center gap-2 px-5 shadow-sm"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Creating ticket...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Submit Ticket
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Sidebar metadata (Mode, Priority & details) */}
            <div className="space-y-4">
              {/* Target & Scope Summary Card */}
              <Card className="shadow-sm border-slate-200">
                <CardHeader className="p-4 border-b bg-slate-50/70">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 text-blue-600" />
                    Scope & Target
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 text-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Mode:</span>
                    <Badge
                      variant="outline"
                      className={
                        ticketMode === "project"
                          ? "bg-blue-50 text-blue-700 border-blue-200 font-semibold"
                          : "bg-slate-100 text-slate-700 border-slate-200 font-semibold"
                      }
                    >
                      {ticketMode === "project" ? "Project Ticket" : "Standalone"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Project:</span>
                    <span className="font-medium text-slate-800 text-right max-w-[150px] truncate">
                      {ticketMode === "project"
                        ? selectedProjectObj?.title || (projectId ? `Project #${projectId}` : "None selected")
                        : "No Project"}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Priority Selector Card */}
              <Card className="shadow-sm border-slate-200">
                <CardHeader className="p-4 border-b bg-slate-50/70">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 text-indigo-600" />
                    Priority
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                  <div>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as TicketPriority)}
                      className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 shadow-sm focus:border-blue-600 focus:outline-none"
                    >
                      <option value="low">Low Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="high">High Priority</option>
                      <option value="urgent">Urgent Priority</option>
                    </select>
                  </div>

                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs text-slate-600 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">Selected:</span>
                      <Badge variant="outline" className={priorityStyles[priority].badgeClass}>
                        {priorityStyles[priority].label}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-normal">
                      {priorityStyles[priority].desc}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Workflow Summary */}
              <Card className="shadow-sm border-slate-200 bg-emerald-50/40 border-emerald-100">
                <CardContent className="p-4 text-xs text-emerald-900 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    Workflow Summary
                  </div>
                  <p className="text-[11px] text-emerald-700 leading-relaxed">
                    Once submitted, your ticket opens in <strong>Open</strong> status and appears under your <strong>Created by me</strong> tab.
                    {ticketMode === "project"
                      ? " It will also be linked to the selected project's ticket list."
                      : " It will remain standalone without being tied to any project."}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
