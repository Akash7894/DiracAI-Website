"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { API_URL } from "@/lib/config";
import useAuth from "@/hooks/useAuth";

import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Filter,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Ticket,
  User,
  UserPlus,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type TicketStatus =
  | "open"
  | "in_progress"
  | "resolved"
  | "closed";

type TicketPriority =
  | "low"
  | "medium"
  | "high"
  | "urgent";

interface Employee {
  id: number | string;
  employee_id?: string;
  name?: string;
  username?: string;
  email?: string;
  designation?: string;
}

interface TicketComment {
  id?: number;
  text?: string;
  author?: string;
  employee_name?: string;
  created_at?: string;
  createdAt?: string;
}

interface AssignmentHistory {
  id?: number;
  from_employee?: number | null;
  to_employee?: number | null;
  by?: number | null;
  reason?: string;
  at?: string;
}

interface EmployeeTicket {
  id: number;
  ticket_number?: string;
  title: string;
  description?: string;
  category?: string;
  status?: TicketStatus;
  priority?: TicketPriority;

  employee?: number | {
    id?: number;
    name?: string;
    employee_id?: string;
  };

  employee_id?: number;
  employee_name?: string;

  assigned_to?: number | {
    id?: number;
    name?: string;
    employee_id?: string;
  } | null;

  assigned_to_name?: string;
  assigned_at?: string | null;

  created_by?: {
  id?: number;
  name?: string;
  };
  created_at?: string;
  updated_at?: string;
  closed_at?: string | null;

  assignment_history?: AssignmentHistory[];
  comments?: TicketComment[];
  project?: {
    id?: number | string;
    name?: string;
  } | null;
}

interface Props {
  employees?: Employee[];
}

const normalizeStatus = (value: unknown): TicketStatus => {
  const status = String(value || "").toLowerCase().trim();

  if (
    status === "in-progress" ||
    status === "in progress" ||
    status === "in_progress"
  ) {
    return "in_progress";
  }

  if (status === "resolved") return "resolved";
  if (status === "closed") return "closed";

  return "open";
};

const normalizePriority = (value: unknown): TicketPriority => {
  const priority = String(value || "").toLowerCase().trim();

  if (priority === "urgent") return "urgent";
  if (priority === "high") return "high";
  if (priority === "low") return "low";

  return "medium";
};

