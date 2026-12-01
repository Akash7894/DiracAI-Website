"use client";

import { API_URL } from "@/lib/config";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import useAuth from "@/hooks/useAuth";
import AdminSidebar from "@/components/admin/AdminSidebar";
import WorkPlanAttachments from "@/components/project/WorkPlanAttachments";
import { WorkPlanMarkdownRenderer } from "@/components/project/WorkPlanMarkdownEditor";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
  ArrowLeft,
  Activity,
  Eye,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Flag,
  FolderKanban,
  ListChecks,
  MessageSquare,
  PencilLine,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Ticket,
  User,
  UserPlus,
  Users,
  X,
  ChevronRight,
} from "lucide-react";

const cleanText = (value: unknown): string => {
  if (typeof value === "string") return value.trim().replace(/^`+|`+$/g, "").trim();
  if (typeof value === "number") return String(value);
  return "";
};

const identityKeys = (value: any): string[] => {
  const out: string[] = [];
  const add = (v: any) => {
    const s = cleanText(v);
    if (s && !out.includes(s)) out.push(s);
  };

  if (value == null) return out;

  if (Array.isArray(value)) {
    value.forEach((v) => identityKeys(v).forEach(add));
    return out;
  }

  if (typeof value === "object") {
    add(value.id);
    add(value.pk);
    add(value.employee_id);
    add(value.employeeId);
    add(value.employee_code);
    add(value.user_id);
    add(value.userId);
    add(value.employee?.id);
    add(value.employee?.employee_id);
    add(value.employee?.employeeId);
    add(value.employee?.user_id);
    add(value.employee?.user?.id);
    add(value.employee?.user?.employee_id);
    add(value.user?.id);
    add(value.user?.employee_id);
    add(value.profile?.id);
    add(value.profile?.employee_id);
    return out;
  }

  add(value);
  return out;
};

const normalizeDailyUpdates = (assignment: any): any[] => {
  const raw =
    assignment?.daily_updates ??
    assignment?.dailyUpdates ??
    assignment?.daily_update ??
    assignment?.updates ??
    assignment?.daily_updates_list ??
    assignment?.dailyUpdatesList;

  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object") {
    for (const value of [raw.results, raw.data, raw.items, raw.list]) {
      if (Array.isArray(value)) return value;
    }
  }
  return [];
};

const formatDate = (value: any): string => {
  const raw = cleanText(value);
  if (!raw) return "Not set";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value: any): string => {
  const raw = cleanText(value);
  if (!raw) return "-";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const normalizeStatus = (value: any): string => {
  return cleanText(value).toLowerCase().replace(/_/g, "-") || "pending";
};

const statusClass = (value: any): string => {
  switch (normalizeStatus(value)) {
    case "completed":
    case "resolved":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "closed":
      return "border-slate-200 bg-slate-100 text-slate-700";
    case "ongoing":
    case "in-progress":
    case "in_progress":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "review":
      return "border-violet-200 bg-violet-50 text-violet-700";
    default:
      return "border-amber-200 bg-amber-50 text-amber-700";
  }
};

const getStatusStyle = (status: string) => {
  switch (normalizeStatus(status)) {
    case "completed":
      return {
        badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
        icon: "text-emerald-600",
        dot: "bg-emerald-500",
      };
    case "ongoing":
    case "in-progress":
    case "in_progress":
      return {
        badge: "bg-blue-50 text-blue-700 border-blue-200",
        icon: "text-blue-600",
        dot: "bg-blue-500",
      };
    case "review":
      return {
        badge: "bg-violet-50 text-violet-700 border-violet-200",
        icon: "text-violet-600",
        dot: "bg-violet-500",
      };
    default:
      return {
        badge: "bg-amber-50 text-amber-700 border-amber-200",
        icon: "text-amber-600",
        dot: "bg-amber-500",
      };
  }
};

const statusLabel = (value: any): string => {
  const status = normalizeStatus(value);
  return status
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const normalizePriority = (value: any): string => {
  const priority = cleanText(value).toLowerCase();
  return priority === "high" || priority === "low" || priority === "medium" ? priority : "medium";
};

const priorityClass = (value: any): string => {
  switch (normalizePriority(value)) {
    case "high":
      return "border-orange-200 bg-orange-50 text-orange-700";
    case "low":
      return "border-slate-200 bg-slate-50 text-slate-600";
    default:
      return "border-blue-200 bg-blue-50 text-blue-700";
  }
};

const getTicketId = (ticket: any): number | null => {
  const raw = ticket?.id ?? ticket?.ticket_id ?? ticket?.ticketId ?? ticket?.ticket?.id;
  const number = Number(raw);
  return Number.isFinite(number) && number > 0 ? number : null;
};

const getTicketNumber = (ticket: any): string => {
  const explicit = cleanText(ticket?.ticket_number ?? ticket?.ticketNumber);
  if (explicit) return explicit;
  const id = getTicketId(ticket);
  return id ? `TCK-${String(id).padStart(6, "0")}` : "TCK-------";
};

const getTicketTitle = (ticket: any): string =>
  cleanText(ticket?.title) ||
  cleanText(ticket?.ticket_title) ||
  cleanText(ticket?.Ticket_Title) ||
  cleanText(ticket?.subject) ||
  `Ticket #${getTicketId(ticket) ?? "-"}`;

const getTicketDescription = (ticket: any): string =>
  cleanText(ticket?.description) || cleanText(ticket?.details) || "";

const getTicketEmployeeKeys = (ticket: any): string[] => {
  const employee = ticket?.employee;
  return identityKeys([
    employee,
    ticket?.employee_id,
    ticket?.employeeId,
    ticket?.user_id,
    ticket?.userId,
    ticket?.employee?.user,
    ticket?.employee?.profile,
  ]);
};

const getTicketEmployeeName = (ticket: any, employees: any[]): string => {
  const direct =
    cleanText(ticket?.employee_name) ||
    cleanText(ticket?.employee?.name) ||
    cleanText(ticket?.employee?.user?.name) ||
    cleanText(ticket?.employee?.user?.username);
  if (direct) return direct;

  const keys = new Set(getTicketEmployeeKeys(ticket));
  const employee = employees.find((emp: any) =>
    identityKeys(emp).some((key) => keys.has(key))
  );
  return cleanText(employee?.name) || cleanText(employee?.username) || "Employee";
};

const getTicketAssigneeName = (ticket: any, employees: any[]): string => {
  if (Array.isArray(ticket?.assignees) && ticket.assignees.length > 0) {
    const list = ticket.assignees
      .map((a: any) => {
        const name = cleanText(a?.name) || cleanText(a?.employee_name) || (a?.id ? `Employee #${a.id}` : "");
        const code = cleanText(a?.employee_code) || cleanText(a?.employee_id);
        return code ? `${name} (${code})` : name;
      })
      .filter(Boolean);
    if (list.length > 0) return list.join(", ");
  }

  const assigned =
    ticket?.assigned_to ??
    ticket?.assigned_to_id ??
    ticket?.assigned_to_ids ??
    ticket?.assignees ??
    ticket?.Reassigned_to ??
    ticket?.reassigned_to;

  const embeddedName =
    cleanText(ticket?.assigned_to_name) ||
    cleanText(ticket?.assignee_name) ||
    cleanText(ticket?.Reassigned_to_name);
  if (embeddedName) return embeddedName;

  const keys = new Set(identityKeys(assigned));
  if (keys.size === 0) return "Unassigned";

  const found = employees.filter((emp: any) =>
    identityKeys(emp).some((key) => keys.has(key))
  );

  if (found.length) {
    return found
      .map((emp: any) => {
        const name = cleanText(emp?.name) || cleanText(emp?.username) || "Employee";
        const code = cleanText(emp?.employee_id);
        return code ? `${name} (${code})` : name;
      })
      .join(", ");
  }

  return "Assigned";
};

const unwrapList = (raw: any): any[] => {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.results)) return raw.results;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.items)) return raw.items;
  return [];
};

