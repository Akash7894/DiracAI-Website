"use client";

import { API_URL } from "@/lib/config";
import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useAuth from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleDashed,
  Clock3,
  FileText,
  Flag,
  FolderKanban,
  ListChecks,
  Loader2,
  Save,
  Sparkles,
  Target,
  Timer,
  Users,
} from "lucide-react";

const cleanText = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

const statusOptions = [
  {
    value: "planned",
    label: "Planned",
    description: "Ready to be started",
    icon: CircleDashed,
    iconBg: "bg-blue-100",
    iconColor: "text-blue-600",
    activeBorder: "border-blue-500",
    activeBg: "bg-blue-50",
  },
  {
    value: "ongoing",
    label: "Ongoing",
    description: "Currently in progress",
    icon: Activity,
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-600",
    activeBorder: "border-emerald-500",
    activeBg: "bg-emerald-50",
  },
  {
    value: "completed",
    label: "Completed",
    description: "Project has been completed",
    icon: CheckCircle2,
    iconBg: "bg-purple-100",
    iconColor: "text-purple-600",
    activeBorder: "border-purple-500",
    activeBg: "bg-purple-50",
  },
];

export default function AdminPrivateProjectsNewPage() {
  const router = useRouter();
  const auth = useAuth();

  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("planned");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [timeline, setTimeline] = useState("");
  const [instructions, setInstructions] = useState("");

  const canSave = useMemo(
    () => !saving && cleanText(title).length > 0,
    [saving, title]
  );

  const selectedStatus =
    statusOptions.find((item) => item.value === status) ?? statusOptions[0];

  const createPlan = useCallback(async () => {
    const project_name = cleanText(title);

    if (!project_name) return;

    setSaving(true);

    try {
      const res = await auth.authFetch(`${API_URL}/api/private-projects/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          project_name,
          status: status || "planned",
          start_date: startDate || undefined,
          end_date: endDate || undefined,
          timeline: cleanText(timeline),
          project_description: cleanText(instructions),
          assignments: [],
          employees: [],
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);

        alert(
          errorData?.detail || "Failed to create private project plan"
        );

        return;
      }

      const created = await res.json().catch(() => null);
      const nextId = created?.id ?? created?.project_id;

      if (!nextId) {
        alert(
          "Private project plan created, but id is missing in response"
        );
        return;
      }

      router.push(`/admin1/private-projects/${nextId}`);
    } catch (e) {
      console.error(e);
      alert("Failed to create private project plan");
    } finally {
      setSaving(false);
    }
  }, [
    auth,
    endDate,
    instructions,
    router,
    startDate,
    status,
    timeline,
    title,
  ]);

  return (
    <div className="min-h-screen bg-[#f5f7fb] pt-16 md:pt-20">
      <div className="mx-auto max-w-[1450px] px-4 py-7 md:px-6 lg:px-8">
        {/* =========================================================
            TOP HEADER
        ========================================================= */}
        <div className="mb-7">
          <button
            type="button"
            onClick={() =>
              router.push("/admin1/dashboard?tab=current-projects")
            }
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-blue-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Project Management
          </button>

          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0b1530] via-[#142b61] to-[#315fba] p-6 shadow-[0_18px_45px_rgba(30,64,175,0.18)] md:p-8">
            {/* Decorative elements */}
            <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" />
            <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-purple-400/10 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20 backdrop-blur-sm">
                  <FolderKanban className="h-7 w-7 text-white" />
                </div>

                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-blue-300" />
                    <span className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">
                      Project Management
                    </span>
                  </div>

                  <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
                    Create New Private Project
                  </h1>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100/80">
                    Set up your project plan, define its timeline and capture
                    the work plan before assigning your team.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    router.push(
                      "/admin1/dashboard?tab=current-projects"
                    )
                  }
                  className="h-11 rounded-xl border-white/20 bg-white/10 px-5 text-white hover:bg-white/20 hover:text-white"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Cancel
                </Button>

                <Button
                  type="button"
                  onClick={() => void createPlan()}
                  disabled={!canSave}
                  className="h-11 rounded-xl bg-white px-6 font-semibold text-[#163d7a] shadow-lg hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Create Project
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================
            MAIN LAYOUT
        ========================================================= */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_350px]">
          {/* =======================================================
              LEFT - FORM
          ======================================================= */}
          <div className="space-y-6">
            {/* Project Details */}
            <Card className="overflow-hidden rounded-3xl border-0 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
              <div className="border-b border-slate-100 bg-gradient-to-r from-white to-blue-50/50 px-6 py-5 md:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100">
                    <FolderKanban className="h-5 w-5 text-blue-600" />
                  </div>

                  <div>
                    <h2 className="font-semibold text-slate-900">
                      Project Details
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Start with the basic information about your project.
                    </p>
                  </div>
                </div>
              </div>

              <CardContent className="space-y-7 p-6 md:p-7">
                {/* Project title */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="project-title"
                      className="text-sm font-semibold text-slate-800"
                    >
                      Project Title
                    </label>

                    <span className="text-xs text-slate-400">
                      Required
                    </span>
                  </div>

                  <div className="relative">
                    <FolderKanban className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                    <Input
                      id="project-title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Website Redesign Project"
                      className="h-12 rounded-xl border-slate-200 bg-slate-50 pl-11 text-sm transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                    />
                  </div>

                  {!title.trim() && (
                    <p className="mt-2 text-xs text-slate-400">
                      Give your project a clear and recognizable name.
                    </p>
                  )}
                </div>

                {/* Status */}
                <div>
                  <div className="mb-3">
                    <label className="text-sm font-semibold text-slate-800">
                      Project Status
                    </label>

                    <p className="mt-1 text-xs text-slate-500">
                      Select the current stage of this project.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    {statusOptions.map((item) => {
                      const Icon = item.icon;
                      const isActive = status === item.value;

                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => setStatus(item.value)}
                          className={`group rounded-2xl border p-4 text-left transition-all duration-200 ${
                            isActive
                              ? `${item.activeBorder} ${item.activeBg} shadow-sm`
                              : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div
                              className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.iconBg}`}
                            >
                              <Icon
                                className={`h-5 w-5 ${item.iconColor}`}
                              />
                            </div>

                            {isActive && (
                              <CheckCircle2
                                className={`h-5 w-5 ${item.iconColor}`}
                              />
                            )}
                          </div>

                          <div className="mt-3">
                            <p className="text-sm font-semibold text-slate-900">
                              {item.label}
                            </p>

                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              {item.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Timeline */}
            <Card className="overflow-hidden rounded-3xl border-0 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
              <div className="border-b border-slate-100 bg-gradient-to-r from-white to-purple-50/50 px-6 py-5 md:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100">
                    <CalendarDays className="h-5 w-5 text-purple-600" />
                  </div>

                  <div>
                    <h2 className="font-semibold text-slate-900">
                      Project Timeline
                    </h2>

                    <p className="mt-0.5 text-xs text-slate-500">
                      Define when your project starts and when it should
                      finish.
                    </p>
                  </div>
                </div>
              </div>

              <CardContent className="p-6 md:p-7">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {/* Start date */}
                  <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
                        <Clock3 className="h-4 w-4 text-blue-600" />
                      </div>

                      <div>
                        <label
                          htmlFor="start-date"
                          className="block text-sm font-semibold text-slate-800"
                        >
                          Start Date
                        </label>
                        <span className="text-[11px] text-blue-600">
                          Project begins
                        </span>
                      </div>
                    </div>

                    <Input
                      id="start-date"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-11 rounded-xl border-blue-100 bg-white text-sm"
                    />
                  </div>

                  {/* End date */}
                  <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100">
                        <Flag className="h-4 w-4 text-purple-600" />
                      </div>

                      <div>
                        <label
                          htmlFor="end-date"
                          className="block text-sm font-semibold text-slate-800"
                        >
                          End Date
                        </label>
                        <span className="text-[11px] text-purple-600">
                          Target completion
                        </span>
                      </div>
                    </div>

                    <Input
                      id="end-date"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="h-11 rounded-xl border-purple-100 bg-white text-sm"
                    />
                  </div>
                </div>

                {/* Timeline */}
                <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                  <div className="mb-3 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100">
                      <Timer className="h-4 w-4 text-amber-600" />
                    </div>

                    <div>
                      <label
                        htmlFor="timeline"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        Timeline / Milestones
                      </label>

                      <p className="text-xs text-slate-500">
                        Add phases, milestones or important dates.
                      </p>
                    </div>
                  </div>

                  <Input
                    id="timeline"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    placeholder="e.g. Planning → Development → Testing → Launch"
                    className="h-11 rounded-xl border-slate-200 bg-white text-sm"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Work Plan */}
            <Card className="overflow-hidden rounded-3xl border-0 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
              <div className="border-b border-slate-100 bg-gradient-to-r from-white to-emerald-50/50 px-6 py-5 md:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100">
                    <FileText className="h-5 w-5 text-emerald-600" />
                  </div>

                  <div>
                    <h2 className="font-semibold text-slate-900">
                      Instructions & Work Plan
                    </h2>

                    <p className="mt-0.5 text-xs text-slate-500">
                      Describe what needs to be done and how the project
                      should be executed.
                    </p>
                  </div>
                </div>
              </div>

              <CardContent className="p-6 md:p-7">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  {/* Editor toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                      <ListChecks className="h-4 w-4 text-emerald-500" />
                      Project Brief
                    </div>

                    <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] text-slate-500">
                      Work plan
                    </span>
                  </div>

                  <Textarea
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder={`Describe the project goals, tasks, requirements and important instructions...

Example:
• Project objective
• Main deliverables
• Key responsibilities
• Important requirements
• Expected outcome`}
                    className="min-h-[220px] resize-y rounded-none border-0 bg-white px-5 py-5 text-sm leading-7 shadow-none focus-visible:ring-0"
                  />

                  <div className="flex items-center justify-between border-t border-slate-200 bg-white px-4 py-2.5">
                    <span className="text-[11px] text-slate-400">
                      Add enough detail for the team to understand the
                      project.
                    </span>

                    <span className="text-[11px] text-slate-400">
                      {instructions.length} characters
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Bottom action bar */}
            <div className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() =>
                  router.push("/admin1/dashboard?tab=current-projects")
                }
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Projects
              </button>

              <Button
                type="button"
                onClick={() => void createPlan()}
                disabled={!canSave}
                className="h-11 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-7 font-semibold shadow-lg shadow-blue-500/20 hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Project...
                  </>
                ) : (
                  <>
                    Create Project
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* =======================================================
              RIGHT - LIVE PROJECT PREVIEW
          ======================================================= */}
          <div className="space-y-5">
            {/* Preview card */}
            <Card className="sticky top-24 overflow-hidden rounded-3xl border-0 bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)]">
              <div className="relative overflow-hidden bg-gradient-to-br from-[#0b1530] via-[#173d7c] to-[#4b3ca7] p-6">
                <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-blue-400/20 blur-2xl" />
                <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-purple-400/20 blur-2xl" />

                <div className="relative">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-blue-100 ring-1 ring-white/10">
                      Live Preview
                    </span>

                    <Sparkles className="h-4 w-4 text-blue-200" />
                  </div>

                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20 backdrop-blur-sm">
                    <FolderKanban className="h-8 w-8 text-white" />
                  </div>

                  <h3 className="mt-4 break-words text-xl font-bold text-white">
                    {title.trim() || "Your Project Name"}
                  </h3>

                  <p className="mt-1 text-xs text-blue-100/70">
                    Private Project Plan
                  </p>

                  <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white ring-1 ring-white/10">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        status === "ongoing"
                          ? "bg-emerald-400"
                          : status === "completed"
                          ? "bg-purple-300"
                          : "bg-blue-300"
                      }`}
                    />
                    {selectedStatus.label}
                  </div>
                </div>
              </div>

              <CardContent className="space-y-5 p-5">
                {/* Preview stats */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
                      <Users className="h-4 w-4 text-blue-600" />
                    </div>

                    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Team
                    </p>

                    <p className="mt-1 text-sm font-bold text-slate-900">
                      Not assigned
                    </p>
                  </div>

                  <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-4">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100">
                      <Target className="h-4 w-4 text-purple-600" />
                    </div>

                    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Progress
                    </p>

                    <p className="mt-1 text-sm font-bold text-slate-900">
                      0%
                    </p>
                  </div>
                </div>

                {/* Dates */}
                <div>
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Schedule
                  </p>

                  <div className="space-y-3">
                    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100">
                        <CalendarDays className="h-4 w-4 text-blue-600" />
                      </div>

                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-400">
                          Start date
                        </p>

                        <p className="truncate text-sm font-semibold text-slate-800">
                          {startDate || "Not set"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-100">
                        <Flag className="h-4 w-4 text-purple-600" />
                      </div>

                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-400">
                          Target date
                        </p>

                        <p className="truncate text-sm font-semibold text-slate-800">
                          {endDate || "Not set"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Timeline preview */}
                <div>
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Timeline
                  </p>

                  <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100">
                        <Timer className="h-4 w-4 text-amber-600" />
                      </div>

                      <p className="text-sm leading-6 text-slate-600">
                        {timeline.trim() ||
                          "Milestones and project phases will appear here."}
                      </p>
                    </div>
                  </div>
                </div>

               
                <div>
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Work Plan
                  </p>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100">
                        <ListChecks className="h-4 w-4 text-emerald-600" />
                      </div>

                      <p className="line-clamp-4 text-sm leading-6 text-slate-600">
                        {instructions.trim() ||
                          "Your project instructions and work plan will be displayed here."}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Info */}
                <div className="rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm">
                      <Sparkles className="h-4 w-4 text-indigo-600" />
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-indigo-900">
                        What's next?
                      </p>

                      <p className="mt-1 text-xs leading-5 text-indigo-700/80">
                        After creating the project, you can open it to add
                        employees, tasks and detailed project planning.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}