const getId = (value: unknown): number | null => {
  if (value === null || value === undefined) return null;

  if (typeof value === "object") {
    const id = (value as any)?.id;
    const parsed = Number(id);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const getEmployeeName = (
  employee: Employee | undefined,
  fallback = "Employee"
) => {
  if (!employee) return fallback;

  return (
    employee.name ||
    employee.username ||
    employee.employee_id ||
    employee.email ||
    fallback
  );
};

const getTicketEmployeeId = (ticket: EmployeeTicket) => {
  return (
    getId(ticket.employee) ??
    getId(ticket.employee_id) ??
    null
  );
};

const getTicketAssigneeId = (ticket: EmployeeTicket) => {
  return getId(ticket.assigned_to);
};

const formatDate = (value?: string | null) => {
  if (!value) return "-";

  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
};

const getTicketModifiedTime = (ticket: any): number => {
  const timeStr = ticket?.updated_at || ticket?.modified_at || ticket?.created_at;
  if (timeStr) {
    const time = new Date(timeStr).getTime();
    if (!isNaN(time)) return time;
  }
  return Number(ticket?.id) || 0;
};

const statusLabel = (status: TicketStatus) => {
  switch (status) {
    case "in_progress":
      return "In Progress";
    case "resolved":
      return "Resolved";
    case "closed":
      return "Closed";
    default:
      return "Open";
  }
};

const statusClass = (status: TicketStatus) => {
  switch (status) {
    case "in_progress":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "resolved":
      return "bg-green-100 text-green-700 border-green-200";
    case "closed":
      return "bg-gray-100 text-gray-700 border-gray-200";
    default:
      return "bg-yellow-100 text-yellow-700 border-yellow-200";
  }
};

const priorityClass = (priority: TicketPriority) => {
  switch (priority) {
    case "urgent":
      return "bg-red-100 text-red-700 border-red-200";
    case "high":
      return "bg-orange-100 text-orange-700 border-orange-200";
    case "low":
      return "bg-gray-100 text-gray-600 border-gray-200";
    default:
      return "bg-blue-100 text-blue-700 border-blue-200";
  }
};

export default function EmployeeTicketManagement({
  employees = [],
}: Props) {
  const auth = useAuth();
  const router = useRouter();

  const [tickets, setTickets] = useState<EmployeeTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize] = useState<number>(10);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | TicketStatus
  >("all");

  const [priorityFilter, setPriorityFilter] = useState<
    "all" | TicketPriority
  >("all");

  const [assignmentFilter, setAssignmentFilter] = useState<
    "all" | "assigned" | "unassigned"
  >("all");

  const [projectFilter, setProjectFilter] = useState<
    "all" | "project" | "direct"
  >("all");

  const [createOpen, setCreateOpen] = useState(false);

  // Separate Active vs Closed Tickets
  const searchParams = useSearchParams();
  const tabParam = searchParams?.get("tab");
  const [ticketTab, setTicketTab] = useState<"active" | "closed">(
    tabParam === "closed" ? "closed" : "active"
  );

  useEffect(() => {
    if (tabParam === "closed") {
      setTicketTab("closed");
    } else if (tabParam === "active") {
      setTicketTab("active");
    }
  }, [tabParam]);

  const handleTabChange = (tab: "active" | "closed") => {
    setTicketTab(tab);
    setCurrentPage(1);
    if (tab === "active" && statusFilter === "closed") {
      setStatusFilter("all");
    }
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState({}, "", url.toString());
    } catch {}
  };

  const activeTicketsCount = useMemo(() => {
    return tickets.filter((t) => normalizeStatus(t.status) !== "closed").length;
  }, [tickets]);

  const closedTicketsCount = useMemo(() => {
    return tickets.filter((t) => normalizeStatus(t.status) === "closed").length;
  }, [tickets]);

  const [newEmployee, setNewEmployee] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPriority, setNewPriority] =
    useState<TicketPriority>("medium");

  const [refreshing, setRefreshing] = useState(false);

  const employeeMap = useMemo(() => {
    const map = new Map<number, Employee>();

    employees.forEach((employee) => {
      if (employee.id) {
        map.set(Number(employee.id), employee);
      }
    });

    return map;
  }, [employees]);

  const sortedTickets = useMemo(() => {
    return [...tickets].sort((a, b) => {
      const timeA = getTicketModifiedTime(a);
      const timeB = getTicketModifiedTime(b);
      if (timeB !== timeA) return timeB - timeA;
      return Number(b.id || 0) - Number(a.id || 0);
    });
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const query = search.trim().toLowerCase();

    return sortedTickets.filter((ticket) => {
      const ticketStatus = normalizeStatus(ticket.status);
      const ticketPriority = normalizePriority(ticket.priority);

      // Separate Active vs Closed
      if (ticketTab === "active") {
        if (ticketStatus === "closed") return false;
      } else {
        if (ticketStatus !== "closed") return false;
      }

      const employeeId = getTicketEmployeeId(ticket);
      const employee = employeeId
        ? employeeMap.get(employeeId)
        : undefined;

      const employeeName =
        ticket.employee_name ||
        getEmployeeName(employee, `Employee #${employeeId || ""}`);

      const assigneeId = getTicketAssigneeId(ticket);
      const assignee =
        assigneeId ? employeeMap.get(assigneeId) : undefined;

      const assigneeName =
        ticket.assigned_to_name ||
        getEmployeeName(assignee, "Unassigned");

      const projectName = ticket.project?.name || "";

      const searchable = [
        ticket.ticket_number,
        ticket.id,
        ticket.title,
        ticket.description,
        ticket.category,
        employeeName,
        assigneeName,
        projectName,
        projectName ? "project" : "no project direct",
        ticketStatus,
        ticketPriority,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !query || searchable.includes(query);

      const matchesStatus =
        ticketTab === "closed"
          ? true
          : statusFilter === "all"
          ? true
          : ticketStatus === statusFilter;

      const matchesPriority =
        priorityFilter === "all" ||
        ticketPriority === priorityFilter;

      const matchesAssignment =
        assignmentFilter === "all" ||
        (assignmentFilter === "assigned"
          ? !!assigneeId
          : !assigneeId);

      const hasProject = Boolean(ticket.project && ticket.project.name);
      const matchesProject =
        projectFilter === "all" ||
        (projectFilter === "project" ? hasProject : !hasProject);

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority &&
        matchesAssignment &&
        matchesProject
      );
    });
  }, [
    tickets,
    sortedTickets,
    ticketTab,
    search,
    statusFilter,
    priorityFilter,
    assignmentFilter,
    projectFilter,
    employeeMap,
  ]);

  const loadTickets = async () => {
    setLoading(true);

    try {
      const response = await auth.authFetch(
        `${API_URL}/api/employee-tickets/?ordering=-updated_at`,
        {
          method: "GET",
        }
      );

      if (!response.ok) {
        const body = await response.text().catch(() => "");
        console.error(
          "Failed to load tickets:",
          response.status,
          body
        );
        setTickets([]);
        return;
      }

      const data = await response.json();

      let result: any[] = [];

      if (Array.isArray(data)) {
        result = data;
      } else if (Array.isArray(data?.results)) {
        result = data.results;
      } else if (Array.isArray(data?.tickets)) {
        result = data.tickets;
      } else if (Array.isArray(data?.data)) {
        result = data.data;
      }

      const normalized = result
        .filter(Boolean)
        .map((ticket: any) => {
          const raw =
            ticket?.ticket &&
            typeof ticket.ticket === "object"
              ? {
                  ...ticket,
                  ...ticket.ticket,
                }
              : ticket;

          return {
            ...raw,
            id: Number(raw.id ?? raw.ticket_id),
            status: normalizeStatus(raw.status),
            priority: normalizePriority(raw.priority),
            updated_at: raw.updated_at || raw.modified_at || raw.created_at,
          };
        })
        .filter((ticket: any) => ticket.id > 0);

      setTickets(normalized);
    } catch (error) {
      console.error("Error loading tickets:", error);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const refreshTickets = async () => {
    setRefreshing(true);

    try {
      await loadTickets();
    } finally {
      setRefreshing(false);
    }
  };

  const createTicket = async () => {
    if (!newEmployee) {
      alert("Please select an employee.");
      return;
    }

    if (!newTitle.trim()) {
      alert("Please enter a ticket title.");
      return;
    }

    setSaving(true);

    try {
      const response = await auth.authFetch(
        `${API_URL}/api/employee-tickets/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            employee: Number(newEmployee),
            title: newTitle.trim(),
            description: newDescription.trim(),
            priority: newPriority,
            status: "open",
          }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        console.error("Create ticket error:", data);
        alert(
          data?.detail ||
            data?.error ||
            "Failed to create ticket."
        );
        return;
      }

      const created =
        data?.ticket &&
        typeof data.ticket === "object"
          ? {
              ...data,
              ...data.ticket,
            }
          : data;

      const nowIso = new Date().toISOString();
      const normalized = {
        ...created,
        id: Number(created?.id ?? created?.ticket_id),
        status: normalizeStatus(created?.status),
        priority: normalizePriority(created?.priority),
        updated_at: created?.updated_at || created?.created_at || nowIso,
      };

      if (normalized.id) {
        setTickets((previous) => [
          normalized,
          ...previous,
          ...previous.filter((t) => t.id !== normalized.id),
        ]);
      } else {
        await loadTickets();
      }

      setNewEmployee("");
      setNewTitle("");
      setNewDescription("");
      setNewPriority("medium");
      setCreateOpen(false);

      alert("Ticket created successfully.");
    } catch (error) {
      console.error("Error creating ticket:", error);
      alert("Network error while creating ticket.");
    } finally {
      setSaving(false);
    }
  };

  const updateTicket = async (
    ticketId: number,
    payload: Record<string, any>
  ) => {
    if (!ticketId) return false;

    setSaving(true);

    try {
      const response = await auth.authFetch(
        `${API_URL}/api/employee-tickets/${ticketId}/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        console.error("Ticket update error:", data);

        alert(
          data?.detail ||
            data?.error ||
            "Failed to update ticket."
        );

        return false;
      }

      const updated =
        data?.ticket &&
        typeof data.ticket === "object"
          ? {
              ...data,
              ...data.ticket,
            }
          : data;

      const nowIso = new Date().toISOString();
      const normalized = {
        ...updated,
        id: Number(updated?.id ?? ticketId),
        status: normalizeStatus(updated?.status),
        priority: normalizePriority(updated?.priority),
        updated_at: updated?.updated_at || nowIso,
      };

      setTickets((previous) => {
        const existing = previous.find((ticket) => ticket.id === ticketId);
        const updatedTicket = {
          ...existing,
          ...normalized,
          updated_at: normalized.updated_at || nowIso,
        };
        const remaining = previous.filter((ticket) => ticket.id !== ticketId);
        return [updatedTicket, ...remaining];
      });

      return true;
    } catch (error) {
      console.error("Error updating ticket:", error);
      alert("Network error while updating ticket.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (
    ticket: EmployeeTicket,
    status: TicketStatus
  ) => {
    await updateTicket(ticket.id, {
      status,
    });
  };

  const changePriority = async (
    ticket: EmployeeTicket,
    priority: TicketPriority
  ) => {
    await updateTicket(ticket.id, {
      priority,
    });
  };

  const assignTicket = async (
    ticket: EmployeeTicket,
    employeeId: number | null
  ) => {
    const payload: Record<string, any> = {
      assigned_to: employeeId,
    };

    await updateTicket(ticket.id, payload);
  };

  const getEmployeeLabel = (id: number | null) => {
    if (!id) return "Unassigned";

    const employee = employeeMap.get(id);

    return getEmployeeName(
      employee,
      `Employee #${id}`
    );
  };

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <Card className="border-gray-100 shadow-sm">
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Ticket className="h-5 w-5 text-primary" />
                Employee Tickets
              </CardTitle>

              <p className="mt-1 text-sm text-gray-500">
                Create, assign, track and manage employee support tickets.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={refreshTickets}
                disabled={refreshing}
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${
                    refreshing ? "animate-spin" : ""
                  }`}
                />
                Refresh
              </Button>

              <Button
                size="sm"
                onClick={() => router.push(`${auth.companyBase}/dashboard/tickets/new`)}
              >
                <Plus className="mr-2 h-4 w-4" />
                Create Ticket
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* SECTION TABS: ACTIVE TICKETS vs CLOSED TICKETS */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => handleTabChange("active")}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-bold transition-all ${
            ticketTab === "active"
              ? "border-blue-600 text-blue-600 bg-white shadow-sm -mb-[2px] rounded-t-xl"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/70 rounded-t-xl"
          }`}
        >
          <Ticket className="h-4 w-4" />
          <span>Active Tickets</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
              ticketTab === "active"
                ? "bg-blue-100 text-blue-700"
                : "bg-slate-200 text-slate-600"
            }`}
          >
            {activeTicketsCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("closed")}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-bold transition-all ${
            ticketTab === "closed"
              ? "border-emerald-600 text-emerald-600 bg-white shadow-sm -mb-[2px] rounded-t-xl"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/70 rounded-t-xl"
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Closed Tickets</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
              ticketTab === "closed"
                ? "bg-emerald-100 text-emerald-700"
                : "bg-slate-200 text-slate-600"
            }`}
          >
            {closedTicketsCount}
          </span>
        </button>
      </div>

      {/* FILTERS */}
      <Card className="border-gray-100 shadow-sm">
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search tickets..."
                className="pl-9"
              />
            </div>

            {ticketTab === "active" ? (
              <select
                value={statusFilter === "closed" ? "all" : statusFilter}
                onChange={(event) => {
                  setStatusFilter(
                    event.target.value as
                      | "all"
                      | TicketStatus
                  );
                  setCurrentPage(1);
                }}
                className="h-10 rounded-md border border-gray-200 bg-white px-3 text-sm"
              >
                <option value="all">All Active Statuses ({activeTicketsCount})</option>
                <option value="open">Open</option>
                <option value="in_progress">
                  In Progress
                </option>
                <option value="resolved">Resolved</option>
              </select>
            ) : (
              <div className="flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span className="truncate">Status: Closed ({closedTicketsCount})</span>
              </div>
            )}

            <select
              value={priorityFilter}
              onChange={(event) => {
                setPriorityFilter(
                  event.target.value as
                    | "all"
                    | TicketPriority
                );
                setCurrentPage(1);
              }}
              className="h-10 rounded-md border border-gray-200 bg-white px-3 text-sm"
            >
              <option value="all">All Priority</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              value={assignmentFilter}
              onChange={(event) => {
                setAssignmentFilter(
                  event.target.value as
                    | "all"
                    | "assigned"
                    | "unassigned"
                );
                setCurrentPage(1);
              }}
              className="h-10 rounded-md border border-gray-200 bg-white px-3 text-sm"
            >
              <option value="all">
                All Assignments
              </option>
              <option value="assigned">Assigned</option>
              <option value="unassigned">
                Unassigned
              </option>
            </select>

            <select
              value={projectFilter}
              onChange={(event) => {
                setProjectFilter(
                  event.target.value as
                    | "all"
                    | "project"
                    | "direct"
                );
                setCurrentPage(1);
              }}
              className="h-10 rounded-md border border-gray-200 bg-white px-3 text-sm"
            >
              <option value="all">All Modes</option>
              <option value="project">Project Tickets</option>
              <option value="direct">Direct Tickets</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* TICKET LIST */}
      <Card className="border-gray-100 shadow-sm">
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              {ticketTab === "active" ? (
                <>
                  <Ticket className="h-4 w-4 text-blue-600" />
                  <span>Active Tickets</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Closed Tickets</span>
                </>
              )}
            </CardTitle>

            <Badge
              variant="outline"
              className={
                ticketTab === "closed"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 font-semibold"
                  : ""
              }
            >
              {filteredTickets.length} {filteredTickets.length === 1 ? "Ticket" : "Tickets"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-sm text-gray-500">
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Loading tickets...
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              {ticketTab === "active" ? (
                <>
                  <Ticket className="mb-3 h-10 w-10 text-gray-300" />
                  <p className="font-medium text-gray-600">
                    No active tickets found
                  </p>
                  <p className="mt-1 text-sm text-gray-400">
                    Create a ticket or change the filters.
                  </p>
                </>
              ) : (
                <>
                  <CheckCircle2 className="mb-3 h-10 w-10 text-emerald-300" />
                  <p className="font-medium text-gray-600">
                    No closed tickets found
                  </p>
                  <p className="mt-1 text-sm text-gray-400">
                    Closed tickets will appear here once resolved and closed.
                  </p>
                </>
              )}
            </div>
          ) : (() => {
            const totalTicketsCount = filteredTickets.length;
            const totalPages = Math.max(1, Math.ceil(totalTicketsCount / pageSize));
            const page = Math.min(Math.max(1, currentPage), totalPages);
            const paginatedTickets = filteredTickets.slice(
              (page - 1) * pageSize,
              page * pageSize
            );

            return (
              <>
                <div className="divide-y divide-slate-200">
                  {paginatedTickets.map((ticket) => {
                const employeeId = getTicketEmployeeId(ticket);
                const assigneeId = getTicketAssigneeId(ticket);
                const employeeName = ticket.employee_name || getEmployeeLabel(employeeId);
                const status = normalizeStatus(ticket.status);
                const priority = normalizePriority(ticket.priority);

                return (
                  <Link
                    key={ticket.id}
                    href={`${auth.companyBase}/dashboard/tickets/${ticket.id}`}
                    className="group block border-b border-slate-200 bg-white px-5 py-4 transition-colors duration-150 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            {ticket.ticket_number || `#${ticket.id}`}
                          </span>

                          <Badge variant="outline" className={statusClass(status)}>
                            {statusLabel(status)}
                          </Badge>

                          <Badge variant="outline" className={priorityClass(priority)}>
                            {priority}
                          </Badge>

                          {ticket.project?.name ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                              <Briefcase className="h-3 w-3" />
                              {ticket.project.name}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                              No Project
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex items-start gap-2">
                          <span className="mt-1 inline-flex h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
                          <h3 className="text-base font-semibold text-blue-600 transition-colors group-hover:text-blue-700 group-hover:underline group-hover:underline-offset-2">
                            {ticket.title}
                          </h3>
                        </div>

                        {ticket.description ? (
                          <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                            {ticket.description}
                          </p>
                        ) : null}

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1.5">
                            <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                            {ticket.project?.name ? (
                              <strong className="font-medium text-slate-700">
                                Project: {ticket.project.name}
                              </strong>
                            ) : (
                              "Direct Employee Ticket"
                            )}
                          </span>

                          <span className="inline-flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5" />
                            {employeeName}
                          </span>

                          <span className="inline-flex items-center gap-1.5">
                            <UserPlus className="h-3.5 w-3.5" />
                            {assigneeId ? getEmployeeLabel(assigneeId) : "Unassigned"}
                          </span>

                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDate(ticket.created_at)}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {status === "closed" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              changeStatus(ticket, "open");
                            }}
                            className="h-7 text-xs border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                            title="Reopen ticket to active list"
                          >
                            <RotateCcw className="mr-1 h-3 w-3" />
                            Reopen
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              changeStatus(ticket, "closed");
                            }}
                            className="h-7 text-xs border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-800"
                            title="Close ticket"
                          >
                            <CheckCircle2 className="mr-1 h-3 w-3 text-slate-400" />
                            Close
                          </Button>
                        )}

                        <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600">
                          View
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-gray-100 bg-gray-50/50">
              <p className="text-xs text-gray-500">
                Showing{" "}
                <span className="font-semibold text-gray-700">
                  {totalTicketsCount === 0 ? 0 : (page - 1) * pageSize + 1}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-gray-700">
                  {Math.min(page * pageSize, totalTicketsCount)}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-gray-700">
                  {totalTicketsCount}
                </span>{" "}
                tickets
              </p>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-3 text-xs border-gray-200 bg-white hover:bg-gray-50 text-gray-700 disabled:opacity-50"
                >
                  <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                  Previous
                </Button>

                <div className="flex items-center px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-md">
                  <span>
                    Page {page} of {totalPages}
                  </span>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 px-3 text-xs border-gray-200 bg-white hover:bg-gray-50 text-gray-700 disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            </div>
          </>
        );
      })()}
    </CardContent>
      </Card>

      {/* CREATE TICKET MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-[2500] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <div>
                <h2 className="text-lg font-bold">
                  Create Employee Ticket
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Create a new ticket and assign it to an employee.
                </p>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() =>
                  setCreateOpen(false)
                }
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Employee
                </label>

                <select
                  value={newEmployee}
                  onChange={(event) =>
                    setNewEmployee(
                      event.target.value
                    )
                  }
                  className="h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm"
                >
                  <option value="">
                    Select employee
                  </option>

                  {employees.map((employee) => (
                    <option
                      key={employee.id}
                      value={employee.id}
                    >
                      {getEmployeeName(employee)}
                      {employee.employee_id
                        ? ` (${employee.employee_id})`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Title
                </label>

                <Input
                  value={newTitle}
                  onChange={(event) =>
                    setNewTitle(
                      event.target.value
                    )
                  }
                  placeholder="Enter ticket title"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Description
                </label>

                <Textarea
                  value={newDescription}
                  onChange={(event) =>
                    setNewDescription(
                      event.target.value
                    )
                  }
                  placeholder="Describe the issue..."
                  rows={5}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Priority
                </label>

                <select
                  value={newPriority}
                  onChange={(event) =>
                    setNewPriority(
                      event.target.value as TicketPriority
                    )
                  }
                  className="h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">
                    Medium
                  </option>
                  <option value="high">High</option>
                  <option value="urgent">
                    Urgent
                  </option>
                </select>
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <Button
                  variant="outline"
                  onClick={() =>
                    setCreateOpen(false)
                  }
                >
                  Cancel
                </Button>

                <Button
                  onClick={createTicket}
                  disabled={saving}
                >
                  {saving ? (
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="mr-2 h-4 w-4" />
                  )}
                  Create Ticket
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}