const unwrapTicket = (item: any): any => {
  if (
    item &&
    typeof item === "object" &&
    item.ticket &&
    typeof item.ticket === "object"
  ) {
    return { ...item, ...item.ticket };
  }
  return item;
};

const normalizeComments = (raw: any): any[] => {
  return unwrapList(raw)
    .map((comment: any) => {
      if (!comment || typeof comment !== "object") return null;
      const text =
        cleanText(comment.text) ||
        cleanText(comment.comment) ||
        cleanText(comment.message) ||
        cleanText(comment.body);
      if (!text) return null;

      return {
        ...comment,
        text,
        author:
          cleanText(comment?.created_by?.name) ||
          cleanText(comment?.created_by?.username) ||
          cleanText(comment?.author?.name) ||
          cleanText(comment?.author?.username) ||
          cleanText(comment?.author) ||
          "Unknown",
      };
    })
    .filter(Boolean);
};

type Assignment = {
  id?: string | number;
  employee?: any;
  employee_id?: any;
  employeeId?: any;
  name?: string;
  designation?: string;
  department?: string;
  start_date?: string;
  end_date?: string;
  work?: string;
  status?: string;
  admin_comment?: string;
  employee_comment?: string;
  daily_updates?: any[];
};

export default function AdminPrivateProjectViewPage() {
  const params = useParams();
  const router = useRouter();
  const auth = useAuth();

  const projectId = useMemo(() => {
    const raw = (params as any)?.id;
    return Array.isArray(raw) ? raw[0] : raw;
  }, [params]);

  const [loading, setLoading] = useState(true);
  const [projectMeta, setProjectMeta] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [projectStatus, setProjectStatus] = useState("planned");
  const [timeline, setTimeline] = useState("");
  const [details, setDetails] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [ticketAssignments, setTicketAssignments] = useState<any[]>([]);

  const [employeeTickets, setEmployeeTickets] = useState<any[]>([]);
  const [ticketLoading, setTicketLoading] = useState(false);
  const [ticketSearch, setTicketSearch] = useState("");
  const [ticketStatusFilter, setTicketStatusFilter] = useState("all");

  const [commentsTicketId, setCommentsTicketId] = useState<number | null>(null);
  const [ticketComments, setTicketComments] = useState<any[]>([]);
  const [ticketCommentsLoading, setTicketCommentsLoading] = useState(false);

  const [isAddEmployeeOpen, setIsAddEmployeeOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [employeeDesignation, setEmployeeDesignation] = useState("");
  const [assignmentStartDate, setAssignmentStartDate] = useState("");
  const [assignmentEndDate, setAssignmentEndDate] = useState("");
  const [assignmentWork, setAssignmentWork] = useState("");
  const [addingEmployee, setAddingEmployee] = useState(false);

  const loadData = useCallback(async () => {
    const pid = cleanText(projectId);
    if (!pid) return;

    setLoading(true);
    try {
      const [employeesResponse, projectResponse] = await Promise.all([
        auth.authFetch(`${API_URL}/api/employees/`, { method: "GET" }).catch(() => null),
        auth
          .authFetch(`${API_URL}/api/private-projects/${encodeURIComponent(pid)}/`, {
            method: "GET",
          })
          .catch(() => null),
      ]);

      let employeeList: any[] = [];
      if (employeesResponse?.ok) {
        employeeList = unwrapList(await employeesResponse.json().catch(() => []));
        setEmployees(employeeList);
      }

      if (!projectResponse?.ok) {
        setProjectMeta(null);
        setAssignments([]);
        return;
      }

      const raw = await projectResponse.json().catch(() => null);
      setProjectMeta(raw);

      const plan = raw?.plan && typeof raw.plan === "object" ? raw.plan : raw;
      const project = raw?.project && typeof raw.project === "object" ? raw.project : raw;

      setTitle(
        cleanText(plan?.project_name) ||
          cleanText(project?.title) ||
          cleanText(project?.name) ||
          "Private Project"
      );
      setTimeline(cleanText(plan?.timeline) || cleanText(project?.timeline));
      setDetails(
        cleanText(plan?.project_description) ||
          cleanText(project?.details) ||
          cleanText(project?.description)
      );
      setStartDate(cleanText(plan?.start_date));
      setEndDate(cleanText(plan?.end_date));
      setTicketAssignments(Array.isArray(plan?.ticket_assignments) ? plan.ticket_assignments : []);
      const rawAttachments = Array.isArray(raw?.attachments)
        ? raw.attachments
        : Array.isArray(plan?.attachments)
        ? plan.attachments
        : [];
      setAttachments(rawAttachments);

      const rawAssignments = Array.isArray(plan?.assignments)
        ? plan.assignments
        : Array.isArray(plan?.employees)
          ? plan.employees
          : [];

      const normalizedAssignments = rawAssignments.map((item: any) => ({
        ...item,
        employee: item?.employee ?? item?.employee_id ?? item?.employeeId ?? "",
        employee_id: item?.employee_id ?? item?.employeeId ?? "",
        daily_updates: normalizeDailyUpdates(item),
      }));

      const rawStatus = (
        cleanText(raw?.status) ||
        cleanText(project?.status) ||
        cleanText(plan?.status) ||
        ""
      ).toLowerCase();

      let resolvedStatus = "planned";
      if (rawStatus === "completed" || rawStatus === "done" || rawStatus === "resolved") {
        resolvedStatus = "completed";
      } else if (
        rawStatus === "ongoing" ||
        rawStatus === "active" ||
        rawStatus === "in_progress" ||
        rawStatus === "in-progress"
      ) {
        resolvedStatus = "ongoing";
      } else if (rawStatus === "on_hold" || rawStatus === "on-hold" || rawStatus === "paused") {
        resolvedStatus = "on-hold";
      } else {
        resolvedStatus = "planned";
      }

      setProjectStatus(resolvedStatus);

      // If the plan exposes a project-member list separately, use it only when
      // there are no plan assignments.
      if (normalizedAssignments.length === 0) {
        const projectMembers =
          unwrapList(plan?.project_members) ||
          unwrapList(plan?.team_members) ||
          unwrapList(project?.project_members) ||
          unwrapList(project?.team_members);

        if (projectMembers.length) {
          setAssignments(
            projectMembers.map((item: any) => ({
              ...item,
              employee: item?.employee ?? item?.id ?? item?.employee_id ?? "",
              employee_id: item?.employee_id ?? item?.employeeId ?? "",
              daily_updates: normalizeDailyUpdates(item),
            }))
          );
        } else {
          setAssignments([]);
        }
      } else {
        setAssignments(normalizedAssignments);
      }
    } finally {
      setLoading(false);
    }
  }, [auth, projectId]);

  const loadEmployeeTickets = useCallback(async () => {
    const pid = cleanText(projectId);
    if (!pid) return;

    setTicketLoading(true);
    try {
      const response = await auth.authFetch(
        `${API_URL}/api/private-projects/${encodeURIComponent(pid)}/tickets/`,
        { method: "GET" }
      );

      if (!response.ok) {
        setEmployeeTickets([]);
        return;
      }

      const raw = await response.json().catch(() => []);
      const list = Array.isArray(raw) ? raw : (raw?.results ?? []);
      setEmployeeTickets(Array.isArray(list) ? list.map(unwrapTicket).filter(Boolean) : []);
    } catch {
      setEmployeeTickets([]);
    } finally {
      setTicketLoading(false);
    }
  }, [auth, projectId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    void loadEmployeeTickets();
  }, [loadEmployeeTickets]);

  // Resolve each plan assignment to the real employee record. Matching is done
  // using ALL identifiers belonging to that same employee, but ONLY employees
  // present in this project's plan are admitted into this set.
  const projectEmployees = useMemo(() => {
    const result: any[] = [];
    const seen = new Set<string>();

    const findEmployee = (assignment: any) => {
      const assignmentKeys = new Set(
        identityKeys([
          assignment?.employee,
          assignment?.employee_id,
          assignment?.employeeId,
          assignment?.user_id,
          assignment?.userId,
        ])
      );

      return (
        employees.find((employee: any) =>
          identityKeys(employee).some((key) => assignmentKeys.has(key))
        ) || null
      );
    };

    assignments.forEach((assignment: any) => {
      const employee = findEmployee(assignment);
      const keys = identityKeys([
        assignment?.employee,
        assignment?.employee_id,
        assignment?.employeeId,
        assignment?.user_id,
        assignment?.userId,
        employee,
      ]);

      const canonical = keys[0];
      if (!canonical || seen.has(canonical)) return;
      seen.add(canonical);

      result.push({ assignment, employee, keys });
    });

    return result;
  }, [assignments, employees]);

  const projectEmployeeKeySet = useMemo(() => {
    const set = new Set<string>();
    projectEmployees.forEach(({ keys }) => keys.forEach((key: string) => set.add(key)));
    return set;
  }, [projectEmployees]);

  // Tickets returned by the dedicated endpoint are already scoped to this
  // project via the bridge tables. No client-side employee-ID filtering needed.
  const projectTickets = useMemo(() => employeeTickets, [employeeTickets]);

  const filteredProjectTickets = useMemo(() => {
    const query = ticketSearch.trim().toLowerCase();
    const wantedStatus = normalizeStatus(ticketStatusFilter);

    return projectTickets.filter((ticket: any) => {
      const id = getTicketId(ticket);
      const employeeName = getTicketEmployeeName(ticket, employees);
      const titleValue = getTicketTitle(ticket);
      const description = getTicketDescription(ticket);
      const status = normalizeStatus(ticket?.status);
      const assignee = getTicketAssigneeName(ticket, employees);

      const matchesSearch =
        !query ||
        getTicketNumber(ticket).toLowerCase().includes(query) ||
        String(id ?? "").includes(query) ||
        employeeName.toLowerCase().includes(query) ||
        titleValue.toLowerCase().includes(query) ||
        description.toLowerCase().includes(query) ||
        assignee.toLowerCase().includes(query) ||
        status.includes(query);

      const matchesStatus = ticketStatusFilter === "all" || status === wantedStatus;
      return matchesSearch && matchesStatus;
    });
  }, [employees, projectTickets, ticketSearch, ticketStatusFilter]);

  const ticketStats = useMemo(() => {
    return {
      total: projectTickets.length,
      pending: projectTickets.filter((t) => normalizeStatus(t?.status) === "pending").length,
      inProgress: projectTickets.filter((t) => normalizeStatus(t?.status) === "in-progress").length,
      resolved: projectTickets.filter((t) => normalizeStatus(t?.status) === "resolved").length,
      closed: projectTickets.filter((t) => normalizeStatus(t?.status) === "closed").length,
    };
  }, [projectTickets]);

  const getTicketsForProjectEmployee = useCallback(
    (employeeKeys: string[]) => {
      const allowed = new Set(employeeKeys);
      return projectTickets.filter((ticket: any) =>
        getTicketEmployeeKeys(ticket).some((key) => allowed.has(key))
      );
    },
    [projectTickets]
  );

  const fetchTicketComments = useCallback(
    async (ticketId: number) => {
      setTicketCommentsLoading(true);
      try {
        const urls = [
          `${API_URL}/api/employee-tickets/${ticketId}/comments/`,
          `${API_URL}/api/employee-ticket-comments/?ticket=${ticketId}`,
          `${API_URL}/api/ticket-comments/?ticket=${ticketId}`,
        ];

        for (const url of urls) {
          const response = await auth.authFetch(url, { method: "GET" }).catch(() => null);
          if (!response?.ok) continue;

          const raw = await response.json().catch(() => []);
          const comments = normalizeComments(raw);
          setTicketComments(comments);
          return;
        }

        setTicketComments([]);
      } finally {
        setTicketCommentsLoading(false);
      }
    },
    [auth]
  );

  const handleAddEmployee = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedEmployeeId) {
        alert("Please select an employee to add.");
        return;
      }
      const pid = cleanText(projectId);
      if (!pid) return;

      setAddingEmployee(true);
      try {
        const payload: Record<string, any> = {
          employee: Number(selectedEmployeeId),
        };
        if (employeeDesignation.trim()) {
          payload.designation = employeeDesignation.trim();
        }
        if (assignmentStartDate.trim()) {
          payload.start_date = assignmentStartDate.trim();
        }
        if (assignmentEndDate.trim()) {
          payload.end_date = assignmentEndDate.trim();
        }
        if (assignmentWork.trim()) {
          payload.work = assignmentWork.trim();
        }

        const response = await auth.authFetch(
          `${API_URL}/api/private-projects/${encodeURIComponent(pid)}/plan/assignments/`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );

        if (!response.ok) {
          const errData = await response.json().catch(() => null);
          const errMsg =
            errData?.detail ||
            errData?.employee?.[0] ||
            errData?.error ||
            "Failed to add employee to project.";
          alert(typeof errMsg === "string" ? errMsg : JSON.stringify(errMsg));
          return;
        }

        setIsAddEmployeeOpen(false);
        setSelectedEmployeeId("");
        setEmployeeDesignation("");
        setAssignmentStartDate("");
        setAssignmentEndDate("");
        setAssignmentWork("");

        await loadData();
      } catch (err) {
        console.error("Error adding employee to project:", err);
        alert("Network error while adding employee.");
      } finally {
        setAddingEmployee(false);
      }
    },
    [
      assignmentEndDate,
      assignmentStartDate,
      assignmentWork,
      auth,
      employeeDesignation,
      loadData,
      projectId,
      selectedEmployeeId,
    ]
  );

  const stats = useMemo(() => {
    const completed = assignments.filter((a) => normalizeStatus(a.status) === "completed").length;
    const inProgress = assignments.filter((a) => {
      const status = normalizeStatus(a.status);
      return status === "in-progress" || status === "ongoing";
    }).length;
    const updates = assignments.reduce(
      (total, assignment) => total + normalizeDailyUpdates(assignment).length,
      0
    );
    const normProjStatus = normalizeStatus(projectStatus);
    const rawProgress =
      (projectMeta as any)?.completion_percentage ??
      (projectMeta as any)?.progress ??
      (projectMeta as any)?.completion ??
      (projectMeta as any)?.project?.completion_percentage ??
      null;
    const progress =
      rawProgress !== null && rawProgress !== undefined && !Number.isNaN(Number(rawProgress))
        ? Math.min(100, Math.max(0, Math.round(Number(rawProgress))))
        : normProjStatus === "completed"
        ? 100
        : normProjStatus === "ongoing"
        ? 50
        : 0;

    return {
      total: assignments.length,
      completed,
      inProgress,
      updates,
      progress,
    };
  }, [assignments, projectStatus, projectMeta]);

  const username = cleanText((auth as any)?.user?.username) || "Admin";

  if (!cleanText(projectId)) return null;

  const statusStyle = getStatusStyle(projectStatus);

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <AdminSidebar username={username} />

      <main className="lg:pl-64 pt-20 lg:pt-24 pb-16">
        <div className="mx-auto max-w-[1500px] px-5 lg:px-8">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Project Management
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Projects</span>
              <ChevronRight className="h-3 w-3" />
              <span>Private Projects</span>
              <ChevronRight className="h-3 w-3" />
              <span className="font-mono font-medium text-slate-600">#{cleanText(projectId)}</span>
            </div>
          </div>
        </div>

        {/* HERO */}
        <section className="relative mx-5 mt-4 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#0b1638] via-[#172f73] to-[#315ed8] text-white shadow-[0_20px_60px_rgba(37,72,150,0.18)] lg:mx-auto lg:max-w-[1500px]">
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -left-24 bottom-[-120px] h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl" />

          <div className="relative mx-auto max-w-[1500px] px-5 py-8 lg:px-8">
            <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-lg backdrop-blur">
                  <FolderKanban className="h-7 w-7" />
                </div>

                <div>
                  <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    Project Management
                  </div>

                  <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                    {title || "Private Project Plan"}
                  </h1>

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-blue-100">
                    <span className="font-mono">
                      Project #{cleanText(projectId)}
                    </span>

                    <span className="h-1 w-1 rounded-full bg-blue-300" />

                    <span>
                      {loading ? "Loading project..." : "Private project"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Badge className={`border px-3 py-1.5 capitalize ${statusStyle.badge}`}>
                  <span className={`mr-2 h-2 w-2 rounded-full ${statusStyle.dot}`} />
                  {projectStatus || "planned"}
                </Badge>

                <Button
                  type="button"
                  onClick={() => {
                    setAssignmentStartDate(startDate || "");
                    setAssignmentEndDate(endDate || "");
                    setIsAddEmployeeOpen(true);
                  }}
                  className="h-11 rounded-xl bg-white/15 border border-white/20 px-4 text-xs font-semibold text-white shadow-sm hover:bg-white/25 transition backdrop-blur"
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  Add Employee
                </Button>

                <Link
                  href={`/admin1/dashboard/tickets/new?projectId=${encodeURIComponent(cleanText(projectId))}&from=${encodeURIComponent(`/admin1/private-projects/${cleanText(projectId)}/view`)}`}
                >
                  <Button
                    type="button"
                    className="h-11 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 text-xs font-semibold text-white shadow-md transition"
                  >
                    <Ticket className="mr-2 h-4 w-4" />
                    Create Ticket
                  </Button>
                </Link>

                <Button
                  type="button"
                  onClick={() => router.push(`/admin1/private-projects/${encodeURIComponent(cleanText(projectId))}`)}
                  className="h-11 rounded-xl bg-white px-5 text-xs font-semibold text-blue-700 shadow-lg hover:bg-blue-50 transition"
                >
                  <PencilLine className="mr-2 h-4 w-4 text-blue-700" />
                  Edit Plan
                </Button>
              </div>
            </div>

            {/* QUICK STATS */}
            <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <Users className="h-5 w-5 text-blue-100" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{stats.total}</div>
                    <div className="text-xs text-blue-200">Team Members</div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <Activity className="h-5 w-5 text-blue-100" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{stats.inProgress}</div>
                    <div className="text-xs text-blue-200">In Progress</div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <CheckCircle2 className="h-5 w-5 text-blue-100" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{stats.completed}</div>
                    <div className="text-xs text-blue-200">Completed</div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <ListChecks className="h-5 w-5 text-blue-100" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{stats.updates}</div>
                    <div className="text-xs text-blue-200">Daily Updates</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PAGE BODY */}
        <div className="mx-auto max-w-[1500px] px-5 py-7 lg:px-8">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            {/* LEFT COLUMN */}
            <div className="space-y-6">
              {/* CARD 1: PLAN DETAILS & SCOPE */}
              <Card className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
                <CardHeader className="border-b border-slate-100 bg-white px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <FolderKanban className="h-4 w-4" />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-bold text-slate-900">
                          Project Plan & Scope
                        </CardTitle>
                        <p className="text-[11px] text-slate-500">Timeline milestones, schedule and delivery instructions</p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/admin1/private-projects/${encodeURIComponent(cleanText(projectId))}`)}
                      className="h-8 rounded-lg border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600 shadow-none transition"
                    >
                      <PencilLine className="mr-1.5 h-3.5 w-3.5 text-slate-400" />
                      Edit Plan
                    </Button>
                  </div>
                </CardHeader>

                {/* Key schedule row - clean definition strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 bg-slate-50/50 border-b border-slate-100">
                  <div className="p-4 sm:px-6 sm:py-3.5 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-indigo-500" />
                      Start Date
                    </div>
                    <div className="text-sm font-bold text-slate-900">{formatDate(startDate)}</div>
                  </div>

                  <div className="p-4 sm:px-6 sm:py-3.5 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Flag className="h-3.5 w-3.5 text-rose-500" />
                      Target Completion
                    </div>
                    <div className="text-sm font-bold text-slate-900">{formatDate(endDate)}</div>
                  </div>

                  <div className="p-4 sm:px-6 sm:py-3.5 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Clock3 className="h-3.5 w-3.5 text-amber-500" />
                      Project Status
                    </div>
                    <div>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${statusClass(projectStatus)}`}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {statusLabel(projectStatus)}
                      </span>
                    </div>
                  </div>
                </div>

                <CardContent className="p-6 space-y-6 bg-white">
                  {/* Project Timeline & Milestones */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
                      Project Timeline & Milestones
                    </h3>
                    {timeline ? (
                      <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap pl-3.5 border-l-2 border-indigo-200">
                        {timeline}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic pl-3.5 border-l-2 border-slate-200">
                        No project timeline or milestone schedule has been recorded yet.
                      </p>
                    )}
                  </div>

                  <div className="border-t border-slate-100" />

                  {/* Work Plan & Instructions */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                      Work Plan & Delivery Scope
                    </h3>
                    <div className="pl-3.5 border-l-2 border-emerald-300">
                      <WorkPlanMarkdownRenderer content={details} />
                    </div>

                    <WorkPlanAttachments
                      projectId={projectId}
                      initialAttachments={attachments}
                      canManage={true}
                      onAttachmentsChange={setAttachments}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* CARD 2: ASSIGNED TEAM MEMBERS */}
              <Card className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
                <CardHeader className="border-b border-slate-100 bg-white px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <Users className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-sm font-bold text-slate-900">
                            Assigned Team Members
                          </CardTitle>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                            {projectEmployees.length}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">Employees allocated to this private project</p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setAssignmentStartDate(startDate || "");
                        setAssignmentEndDate(endDate || "");
                        setIsAddEmployeeOpen(true);
                      }}
                      className="h-8 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700 transition"
                    >
                      <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                      Add Employee
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="p-0">
                  {loading ? (
                    <LoadingBox text="Loading assigned employees..." />
                  ) : projectEmployees.length === 0 ? (
                    <div className="py-12 px-6 text-center space-y-3">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-500">
                        <Users className="h-6 w-6" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-slate-900">No employees assigned yet</h4>
                        <p className="text-xs text-slate-500 max-w-sm mx-auto">
                          Add team members to this project to track assignments and work updates.
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setAssignmentStartDate(startDate || "");
                          setAssignmentEndDate(endDate || "");
                          setIsAddEmployeeOpen(true);
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold px-4 h-8"
                      >
                        <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                        Add First Employee
                      </Button>
                    </div>
                  ) : (
                    <>
                      {/* Desktop Tabular View */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50/60 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              <th className="py-3 pl-6 pr-4">Member</th>
                              <th className="py-3 px-4">Role / Designation</th>
                              <th className="py-3 px-4">Assignment Period</th>
                              <th className="py-3 px-4">Work Scope</th>
                              <th className="py-3 pl-4 pr-6 text-right">Project Tickets</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {projectEmployees.map(({ assignment, employee, keys }: any, index: number) => {
                              const name = cleanText(assignment?.name) || cleanText(employee?.name) || cleanText(employee?.username) || "Employee";
                              const employeeId = cleanText(assignment?.employee_id) || cleanText(employee?.employee_id) || cleanText(assignment?.employee) || cleanText(employee?.id) || "-";
                              const designation = cleanText(assignment?.designation) || cleanText(employee?.designation) || "Team Member";
                              const assignmentStart = formatDate(assignment?.start_date);
                              const assignmentEnd = formatDate(assignment?.end_date);
                              const work = cleanText(assignment?.work);
                              const initials = name.split(/\s+/).map((part: string) => part[0]).join("").slice(0, 2).toUpperCase() || "EM";
                              const empTickets = getTicketsForProjectEmployee(keys);

                              return (
                                <tr key={`${employeeId}-${index}`} className="hover:bg-slate-50/60 transition-colors group">
                                  {/* Member */}
                                  <td className="py-3.5 pl-6 pr-4 whitespace-nowrap">
                                    <div className="flex items-center gap-3">
                                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 border border-indigo-100 text-xs font-bold text-indigo-700">
                                        {initials}
                                      </div>
                                      <div>
                                        <div className="font-semibold text-sm text-slate-900 group-hover:text-indigo-600 transition">
                                          {name}
                                        </div>
                                        <div className="font-mono text-xs text-slate-400">
                                          #{employeeId}
                                        </div>
                                      </div>
                                    </div>
                                  </td>

                                  {/* Role */}
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <span className="text-xs font-medium text-slate-700">
                                      {designation}
                                    </span>
                                  </td>

                                  {/* Assignment Period */}
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <div className="text-xs text-slate-600 font-medium flex items-center gap-1.5">
                                      <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                                      <span>{assignmentStart}</span>
                                      <span className="text-slate-400">→</span>
                                      <span>{assignmentEnd}</span>
                                    </div>
                                  </td>

                                  {/* Work Scope */}
                                  <td className="py-3.5 px-4">
                                    {work ? (
                                      <div className="text-xs text-slate-600 max-w-xs truncate font-normal" title={work}>
                                        {work}
                                      </div>
                                    ) : (
                                      <span className="text-xs text-slate-400 italic">No specific scope</span>
                                    )}
                                  </td>

                                  {/* Project Tickets */}
                                  <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                                    {empTickets.length > 0 ? (
                                      <Badge variant="outline" className="text-[11px] font-semibold border-indigo-200 bg-indigo-50 text-indigo-700">
                                        {empTickets.length} {empTickets.length === 1 ? "ticket" : "tickets"}
                                      </Badge>
                                    ) : (
                                      <span className="text-xs text-slate-400">—</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Stacked List */}
                      <div className="md:hidden divide-y divide-slate-100">
                        {projectEmployees.map(({ assignment, employee, keys }: any, index: number) => {
                          const name = cleanText(assignment?.name) || cleanText(employee?.name) || cleanText(employee?.username) || "Employee";
                          const employeeId = cleanText(assignment?.employee_id) || cleanText(employee?.employee_id) || cleanText(assignment?.employee) || cleanText(employee?.id) || "-";
                          const designation = cleanText(assignment?.designation) || cleanText(employee?.designation) || "Team Member";
                          const assignmentStart = formatDate(assignment?.start_date);
                          const assignmentEnd = formatDate(assignment?.end_date);
                          const work = cleanText(assignment?.work);
                          const initials = name.split(/\s+/).map((part: string) => part[0]).join("").slice(0, 2).toUpperCase() || "EM";
                          const empTickets = getTicketsForProjectEmployee(keys);

                          return (
                            <div key={`${employeeId}-${index}-mob`} className="p-4 space-y-2.5">
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 border border-indigo-100 text-xs font-bold text-indigo-700">
                                    {initials}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-sm text-slate-900 truncate">{name}</div>
                                    <div className="text-xs text-slate-500 font-medium">{designation} • #{employeeId}</div>
                                  </div>
                                </div>
                                {empTickets.length > 0 && (
                                  <Badge variant="outline" className="text-[10px] font-semibold border-indigo-200 bg-indigo-50 text-indigo-700">
                                    {empTickets.length} {empTickets.length === 1 ? "ticket" : "tickets"}
                                  </Badge>
                                )}
                              </div>

                              <div className="text-xs text-slate-600 flex items-center gap-1.5 pl-12">
                                <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                                <span>{assignmentStart} → {assignmentEnd}</span>
                              </div>

                              {work && (
                                <div className="text-xs text-slate-600 pl-12 line-clamp-2">
                                  {work}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* CARD 3: EMPLOYEE TICKETS */}
              <Card className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
                <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Ticket className="h-4 w-4 text-amber-600" />
                      <CardTitle className="text-base font-bold text-slate-900">
                        Project Tickets
                      </CardTitle>
                      <div className="hidden sm:flex items-center gap-1.5">
                        <Badge variant="outline" className="text-xs font-semibold bg-white text-slate-600 border-slate-200">
                          {ticketStats.total} Total
                        </Badge>
                        <Badge variant="outline" className="text-xs font-medium border-amber-200 bg-amber-50 text-amber-700">
                          {ticketStats.pending} Pending
                        </Badge>
                        <Badge variant="outline" className="text-xs font-medium border-blue-200 bg-blue-50 text-blue-700">
                          {ticketStats.inProgress} Active
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin1/dashboard/tickets/new?projectId=${encodeURIComponent(cleanText(projectId))}&from=${encodeURIComponent(`/admin1/private-projects/${cleanText(projectId)}/view`)}`}
                      >
                        <Button
                          type="button"
                          size="sm"
                          className="h-8 rounded-lg bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700 transition"
                        >
                          <Plus className="mr-1.5 h-3.5 w-3.5" />
                          Create Ticket
                        </Button>
                      </Link>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-lg border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
                        onClick={() => void loadEmployeeTickets()}
                        disabled={ticketLoading}
                      >
                        <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${ticketLoading ? "animate-spin" : ""}`} />
                        Refresh
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-0">
                  {/* Search and filter bar */}
                  <div className="border-b border-slate-100 bg-slate-50/40 p-4">
                    <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_180px] gap-3">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          value={ticketSearch}
                          onChange={(event) => setTicketSearch(event.target.value)}
                          placeholder="Search tickets by employee, title, description..."
                          className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-xs outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 transition"
                        />
                        {ticketSearch ? (
                          <button
                            type="button"
                            className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:bg-slate-100"
                            onClick={() => setTicketSearch("")}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>

                      <select
                        value={ticketStatusFilter}
                        onChange={(event) => setTicketStatusFilter(event.target.value)}
                        className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 text-slate-700"
                      >
                        <option value="all">All Statuses ({ticketStats.total})</option>
                        <option value="pending">Pending ({ticketStats.pending})</option>
                        <option value="in-progress">In Progress ({ticketStats.inProgress})</option>
                        <option value="resolved">Resolved ({ticketStats.resolved})</option>
                        <option value="closed">Closed ({ticketStats.closed})</option>
                      </select>
                    </div>
                  </div>

                  {ticketLoading ? (
                    <LoadingBox text="Loading tickets..." />
                  ) : filteredProjectTickets.length === 0 ? (
                    <EmptyBox
                      icon={<Ticket className="h-6 w-6" />}
                      title={projectTickets.length ? "No matching tickets" : "No tickets created yet"}
                      text={
                        projectTickets.length
                          ? "Try changing your search keywords or status filter."
                          : "No tickets have been created for this project yet. Use Create Ticket to assign one."
                      }
                      action={
                        !projectTickets.length ? (
                          <Link
                            href={`/admin1/dashboard/tickets/new?projectId=${encodeURIComponent(cleanText(projectId))}&from=${encodeURIComponent(`/admin1/private-projects/${cleanText(projectId)}/view`)}`}
                          >
                            <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs">
                              <Plus className="mr-1.5 h-3.5 w-3.5" />
                              Create First Ticket
                            </Button>
                          </Link>
                        ) : null
                      }
                    />
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {filteredProjectTickets.map((ticket: any, index: number) => {
                        const ticketId = getTicketId(ticket);
                        const employeeName = getTicketEmployeeName(ticket, employees);
                        const employeeKeys = getTicketEmployeeKeys(ticket);
                        const employee = employees.find((item: any) => identityKeys(item).some((key) => employeeKeys.includes(key)));
                        const employeeCode = cleanText(employee?.employee_id) || cleanText(ticket?.employee?.employee_id) || cleanText(ticket?.employee_id);
                        const assigneeName = getTicketAssigneeName(ticket, employees);
                        const createdAt = ticket?.created_at ?? ticket?.createdAt;
                        const priority = normalizePriority(ticket?.priority);

                        const projectParam = projectId ? encodeURIComponent(String(projectId)) : "";
                        const returnRoute = projectParam ? `/admin1/private-projects/${projectParam}/view` : "";
                        const ticketHref = ticketId
                          ? `/admin1/dashboard/tickets/${ticketId}${returnRoute ? `?projectId=${projectParam}&from=${encodeURIComponent(returnRoute)}` : ""}`
                          : "#";

                        return (
                          <Link
                            key={ticketId ?? `${getTicketNumber(ticket)}-${index}`}
                            href={ticketHref}
                            className="group block p-4 sm:p-5 transition hover:bg-slate-50/70"
                            onClick={(event) => {
                              if (!ticketId) event.preventDefault();
                            }}
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs font-semibold text-slate-500">
                                    {getTicketNumber(ticket)}
                                  </span>
                                  <Badge variant="outline" className={`text-[11px] font-semibold px-2 py-0.5 capitalize ${statusClass(ticket?.status)}`}>
                                    {statusLabel(ticket?.status)}
                                  </Badge>
                                  <Badge variant="outline" className={`text-[11px] font-medium px-2 py-0.5 capitalize ${priorityClass(priority)}`}>
                                    {priority}
                                  </Badge>
                                </div>

                                <h4 className="text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition">
                                  {getTicketTitle(ticket)}
                                </h4>

                                {getTicketDescription(ticket) ? (
                                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                                    {getTicketDescription(ticket)}
                                  </p>
                                ) : null}

                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 pt-1">
                                  <span className="inline-flex items-center gap-1 text-slate-600">
                                    <User className="h-3 w-3 text-slate-400" />
                                    {employeeName} {employeeCode ? `(${employeeCode})` : ""}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-slate-600">
                                    <UserPlus className="h-3 w-3 text-slate-400" />
                                    {assigneeName}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-slate-400">
                                    <Clock3 className="h-3 w-3" />
                                    {formatDateTime(createdAt)}
                                  </span>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center sm:self-center">
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 group-hover:translate-x-0.5 transition">
                                  View →
                                </span>
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* RIGHT SIDEBAR / PROJECT SNAPSHOT */}
            <aside className="space-y-5">
              {/* PROJECT SNAPSHOT */}
              <Card className="overflow-hidden rounded-2xl border-slate-200 bg-white shadow-sm">
                <div className="bg-gradient-to-br from-[#14245a] via-[#284ca8] to-[#5944d9] p-6 text-white">
                  <div className="mb-5 flex items-center justify-between">
                    <div className="rounded-xl border border-white/20 bg-white/10 p-3">
                      <FolderKanban className="h-6 w-6" />
                    </div>

                    <Badge className="border-white/20 bg-white/10 text-white">
                      Private Project
                    </Badge>
                  </div>

                  <div className="text-xs font-medium uppercase tracking-wider text-blue-200">
                    Project Snapshot
                  </div>

                  <h3 className="mt-2 line-clamp-2 text-xl font-bold">
                    {title || "Your Project Name"}
                  </h3>

                  <div className="mt-2 text-xs text-blue-200">
                    Project #{cleanText(projectId)}
                  </div>
                </div>

                <CardContent className="space-y-5 p-5">
                  {/* PROGRESS */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">
                        Assignment Progress
                      </span>

                      <span className="text-sm font-bold text-slate-900">
                        {stats.progress}%
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all"
                        style={{
                          width: `${stats.progress}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* TEAM */}
                  <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-blue-100 p-2">
                        <Users className="h-4 w-4 text-blue-600" />
                      </div>

                      <div>
                        <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                          Team
                        </div>

                        <div className="text-sm font-bold text-slate-900">
                          {stats.total}{" "}
                          {stats.total === 1 ? "Member" : "Members"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* TICKETS SUMMARY */}
                  <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-amber-100 p-2">
                        <Ticket className="h-4 w-4 text-amber-600" />
                      </div>

                      <div>
                        <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                          Project Tickets
                        </div>

                        <div className="text-sm font-bold text-slate-900">
                          {ticketStats.total}{" "}
                          {ticketStats.total === 1 ? "Ticket" : "Tickets"}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                      <div className="rounded-lg bg-white px-3 py-2">
                        <div className="text-slate-400">Pending</div>
                        <div className="mt-0.5 font-bold text-amber-700">
                          {ticketStats.pending}
                        </div>
                      </div>

                      <div className="rounded-lg bg-white px-3 py-2">
                        <div className="text-slate-400">Active</div>
                        <div className="mt-0.5 font-bold text-blue-700">
                          {ticketStats.inProgress}
                        </div>
                      </div>

                      <div className="rounded-lg bg-white px-3 py-2">
                        <div className="text-slate-400">Resolved</div>
                        <div className="mt-0.5 font-bold text-emerald-700">
                          {ticketStats.resolved}
                        </div>
                      </div>

                      <div className="rounded-lg bg-white px-3 py-2">
                        <div className="text-slate-400">Closed</div>
                        <div className="mt-0.5 font-bold text-slate-700">
                          {ticketStats.closed}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SCHEDULE */}
                  <div>
                    <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Schedule
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                        <div className="rounded-lg bg-blue-100 p-2">
                          <CalendarDays className="h-4 w-4 text-blue-600" />
                        </div>

                        <div className="min-w-0">
                          <div className="text-[10px] text-slate-400">
                            Start date
                          </div>

                          <div className="text-xs font-semibold text-slate-800">
                            {formatDate(startDate)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                        <div className="rounded-lg bg-violet-100 p-2">
                          <Flag className="h-4 w-4 text-violet-600" />
                        </div>

                        <div className="min-w-0">
                          <div className="text-[10px] text-slate-400">
                            Target date
                          </div>

                          <div className="text-xs font-semibold text-slate-800">
                            {formatDate(endDate)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* STATUS */}
                  <div>
                    <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Current Status
                    </div>

                    <div
                      className={`flex items-center gap-3 rounded-xl border p-3 ${statusStyle.badge}`}
                    >
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${statusStyle.dot}`}
                      />

                      <div>
                        <div className="text-xs font-bold capitalize">
                          {projectStatus || "planned"}
                        </div>

                        <div className="text-[10px] opacity-75">
                          Project status
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* TIMELINE PREVIEW */}
              <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <Clock3 className="h-4 w-4 text-violet-600" />

                    <CardTitle className="text-sm font-bold">
                      Timeline
                    </CardTitle>
                  </div>
                </CardHeader>

                <CardContent>
                  <div className="rounded-xl border border-violet-100 bg-violet-50/50 p-4">
                    {timeline ? (
                      <p className="whitespace-pre-wrap text-xs leading-5 text-slate-600">
                        {timeline}
                      </p>
                    ) : (
                      <div className="text-xs text-slate-500">
                        Milestones and project phases will appear here.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* WORK PLAN PREVIEW */}
              <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-emerald-600" />

                    <CardTitle className="text-sm font-bold">
                      Work Plan
                    </CardTitle>
                  </div>
                </CardHeader>

                <CardContent>
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                    {details ? (
                      <p className="line-clamp-7 whitespace-pre-wrap text-xs leading-5 text-slate-600">
                        {details}
                      </p>
                    ) : (
                      <div className="text-xs text-slate-500">
                        No work plan has been added yet.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* READ-ONLY INFO CARD */}
              <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50 p-5">
                <div className="flex gap-3">
                  <div className="rounded-xl bg-white p-2.5 shadow-sm">
                    <FolderKanban className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-800">Read-only view</div>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Project assignments, ticket information and comments can be viewed here. No project or ticket changes can be made from this page.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* COMMENTS MODAL */}
      {commentsTicketId !== null ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Ticket Comments</h2>
                <div className="mt-0.5 text-xs text-slate-500">Ticket #{commentsTicketId} • Read-only view</div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setCommentsTicketId(null)}
                className="h-8 w-8 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="overflow-y-auto p-6">
              {ticketCommentsLoading ? (
                <LoadingBox text="Loading comments..." />
              ) : ticketComments.length === 0 ? (
                <EmptyBox icon={<MessageSquare className="h-6 w-6" />} title="No comments yet" text="There are no comments available for this ticket." />
              ) : (
                <div className="space-y-3">
                  {ticketComments.map((comment: any, index: number) => (
                    <div key={String(comment?.id ?? `${commentsTicketId}-${index}`)} className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="truncate text-xs font-semibold text-slate-700">{comment?.author || "Unknown"}</div>
                        {comment?.created_at ? <div className="shrink-0 text-[11px] text-slate-400">{formatDateTime(comment.created_at)}</div> : null}
                      </div>
                      <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{comment.text}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* ADD EMPLOYEE MODAL */}
      {isAddEmployeeOpen ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Add Employee to Project
                  </h2>
                  <p className="text-xs text-slate-500">
                    Project #{cleanText(projectId)} • {title || "Private Project"}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setIsAddEmployeeOpen(false)}
                disabled={addingEmployee}
                className="h-8 w-8 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form onSubmit={handleAddEmployee} className="flex flex-col overflow-y-auto p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Select Employee <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedEmployeeId}
                  onChange={(e) => {
                    const empId = e.target.value;
                    setSelectedEmployeeId(empId);
                    const found = employees.find((emp) => String(emp.id) === String(empId));
                    if (found && found.designation) {
                      setEmployeeDesignation(found.designation);
                    }
                  }}
                  required
                  disabled={addingEmployee}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-500"
                >
                  <option value="">-- Select an employee --</option>
                  {employees.map((emp) => {
                    const empKeys = identityKeys(emp);
                    const isAlreadyAssigned = empKeys.some((k) => projectEmployeeKeySet.has(k));
                    const empName = cleanText(emp.name) || cleanText(emp.username) || "Employee";
                    const empCode = cleanText(emp.employee_id) || "";
                    return (
                      <option
                        key={emp.id}
                        value={String(emp.id)}
                        disabled={isAlreadyAssigned}
                      >
                        {empName} {empCode ? `(${empCode})` : ""} {isAlreadyAssigned ? "— Already Assigned" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Designation / Role
                </label>
                <Input
                  type="text"
                  placeholder="e.g. Lead Frontend Developer"
                  value={employeeDesignation}
                  onChange={(e) => setEmployeeDesignation(e.target.value)}
                  disabled={addingEmployee}
                  className="rounded-xl border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Assignment Start
                  </label>
                  <Input
                    type="date"
                    value={assignmentStartDate}
                    onChange={(e) => setAssignmentStartDate(e.target.value)}
                    disabled={addingEmployee}
                    className="rounded-xl border-slate-200 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Assignment End
                  </label>
                  <Input
                    type="date"
                    value={assignmentEndDate}
                    onChange={(e) => setAssignmentEndDate(e.target.value)}
                    disabled={addingEmployee}
                    className="rounded-xl border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Work / Scope Instructions
                </label>
                <Textarea
                  placeholder="Describe assigned responsibilities, modules, or tasks..."
                  value={assignmentWork}
                  onChange={(e) => setAssignmentWork(e.target.value)}
                  disabled={addingEmployee}
                  rows={3}
                  className="rounded-xl border-slate-200 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddEmployeeOpen(false)}
                  disabled={addingEmployee}
                  className="rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={addingEmployee || !selectedEmployeeId}
                  className="rounded-xl bg-indigo-600 px-5 text-white hover:bg-indigo-700"
                >
                  {addingEmployee ? "Adding..." : "Add to Project"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SnapshotRow({
  label,
  value,
  valueClass = "text-slate-900",
}: {
  label: string;
  value: ReactNode;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 last:border-0 last:pb-0">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <span className={`text-right text-xs font-semibold ${valueClass}`}>{value || "-"}</span>
    </div>
  );
}

function LoadingBox({ text }: { text: string }) {
  return (
    <div className="py-12 text-center">
      <RefreshCw className="mx-auto mb-3 h-5 w-5 animate-spin text-indigo-500" />
      <div className="text-sm font-medium text-slate-600">{text}</div>
    </div>
  );
}

function EmptyBox({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="py-12 px-4 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
        {icon}
      </div>
      <div className="text-sm font-semibold text-slate-800">{title}</div>
      <div className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500">{text}</div>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
