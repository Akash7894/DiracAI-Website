"use client";

import { API_URL } from "@/lib/config";
import { useCallback, useEffect, useMemo, useState, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import useAuth from "@/hooks/useAuth";

import AdminSidebar from "@/components/admin/AdminSidebar";
import WorkPlanAttachments from "@/components/project/WorkPlanAttachments";
import WorkPlanMarkdownEditor from "@/components/project/WorkPlanMarkdownEditor";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

import {
ArrowLeft,
CalendarDays,
CheckCircle2,
Clock3,
FileText,
FolderKanban,
ListChecks,
Plus,
Save,
Trash2,
Users,
Activity,
ClipboardList,
Flag,
MessageSquare,
Sparkles,
Ticket,
Search,
X,
RefreshCw,
} from "lucide-react";

const cleanText = (value: unknown) => {
if (typeof value === "string") {
return value.trim().replace(/^`+|`+$/g, "").trim();
}

if (typeof value === "number") {
return String(value);
}

return "";
};

const resolveId = (value: any) => {
if (value == null) return "";

if (typeof value === "string") {
return value.trim();
}

if (typeof value === "number") {
return String(value);
}

if (typeof value === "object") {
const v = value?.id ?? value?.pk ?? value?.project_id;
return v == null ? "" : String(v);
}

return "";
};

const getCurrentProjectIdFromEmployee = (emp: any) =>
resolveId(
emp?.private_project_id ??
emp?.private_project?.id ??
emp?.private_project
);

const normalizeDailyUpdates = (assignment: any) => {
const raw =
assignment?.daily_updates ??
assignment?.dailyUpdates ??
assignment?.daily_update ??
assignment?.updates ??
assignment?.daily_updates_list ??
assignment?.dailyUpdatesList;

if (Array.isArray(raw)) return raw;

if (raw && typeof raw === "object") {
const candidates = [raw.results, raw.data, raw.items, raw.list];


for (const c of candidates) {
  if (Array.isArray(c)) return c;
}


}

return [];
};

type Employee = {
id: string | number;
employee_id?: string;
name?: string;
username?: string;
designation?: string;
department?: string;
status?: string;
profile_photo?: string;
profile_image?: string;
photo?: string;
avatar?: string;
private_project?: any;
private_project_id?: any;
};

type WorkAssignment = {
id?: string | number;
employee: string;
employee_id?: string;
name?: string;
designation?: string;
start_date?: string;
end_date?: string;
work?: string;
status?: string;
admin_comment?: string;
employee_comment?: string;
daily_updates?: any[];
};

interface EmployeeTicket {
id?: number;
ticket_id?: number | string;
ticketId?: number | string;

employee?: number | string | { id?: number | string; name?: string };
employee_id?: number | string;
employeeId?: number | string;
employee_name?: string;

title?: string;
ticket_title?: string;
Ticket_Title?: string;
subject?: string;

description?: string;
details?: string;

status?: "pending" | "in-progress" | "resolved" | "closed";

created_at?: string;
createdAt?: string;
updated_at?: string;
updatedAt?: string;
closed_at?: string;

Reassigned_to?: number | string | null;
reassigned_to?: number | string | null;
assigned_to?: number | string | null;
assigned_to_id?: number | string | null;
assigned_to_ids?: Array<number | string>;
assignees?: Array<number | string>;

Reassigned_to_name?: string;
}

const getInitials = (name: string) => {
const value = cleanText(name);

if (!value) return "U";

const parts = value.split(/\s+/).filter(Boolean);

if (parts.length === 1) {
return parts[0].slice(0, 2).toUpperCase();
}

return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatDate = (value: string) => {
if (!value) return "Not set";

try {
const date = new Date(value);


if (Number.isNaN(date.getTime())) {
  return value;
}

return date.toLocaleDateString("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});


} catch {
return value;
}
};

const getStatusStyle = (status: string) => {
switch (status) {
case "completed":
return {
badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
icon: "text-emerald-600",
dot: "bg-emerald-500",
};


case "ongoing":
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

const normalizeTicketStatusKey = (value: any): string => {
const raw = cleanText(value).toLowerCase();

if (!raw) return "";

return raw.replace(/_/g, "-");
};

const toScalarKey = (value: any): string => {
if (value === undefined || value === null) return "";

if (typeof value === "string" || typeof value === "number") {
return String(value);
}

if (typeof value === "object") {
const id =
value?.id ??
value?.employee_id ??
value?.employeeId ??
value?.employee_code ??
value?.pk ??
value?.employee;


return id === undefined || id === null ? "" : String(id);


}

return "";
};

const extractIdList = (value: any): string[] => {
const out: string[] = [];

const pushId = (v: any) => {
const s = cleanText(v);


if (s && !out.includes(s)) {
  out.push(s);
}


};

if (value == null) return out;

if (Array.isArray(value)) {
value.forEach((item) => {
if (item == null) return;


  if (typeof item === "object") {
    pushId(
      item?.id ??
        item?.employee_id ??
        item?.employeeId ??
        item?.employee
    );
    return;
  }

  pushId(item);
});


} else if (typeof value === "object") {
pushId(
value?.id ??
value?.employee_id ??
value?.employeeId ??
value?.employee
);
} else {
pushId(value);
}

return Array.from(new Set(out));
};

const normalizeTicketCommentsList = (raw: any): any[] => {
const list = Array.isArray(raw)
? raw
: Array.isArray(raw?.results)
? raw.results
: Array.isArray(raw?.comments)
? raw.comments
: Array.isArray(raw?.data)
? raw.data
: [];

if (!Array.isArray(list)) return [];

return list
.map((c: any) => {
if (!c || typeof c !== "object") return null;


  const text =
    cleanText(c?.text) ||
    cleanText(c?.comment) ||
    cleanText(c?.message) ||
    cleanText(c?.body) ||
    "";

  if (!text) return null;

  const author =
    cleanText(c?.created_by?.name) ||
    cleanText(c?.created_by?.username) ||
    cleanText(c?.author?.name) ||
    cleanText(c?.author?.username) ||
    cleanText(c?.author) ||
    cleanText(c?.employee_name) ||
    "Unknown";

  return {
    ...c,
    text,
    author,
  };
})
.filter(Boolean);


};

function AdminPrivateProjectPlanContent() {
const params = useParams();
const router = useRouter();
const searchParams = useSearchParams();
const auth = useAuth();

const rawSection = (searchParams.get("section") || "").trim().toLowerCase();
const [hashSection, setHashSection] = useState<string>("");

useEffect(() => {
  if (typeof window !== "undefined" && window.location.hash) {
    const h = window.location.hash.replace("#", "").trim().toLowerCase();
    if (h === "team-assignments" || h === "team" || h === "members") {
      setHashSection("team");
    } else if (h === "plan" || h === "scope" || h === "plan-scope" || h === "plan-details") {
      setHashSection("plan");
    }
  }
}, []);

const section = rawSection || hashSection;
const isPlanSection = section === "plan" || section === "scope" || section === "plan-scope" || section === "plan-details";
const isTeamSection = section === "team" || section === "members" || section === "team-assignments";
const isTimelineSection = section === "timeline";
const isWorkPlanSection = section === "work-plan" || section === "workplan" || section === "details";

const isSpecificSection = isPlanSection || isTeamSection || isTimelineSection || isWorkPlanSection;

const showPlanCard = !isSpecificSection || isPlanSection || isTimelineSection || isWorkPlanSection;
const showTeamCard = !isSpecificSection || isTeamSection;

const sectionTitle = isPlanSection
  ? "Project Plan & Scope"
  : isTeamSection
  ? "Assigned Team Members"
  : isTimelineSection
  ? "Project Timeline"
  : isWorkPlanSection
  ? "Work Plan"
  : "Project Plan";

const projectId = useMemo(() => {
const raw = (params as any)?.id;


return Array.isArray(raw) ? raw[0] : raw;


}, [params]);

const [loading, setLoading] = useState(true);
const [saving, setSaving] = useState(false);

const [projectMeta, setProjectMeta] = useState<any | null>(null);
const [employees, setEmployees] = useState<Employee[]>([]);
const [savedPlan, setSavedPlan] = useState<any | null>(null);

const [title, setTitle] = useState("");
const [status, setStatus] = useState("planned");
const [completionPercentage, setCompletionPercentage] = useState<number>(0);
const [timeline, setTimeline] = useState("");
const [details, setDetails] = useState("");
const [startDate, setStartDate] = useState("");
const [endDate, setEndDate] = useState("");

const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
const [assignments, setAssignments] = useState<WorkAssignment[]>([]);
const [attachments, setAttachments] = useState<any[]>([]);
const [ticketAssignments, setTicketAssignments] = useState<any[]>([]);

/*

- \============================================================
- EMPLOYEE TICKETS
- Reuses the existing EmployeeTicket API functionality.
- \============================================================
  */
  const [employeeTickets, setEmployeeTickets] = useState<EmployeeTicket[]>(
  []
  );

const [ticketLoading, setTicketLoading] = useState(false);
const [ticketSearch, setTicketSearch] = useState("");
const [ticketStatusFilter, setTicketStatusFilter] = useState<
"all" | "pending" | "in-progress" | "resolved" | "closed"

> ("all");
const [selectedTicketId, setSelectedTicketId] = useState<number | string | null>(null);

const [ticketCommentsTicketId, setTicketCommentsTicketId] = useState<
number | null

> (null);

const [ticketComments, setTicketComments] = useState<any[]>([]);
const [ticketCommentsLoading, setTicketCommentsLoading] = useState(false);
const [ticketCommentDraft, setTicketCommentDraft] = useState("");
const [ticketCommentSaving, setTicketCommentSaving] = useState(false);

const employeesAssignedToThisProject = useMemo(() => {
const pid = cleanText(projectId);


if (!pid) return [];

return employees.filter(
  (e) => getCurrentProjectIdFromEmployee(e) === pid
);


}, [employees, projectId]);

const assignedByProject = useMemo(() => {
const map = new Map<string, Employee>();


employeesAssignedToThisProject.forEach((e) =>
  map.set(String(e.id), e)
);

return { assignedByProject: map };


}, [employeesAssignedToThisProject]);

/*

-
  ---
- EMPLOYEE LOOKUP
-
  ---

*/
const employeeLabelByKey = useMemo(() => {
const map: Record<string, string> = {};


employees.forEach((e: any) => {
  const id = e?.id != null ? String(e.id) : "";
  const code =
    e?.employee_id != null ? String(e.employee_id) : "";

  const name =
    cleanText(e?.name) ||
    cleanText(e?.username) ||
    cleanText(e?.email) ||
    "Employee";

  const label = `${name} (${code || id || "-"})`;

  if (id) map[id] = label;
  if (code) map[code] = label;
});

return map;


}, [employees]);

/*

-
  ---
- TICKET HELPERS
-
  ---

*/
const getTicketEmployeeKey = useCallback((ticket: any) => {
return toScalarKey(
ticket?.employee ??
ticket?.employee_id ??
ticket?.employeeId ??
ticket?.employee?.id
);
}, []);

const getTicketEmployeeName = useCallback(
(ticket: any) => {
const direct = cleanText(ticket?.employee_name);


  if (direct) return direct;

  const employeeObjectName = cleanText(ticket?.employee?.name);

  if (employeeObjectName) {
    return employeeObjectName;
  }

  const key = getTicketEmployeeKey(ticket);

  return (
    employeeLabelByKey[key]?.replace(/\s+\([^)]*\)$/, "") ||
    (key ? `Employee #${key}` : "Employee")
  );
},
[employeeLabelByKey, getTicketEmployeeKey]


);

const getTicketAssigneeIds = useCallback((ticket: any): string[] => {
if (
ticket &&
typeof ticket === "object" &&
Object.prototype.hasOwnProperty.call(ticket, "assigned_to")
) {
return extractIdList(ticket?.assigned_to);
}


const direct =
  ticket?.assigned_to_ids ??
  ticket?.assignees ??
  ticket?.assigned_to_id ??
  ticket?.assigned_to ??
  ticket?.Reassigned_to ??
  ticket?.reassigned_to;

return extractIdList(direct);


}, []);

const getTicketAssigneeLabel = useCallback(
  (ticket: any): string => {
    if (Array.isArray(ticket?.assignees) && ticket.assignees.length > 0) {
      const names = ticket.assignees
        .map((a: any) => {
          const name = cleanText(a?.name) || cleanText(a?.employee_name) || (a?.id ? `Employee #${a.id}` : "");
          const code = cleanText(a?.employee_code) || cleanText(a?.employee_id);
          return code ? `${name} (${code})` : name;
        })
        .filter(Boolean);
      if (names.length > 0) return names.join(", ");
    }

    const ids = getTicketAssigneeIds(ticket);

    if (ids.length === 0) {
      const embedded =
        ticket?.Reassigned_to_name ||
        ticket?.assigned_to_name ||
        ticket?.assignee_name;

      return cleanText(embedded) || "Unassigned";
    }

    return ids
      .map(
        (id) =>
          employeeLabelByKey[id] ||
          (id ? `Employee #${id}` : "")
      )
      .filter(Boolean)
      .join(", ");
  },
  [employeeLabelByKey, getTicketAssigneeIds]
);

const getTicketId = useCallback((ticket: any): number | null => {
const raw =
ticket?.id ??
ticket?.ticket_id ??
ticket?.ticketId ??
ticket?.ticket?.id;


const n = Number(cleanText(raw) || raw);

return Number.isFinite(n) && n > 0 ? n : null;


}, []);

const getTicketAssignmentEmployeeKeys = useCallback((ticketId: any): string[] => {
  if (!ticketId) return [];
  const sId = String(ticketId);
  return (ticketAssignments || [])
    .filter((ta: any) => String(ta?.ticket?.id ?? ta?.ticket ?? "") === sId)
    .map((ta: any) => cleanText(ta?.employee?.id ?? ta?.employee ?? ta?.employee_id))
    .filter(Boolean);
}, [ticketAssignments]);

/*

-
  ---
- PROJECT STATS
-
  ---

*/
const stats = useMemo(() => {
const total = assignments.length;


const completed = assignments.filter(
  (a) => a.status === "completed"
).length;

const inProgress = assignments.filter(
  (a) =>
    a.status === "in_progress" ||
    a.status === "ongoing"
).length;

const updates = assignments.reduce(
  (totalCount, assignment) =>
    totalCount + normalizeDailyUpdates(assignment).length,
  0
);

const progress = completionPercentage;

return {
  total,
  completed,
  inProgress,
  updates,
  progress,
};


}, [assignments, completionPercentage]);

/*

-
  ---
- LOAD PROJECT DATA
-
  ---

*/
const loadData = useCallback(async () => {
const pid = cleanText(projectId);


if (!pid) return;

setLoading(true);

try {
  const [empRes, planRes] = await Promise.all([
    auth
      .authFetch(`${API_URL}/api/employees/?nopaginate=true`, {
        method: "GET",
      })
      .catch(() => null),

    auth
      .authFetch(
        `${API_URL}/api/private-projects/${encodeURIComponent(pid)}/`,
        {
          method: "GET",
        }
      )
      .catch(() => null),
  ]);

  if (empRes?.ok) {
    const raw = await empRes.json().catch(() => null);

    const list = Array.isArray(raw)
      ? raw
      : raw?.results || [];

    setEmployees(Array.isArray(list) ? list : []);
  }

  if (planRes?.ok) {
    const raw = await planRes.json().catch(() => null);

    setProjectMeta(raw);

    const planObj =
      raw &&
      typeof raw === "object" &&
      raw.plan &&
      typeof raw.plan === "object"
        ? raw.plan
        : raw;

    const projectObj =
      raw &&
      typeof raw === "object" &&
      raw.project &&
      typeof raw.project === "object"
        ? raw.project
        : raw;

    setTitle(
      cleanText(planObj?.project_name) ||
        cleanText(projectObj?.title) ||
        cleanText(projectObj?.name) ||
        ""
    );

    setStatus(
      cleanText(planObj?.status) ||
        cleanText(projectObj?.status) ||
        "planned"
    );

    const rawPct =
      planObj?.completion_percentage ??
      projectObj?.completion_percentage ??
      raw?.completion_percentage ??
      raw?.progress ??
      0;
    const numPct = parseInt(String(rawPct), 10);
    setCompletionPercentage(Number.isNaN(numPct) ? 0 : Math.min(100, Math.max(0, numPct)));

    setTimeline(
      cleanText(planObj?.timeline) ||
        cleanText(projectObj?.timeline) ||
        ""
    );

    setDetails(
      cleanText(planObj?.project_description) ||
        cleanText(projectObj?.details) ||
        cleanText(projectObj?.description) ||
        ""
    );

    setStartDate(
      cleanText(planObj?.start_date) || ""
    );

    setEndDate(
      cleanText(planObj?.end_date) || ""
    );

    const list = Array.isArray(planObj?.assignments)
      ? planObj.assignments
      : Array.isArray(planObj?.employees)
        ? planObj.employees
        : [];

    const normalized = (
      Array.isArray(list) ? list : []
    ).map((a: any) => ({
      ...a,
      employee: String(a?.employee ?? ""),
      daily_updates: normalizeDailyUpdates(a),
    }));

    setAssignments(normalized);

    const rawAttachments = Array.isArray(raw?.attachments)
      ? raw.attachments
      : Array.isArray(planObj?.attachments)
      ? planObj.attachments
      : [];
    setAttachments(rawAttachments);

    const rawStatus = (
      cleanText(raw?.status) ||
      cleanText(projectObj?.status) ||
      cleanText(planObj?.status) ||
      ""
    ).toLowerCase();

    let initialStatus = rawStatus;
    if (!initialStatus || initialStatus === "planned" || initialStatus === "pending") {
      if (normalized.length > 0 && normalized.every((a: any) => cleanText(a?.status) === "completed")) {
        initialStatus = "completed";
      } else if (normalized.some((a: any) => {
        const s = cleanText(a?.status).toLowerCase();
        return s === "in_progress" || s === "in-progress" || s === "ongoing" || s === "review" || s === "completed";
      })) {
        initialStatus = "ongoing";
      } else {
        initialStatus = "planned";
      }
    } else if (initialStatus === "active" || initialStatus === "in-progress" || initialStatus === "in_progress") {
      initialStatus = "ongoing";
    } else if (initialStatus === "on_hold" || initialStatus === "paused") {
      initialStatus = "on-hold";
    }

    setStatus(initialStatus || "planned");

    setTicketAssignments(
      Array.isArray(planObj?.ticket_assignments)
        ? planObj.ticket_assignments
        : []
    );

    setSavedPlan(raw);
  } else {
    setProjectMeta(null);
    setSavedPlan(null);
  }
} finally {
  setLoading(false);
}


}, [auth, projectId]);

useEffect(() => {
void loadData();
}, [loadData]);

/*
 * ============================================================
 * FETCH TICKETS BELONGING TO THIS PROJECT (bridge-table based)
 * Calls the dedicated endpoint that queries
 *   PrivateProjectTicketAssignment / CurrentProjectTicketAssignment
 * so tickets are strictly scoped to this project — no cross-project
 * bleed is possible regardless of shared employees.
 * ============================================================
 */
  const loadEmployeeTickets = useCallback(async () => {
  const pid = cleanText(projectId);
  if (!pid) return;

  setTicketLoading(true);

  try {
    const res = await auth.authFetch(
      `${API_URL}/api/private-projects/${encodeURIComponent(pid)}/tickets/`,
      { method: "GET" }
    );

    if (!res.ok) {
      setEmployeeTickets([]);
      return;
    }

    const raw = await res.json().catch(() => []);
    const list = Array.isArray(raw) ? raw : (raw?.results ?? []);
    setEmployeeTickets(Array.isArray(list) ? list : []);
  } catch {
    setEmployeeTickets([]);
  } finally {
    setTicketLoading(false);
  }
}, [auth, projectId]);


/*

- Load tickets after project data is loaded.
  */
  useEffect(() => {
  void loadEmployeeTickets();
  }, [loadEmployeeTickets]);


/*
 * Tickets returned by the dedicated endpoint are already scoped to this
 * project via the bridge tables. No client-side employee-ID filtering needed.
 */
  const projectTickets = useMemo(() => employeeTickets, [employeeTickets]);



/*

- \============================================================
- FILTER TICKETS
- \============================================================
  */
  const filteredProjectTickets = useMemo(() => {
  const q = ticketSearch.trim().toLowerCase();


return projectTickets.filter((ticket) => {



  const ticketId =
    cleanText(
      ticket?.id ??
        ticket?.ticket_id ??
        ticket?.ticketId
    );

  const employeeName =
    getTicketEmployeeName(ticket);

  const title =
    cleanText(ticket?.title) ||
    cleanText(ticket?.ticket_title) ||
    cleanText(ticket?.Ticket_Title) ||
    cleanText(ticket?.subject) ||
    "";

  const description =
    cleanText(ticket?.description) ||
    cleanText(ticket?.details) ||
    "";

  const status =
    normalizeTicketStatusKey(
      ticket?.status || "pending"
    );

  const assigneeName =
    getTicketAssigneeLabel(ticket);

  const matchesSearch =
    !q ||
    ticketId.toLowerCase().includes(q) ||
    employeeName.toLowerCase().includes(q) ||
    title.toLowerCase().includes(q) ||
    description.toLowerCase().includes(q) ||
    status.includes(q) ||
    assigneeName.toLowerCase().includes(q);

  const matchesStatus =
    ticketStatusFilter === "all" ||
    status ===
      normalizeTicketStatusKey(
        ticketStatusFilter
      );

  return matchesSearch && matchesStatus;
});


}, [
getTicketAssigneeLabel,
getTicketEmployeeName,
projectTickets,
ticketSearch,
ticketStatusFilter,
]);

const ticketStats = useMemo(() => {
const pending = projectTickets.filter(
(t) =>
normalizeTicketStatusKey(t?.status) ===
"pending"
).length;


const inProgress = projectTickets.filter(
  (t) =>
    normalizeTicketStatusKey(t?.status) ===
    "in-progress"
).length;

const resolved = projectTickets.filter(
  (t) =>
    normalizeTicketStatusKey(t?.status) ===
    "resolved"
).length;

const closed = projectTickets.filter(
  (t) =>
    normalizeTicketStatusKey(t?.status) ===
    "closed"
).length;

return {
  total: projectTickets.length,
  pending,
  inProgress,
  resolved,
  closed,
};


}, [projectTickets]);

const openTicketPage = useCallback((ticketId?: number | string) => {
  if (!ticketId) return;
  const projectParam = projectId ? encodeURIComponent(String(projectId)) : "";
  const returnRoute = projectParam ? `/admin1/private-projects/${projectParam}` : "";
  const ticketQuery = returnRoute
    ? `?projectId=${projectParam}&from=${encodeURIComponent(returnRoute)}`
    : "";
  router.push(`/admin1/dashboard/tickets/${ticketId}${ticketQuery}`);
}, [router, projectId]);

/*

- \============================================================
- UPDATE EMPLOYEE TICKET
- \============================================================
-
- This follows the existing EmployeeTicket PATCH behaviour.
  */
  const updateEmployeeTicket = useCallback(
  async (
  ticketIdInput: unknown,
  payload: Record<string, any>
  ) => {
  const ticketId = getTicketId({
  id: ticketIdInput,
  });

  if (!ticketId) return;

  try {
  const desiredAssignedIds =
  payload?.assigned_to_ids !== undefined
  ? extractIdList(
  payload.assigned_to_ids
  )
  : payload?.assignees !== undefined
  ? extractIdList(payload.assignees)
  : payload?.assigned_to !== undefined
  ? payload.assigned_to == null
  ? []
  : extractIdList(
  payload.assigned_to
  )
  : payload?.assigned_to_id !== undefined
  ? payload.assigned_to_id == null
  ? []
  : extractIdList(
  payload.assigned_to_id
  )
  : payload?.Reassigned_to !== undefined
  ? payload.Reassigned_to == null
  ? []
  : extractIdList(
  payload.Reassigned_to
  )
  : payload?.reassigned_to !== undefined
  ? payload.reassigned_to == null
  ? []
  : extractIdList(
  payload.reassigned_to
  )
  : null;

  const strictPayload: Record<string, any> = {};

  if (payload?.status !== undefined) {
  strictPayload.status = payload.status;
  }

  if (payload?.reason !== undefined) {
  strictPayload.reason = payload.reason;
  }

  if (desiredAssignedIds !== null) {
  strictPayload.assigned_to_id =
  desiredAssignedIds.length > 0
  ? Number(desiredAssignedIds[0])
  : null;
  }

  const res = await auth.authFetch(
  `${API_URL}/api/employee-tickets/${ticketId}/`,
  {
  method: "PATCH",
  headers: {
  "Content-Type": "application/json",
  },
  body: JSON.stringify(strictPayload),
  }
  );

  if (!res.ok) {
  const data = await res.json().catch(() => null);
  
   alert(
     data?.detail ||
       data?.message ||
       "Failed to update ticket"
   );

   return;
  
  }

  const updated = await res
  .json()
  .catch(() => null);

  setEmployeeTickets((prev) =>
  prev.map((ticket: any) => {
  const currentId = getTicketId(ticket);
  
     if (
       !currentId ||
       currentId !== ticketId
     ) {
       return ticket;
     }

     let merged =
       updated &&
       typeof updated === "object"
         ? {
             ...ticket,
             ...updated,
           }
         : {
             ...ticket,
             ...strictPayload,
           };

     if (
       merged?.ticket &&
       typeof merged.ticket === "object"
     ) {
       merged = {
         ...merged,
         ...merged.ticket,
       };
     }

     if (
       updated &&
       typeof updated === "object" &&
       Object.prototype.hasOwnProperty.call(
         updated,
         "assigned_to"
       )
     ) {
       if (updated?.assigned_to == null) {
         merged.assigned_to = null;
         merged.assigned_to_id = null;
         merged.assigned_to_ids = [];
         merged.assignees = [];
         merged.Reassigned_to = null;
         merged.reassigned_to = null;
       } else {
         const resolvedAssigneeId =
           updated?.assigned_to?.id ??
           merged?.assigned_to?.id ??
           merged?.assigned_to_id;

         if (
           resolvedAssigneeId !==
             undefined &&
           resolvedAssigneeId !== null &&
           `${resolvedAssigneeId}` !== ""
         ) {
           merged.assigned_to_id =
             resolvedAssigneeId;

           merged.assigned_to_ids = [
             resolvedAssigneeId,
           ];

           merged.assignees = [
             resolvedAssigneeId,
           ];

           merged.Reassigned_to =
             resolvedAssigneeId;

           merged.reassigned_to =
             resolvedAssigneeId;
         }
       }
     }

     return merged;
   })
  
  );
  } catch {
  alert("Failed to update ticket");
  }
  },
  [auth, getTicketId]
  );

/*

- \============================================================
- TICKET COMMENTS
- \============================================================
  */
  const ticketCommentsTicket = useMemo(() => {
  if (!ticketCommentsTicketId) {
  return null;
  }


return (



  employeeTickets.find(
    (ticket: any) =>
      getTicketId(ticket) ===
      ticketCommentsTicketId
  ) || null
);


}, [
employeeTickets,
getTicketId,
ticketCommentsTicketId,
]);

const fetchAdminTicketComments = useCallback(
async (ticketId: number) => {
if (!ticketId) return [];


  setTicketCommentsLoading(true);

  try {
    const urls = [
      `${API_URL}/api/employee-tickets/${ticketId}/comments/`,
      `${API_URL}/api/employee-ticket-comments/?ticket=${ticketId}`,
      `${API_URL}/api/ticket-comments/?ticket=${ticketId}`,
      `${API_URL}/api/employee-tickets/${ticketId}/`,
    ];

    for (const url of urls) {
      const res = await auth.authFetch(url, {
        method: "GET",
      });

      if (!res.ok) continue;

      const data = await res
        .json()
        .catch(() => null);

      const unwrapped =
        data &&
        typeof data === "object" &&
        data.ticket &&
        typeof data.ticket === "object"
          ? data.ticket
          : data;

      const embedded =
        unwrapped &&
        typeof unwrapped === "object"
          ? unwrapped.comments ??
            unwrapped.comment_threads ??
            unwrapped.ticket_comments
          : null;

      const normalized =
        normalizeTicketCommentsList(
          embedded ?? unwrapped
        );

      setTicketComments(normalized);

      return normalized;
    }

    setTicketComments([]);

    return [];
  } finally {
    setTicketCommentsLoading(false);
  }
},
[auth]


);

const postAdminTicketComment = useCallback(
async (
ticketId: number,
messageRaw: string
) => {
const message = cleanText(messageRaw);


  if (!ticketId || !message) return;

  if (ticketCommentSaving) return;

  setTicketCommentSaving(true);

  try {
    const endpoints: {
      url: string;
      method: "POST" | "PATCH";
      bodies: any[];
    }[] = [
      {
        url: `${API_URL}/api/employee-tickets/${ticketId}/comments/`,
        method: "POST",
        bodies: [
          { text: message },
          { comment: message },
          { message },
        ],
      },
      {
        url: `${API_URL}/api/employee-ticket-comments/`,
        method: "POST",
        bodies: [
          {
            ticket: ticketId,
            text: message,
          },
          {
            ticket_id: ticketId,
            text: message,
          },
        ],
      },
      {
        url: `${API_URL}/api/employee-tickets/${ticketId}/`,
        method: "PATCH",
        bodies: [
          {
            admin_comment: message,
          },
          {
            comment: message,
          },
          {
            notes: message,
          },
        ],
      },
    ];

    for (const endpoint of endpoints) {
      for (const body of endpoint.bodies) {
        const res = await auth.authFetch(
          endpoint.url,
          {
            method: endpoint.method,
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
          }
        );

        if (!res.ok) continue;

        setTicketCommentDraft("");

        const list =
          await fetchAdminTicketComments(
            ticketId
          );

        const has =
          Array.isArray(list) &&
          list.some(
            (comment: any) =>
              cleanText(comment?.text) ===
              message
          );

        if (!has) {
          alert(
            "Backend did not save this comment"
          );
        }

        return;
      }
    }

    alert("Failed to post comment");
  } finally {
    setTicketCommentSaving(false);
  }
},
[
  auth,
  fetchAdminTicketComments,
  ticketCommentSaving,
]


);

/*

-
  ---
- SAVE PRIVATE PROJECT PLAN
-
  ---

*/
const savePlan = useCallback(async () => {
const pid = cleanText(projectId);


if (!pid) return;

setSaving(true);

try {
  const normalizedAssignments =
        assignments.map((a) => ({
          ...a,
          employee: String(a.employee),
          start_date:
            a.start_date || undefined,
          end_date:
            a.end_date || undefined,
          work: (a.work || "").trim(),
          admin_comment:
            (a.admin_comment || "").trim(),
          designation:
            (a.designation || "").trim(),
          status: a.status || "assigned",
        }));

  const payload = {
    id: pid,
    project_id: pid,
    status: status || "planned",
    completion_percentage: completionPercentage,
    progress: completionPercentage,
    timeline: timeline.trim(),
    project_name: title.trim(),
    project_description: details.trim(),
    start_date:
      startDate || undefined,
    end_date:
      endDate || undefined,
    employees: normalizedAssignments,
    assignments: normalizedAssignments,
    ticket_assignments:
      ticketAssignments,
  };

  const updateUrls = [
    `${API_URL}/api/private-projects/${encodeURIComponent(pid)}/`,
  ];

  const createUrls = [
    `${API_URL}/api/private-projects/`,
  ];

  let ok = false;
  let result: any = null;

  for (const url of updateUrls) {
    for (const method of ["PATCH", "PUT"] as const) {
      const res = await auth.authFetch(
        url,
        {
          method,
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) continue;

      ok = true;

      result = await res
        .json()
        .catch(() => null);

      break;
    }

    if (ok) break;
  }

  if (!ok) {
    for (const url of createUrls) {
      const res = await auth.authFetch(
        url,
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) continue;

      ok = true;

      result = await res
        .json()
        .catch(() => null);

      break;
    }
  }

  const saved =
    result &&
    typeof result === "object"
      ? result
      : payload;

  setSavedPlan(saved);

  if (ok) {
    router.replace(`/admin1/private-projects/${encodeURIComponent(pid)}/view`);
  } else {
    alert("Failed to save private project plan");
  }
} catch {
  alert("Failed to save private project plan");
} finally {
  setSaving(false);
}


}, [
assignments,
auth,
completionPercentage,
details,
endDate,
projectId,
startDate,
status,
ticketAssignments,
timeline,
title,
]);

/*

-
  ---
- ADD EMPLOYEE
-
  ---

*/
const addEmployeeAssignment = useCallback(() => {
const eid = selectedEmployeeId.trim();


if (!eid) return;

if (
  assignments.some(
    (a) =>
      String(a.employee) === eid
  )
) {
  return;
}

const emp =
  employees.find(
    (e) =>
      String(e.id) === eid
  ) ||
  assignedByProject.assignedByProject.get(
    eid
  ) ||
  null;

setAssignments((prev) => [
  ...prev,
  {
    employee: eid,
    employee_id: cleanText(
      emp?.employee_id
    ),
    name: cleanText(emp?.name),
    designation: cleanText(
      emp?.designation
    ),
    start_date: "",
    end_date: "",
    work: "",
    status: "assigned",
    admin_comment: "",
    employee_comment: "",
    daily_updates: [],
  },
]);

setSelectedEmployeeId("");


}, [
assignedByProject.assignedByProject,
assignments,
employees,
selectedEmployeeId,
]);

const username =
(auth as any)?.user?.username ||
"Admin";

if (!cleanText(projectId)) {
return null;
}

const statusStyle =
getStatusStyle(status);

return (
<div className="min-h-screen bg-[#f5f7fb] text-slate-900">
{/* ADMIN SIDEBAR */}
<AdminSidebar username={username} />


  {/* MAIN CONTENT */}
  <main className="lg:pl-64 pt-20 lg:pt-24">
    {/* BACK TO PROJECT MANAGEMENT */}
    <div className="mx-auto max-w-[1500px] px-5 lg:px-8">
      <button
        type="button"
        onClick={() =>
          router.replace(
            `/admin1/private-projects/${encodeURIComponent(
              cleanText(projectId)
            )}/view`
          )
        }
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Project View
      </button>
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
                Project Management {isSpecificSection ? `• Edit ${sectionTitle}` : ""}
              </div>

              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                {title || (isSpecificSection ? `Edit ${sectionTitle}` : "Private Project Plan")}
              </h1>

              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-blue-100">
                <span className="font-mono">
                  Project #
                  {cleanText(projectId)}
                </span>

                <span className="h-1 w-1 rounded-full bg-blue-300" />

                <span>
                  {loading
                    ? "Loading project..."
                    : isSpecificSection
                    ? `Editing ${sectionTitle}`
                    : "Private project"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge
              className={`border px-3 py-1.5 capitalize ${statusStyle.badge}`}
            >
              <span
                className={`mr-2 h-2 w-2 rounded-full ${statusStyle.dot}`}
              />
              {status || "planned"}
            </Badge>

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                router.replace(
                  `/admin1/private-projects/${encodeURIComponent(
                    cleanText(projectId)
                  )}/view`
                )
              }
              className="h-11 rounded-xl border-white/20 bg-white/10 px-4 font-semibold text-white backdrop-blur hover:bg-white/20 transition"
            >
              Cancel
            </Button>

            <Button
              onClick={savePlan}
              disabled={
                loading || saving
              }
              className="h-11 bg-white px-5 font-semibold text-blue-700 shadow-lg hover:bg-blue-50"
            >
              <Save className="mr-2 h-4 w-4" />
              {saving
                ? "Saving..."
                : "Save Changes"}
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
                <div className="text-2xl font-bold">
                  {stats.total}
                </div>
                <div className="text-xs text-blue-200">
                  Team Members
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white/10 p-2.5">
                <Activity className="h-5 w-5 text-blue-100" />
              </div>

              <div>
                <div className="text-2xl font-bold">
                  {stats.inProgress}
                </div>
                <div className="text-xs text-blue-200">
                  In Progress
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white/10 p-2.5">
                <CheckCircle2 className="h-5 w-5 text-blue-100" />
              </div>

              <div>
                <div className="text-2xl font-bold">
                  {stats.completed}
                </div>
                <div className="text-xs text-blue-200">
                  Completed
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white/10 p-2.5">
                <ListChecks className="h-5 w-5 text-blue-100" />
              </div>

              <div>
                <div className="text-2xl font-bold">
                  {stats.updates}
                </div>
                <div className="text-xs text-blue-200">
                  Daily Updates
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* PAGE BODY */}
    <div className="mx-auto max-w-[1500px] px-5 py-7 lg:px-8">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* LEFT */}
        <div className="space-y-6">
          {/* PROJECT DETAILS */}
          {showPlanCard && (
          <Card className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.04)]">
            <CardHeader className="border-b border-slate-200 bg-white px-5 py-5 md:px-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                    <FolderKanban className="h-5 w-5" />
                  </div>

                  <div>
                    <CardTitle className="text-[1.35rem] font-black tracking-[-0.04em] text-slate-900">
                      Project Plan & Scope
                    </CardTitle>

                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      Basic information, schedule dates, timeline milestones and work instructions
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      router.replace(
                        `/admin1/private-projects/${encodeURIComponent(
                          cleanText(projectId)
                        )}/view`
                      )
                    }
                    className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </Button>

                  <Button
                    onClick={savePlan}
                    disabled={loading || saving}
                    className="h-10 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-6 p-5 md:p-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-700">
                    Project Information
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <div>
                    <Label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">
                      Project Title
                    </Label>

                    <div className="relative">
                      <FolderKanban className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                      <Input
                        value={title}
                        onChange={(e) =>
                          setTitle(
                            e.target.value
                          )
                        }
                        className="h-[46px] rounded-xl border border-slate-200 bg-slate-50 pl-10 text-sm font-medium text-slate-800 shadow-sm transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                        placeholder={
                          cleanText(
                            projectMeta?.title
                          ) ||
                          "Project title"
                        }
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">
                      Project Status
                    </Label>

                    <select
                      value={
                        status || "planned"
                      }
                      onChange={(e) =>
                        setStatus(
                          e.target.value
                        )
                      }
                      className="flex h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                      disabled={loading}
                    >
                      <option value="planned">
                        Planned
                      </option>

                      <option value="ongoing">
                        Ongoing
                      </option>

                      <option value="completed">
                        Completed
                      </option>
                    </select>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <Label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">
                        Completion Percentage
                      </Label>
                      <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
                        {completionPercentage}%
                      </span>
                    </div>

                    <div className="flex h-[46px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-blue-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-100">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={completionPercentage}
                        onChange={(e) => {
                          const rawVal = e.target.value;
                          if (rawVal === "") {
                            setCompletionPercentage(0);
                            return;
                          }
                          const val = parseInt(rawVal, 10);
                          if (!Number.isNaN(val)) {
                            setCompletionPercentage(Math.min(100, Math.max(0, val)));
                          }
                        }}
                        className="h-8 w-18 rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-bold text-slate-800 shadow-2xs focus:border-blue-400 focus:ring-0"
                        disabled={loading}
                      />
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={completionPercentage}
                        onChange={(e) => setCompletionPercentage(Number(e.target.value))}
                        className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        disabled={loading}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-700">
                    Schedule
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 shadow-sm">
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">
                      <CalendarDays className="h-4 w-4 text-blue-600" />
                      Start Date
                    </div>

                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) =>
                        setStartDate(
                          e.target.value
                        )
                      }
                      className="h-[46px] rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 shadow-sm transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      disabled={loading}
                    />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 shadow-sm">
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">
                      <Flag className="h-4 w-4 text-blue-600" />
                      End Date
                    </div>

                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) =>
                        setEndDate(
                          e.target.value
                        )
                      }
                      className="h-[46px] rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 shadow-sm transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      disabled={loading}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-black uppercase tracking-[0.12em] text-slate-800">
                    Project Timeline
                  </span>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-0 shadow-sm">
                  <Textarea
                    value={timeline}
                    onChange={(e) =>
                      setTimeline(
                        e.target.value
                      )
                    }
                    className="min-h-[92px] rounded-xl border-0 bg-transparent text-[15px] font-medium text-slate-800 shadow-none transition placeholder:text-slate-400 focus:border-0 focus:ring-0"
                    placeholder="Define timeline, milestones, dates and project phases..."
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-black uppercase tracking-[0.12em] text-slate-800">
                    Instructions / Work Plan
                  </span>
                </div>

                <WorkPlanMarkdownEditor
                  value={details}
                  onChange={setDetails}
                  placeholder="Write work instructions, scope, deliverables, monitoring rules..."
                  disabled={loading}
                  rows={8}
                />

                <WorkPlanAttachments
                  projectId={projectId}
                  initialAttachments={attachments}
                  canManage={true}
                  onAttachmentsChange={setAttachments}
                />
              </div>
            </CardContent>
          </Card>
          )}

          {/* ASSIGN TEAM MEMBERS / WORK ASSIGNMENTS */}
          {showTeamCard && (
          <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" id="team-assignments">
            <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-violet-50/70 via-indigo-50/40 to-white px-6 py-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-violet-100 p-2.5 text-violet-600">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-bold text-slate-900">
                        Assign Team Members
                      </CardTitle>
                      <span className="inline-flex items-center rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
                        {assignments.length} {assignments.length === 1 ? "Member" : "Members"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Allocate employees, designate roles, schedules, status, and task instructions for this project
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      router.replace(
                        `/admin1/private-projects/${encodeURIComponent(
                          cleanText(projectId)
                        )}/view`
                      )
                    }
                    className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </Button>

                  <Button
                    onClick={savePlan}
                    disabled={loading || saving}
                    className="h-10 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition"
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-6 p-6">
              {/* ADD TEAM MEMBER BAR */}
              <div className="rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 p-4 sm:p-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <div className="rounded-lg bg-indigo-100 p-2 text-indigo-600">
                    <Plus className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-800">Add Team Member</div>
                    <div className="text-xs text-slate-500">Select an employee to allocate to this project plan</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
                  <select
                    value={selectedEmployeeId}
                    onChange={(e) => setSelectedEmployeeId(e.target.value)}
                    className="h-11 w-full rounded-xl border border-indigo-100 bg-white px-3.5 text-sm font-medium text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                    disabled={loading}
                  >
                    <option value="">-- Select an employee to assign --</option>
                    {employees.map((e) => {
                      const isAlreadyAssigned = assignments.some(
                        (a) => String(a.employee) === String(e.id)
                      );
                      const name = cleanText(e.name) || cleanText(e.username) || "Employee";
                      const code = cleanText(e.employee_id) || String(e.id);
                      return (
                        <option key={String(e.id)} value={String(e.id)} disabled={isAlreadyAssigned}>
                          {name} ({code}) {isAlreadyAssigned ? "— Already Assigned" : ""}
                        </option>
                      );
                    })}
                  </select>

                  <Button
                    type="button"
                    onClick={addEmployeeAssignment}
                    disabled={!selectedEmployeeId || loading}
                    className="h-11 rounded-xl bg-indigo-600 px-5 font-semibold text-white shadow-sm hover:bg-indigo-700"
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Add Member
                  </Button>
                </div>
              </div>

              {/* LIST OF ASSIGNED MEMBERS */}
              {assignments.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-12 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
                    <Users className="h-7 w-7" />
                  </div>
                  <div className="text-sm font-semibold text-slate-700">No team members assigned yet</div>
                  <div className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                    Use the selector above to assign employees to this project plan.
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {assignments.map((a, idx) => {
                    const emp =
                      employees.find((e) => String(e.id) === String(a.employee)) || null;

                    const name =
                      cleanText(a.name) ||
                      cleanText(emp?.name) ||
                      cleanText(emp?.username) ||
                      `Employee #${a.employee}`;

                    const code =
                      cleanText(a.employee_id) ||
                      cleanText(emp?.employee_id) ||
                      String(a.employee);

                    const assignmentStatus = a.status || "assigned";
                    const assignmentStyle = getStatusStyle(assignmentStatus);
                    const updatesCount = normalizeDailyUpdates(a).length;
                    const initials = getInitials(name);

                    return (
                      <div
                        key={`${a.employee}_${idx}`}
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-200 hover:shadow-md"
                      >
                        {/* MEMBER HEADER BAR */}
                        <div className="flex flex-col gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white p-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-sm font-bold text-white shadow-sm">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-bold text-slate-900">{name}</div>
                              <div className="mt-0.5 flex items-center gap-2">
                                <span className="font-mono text-[11px] text-slate-500">#{code}</span>
                                <span className="h-1 w-1 rounded-full bg-slate-300" />
                                <span className="text-[11px] text-slate-500">Team Member</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                            <Badge
                              variant="outline"
                              className={`capitalize ${assignmentStyle.badge}`}
                            >
                              <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${assignmentStyle.dot}`} />
                              {assignmentStatus.replace(/_/g, " ")}
                            </Badge>

                            {updatesCount > 0 ? (
                              <Badge
                                variant="outline"
                                className="border-slate-200 bg-slate-50 text-[11px] text-slate-600"
                              >
                                {updatesCount} Updates
                              </Badge>
                            ) : null}

                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                              onClick={() =>
                                setAssignments((prev) => prev.filter((_, i) => i !== idx))
                              }
                              disabled={loading}
                              title="Remove assignment"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        {/* MEMBER EDITABLE FIELDS */}
                        <div className="space-y-4 p-5">
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                              <Label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                Project Role / Designation
                              </Label>
                              <Input
                                value={a.designation || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setAssignments((prev) =>
                                    prev.map((x, i) => (i === idx ? { ...x, designation: val } : x))
                                  );
                                }}
                                className="mt-1.5 h-10 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 shadow-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                                placeholder="e.g. Lead Frontend Developer"
                                disabled={loading}
                              />
                            </div>

                            <div>
                              <Label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                Assignment Start Date
                              </Label>
                              <Input
                                type="date"
                                value={a.start_date || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setAssignments((prev) =>
                                    prev.map((x, i) => (i === idx ? { ...x, start_date: val } : x))
                                  );
                                }}
                                className="mt-1.5 h-10 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 shadow-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                                disabled={loading}
                              />
                            </div>

                            <div>
                              <Label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                Assignment End Date
                              </Label>
                              <Input
                                type="date"
                                value={a.end_date || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setAssignments((prev) =>
                                    prev.map((x, i) => (i === idx ? { ...x, end_date: val } : x))
                                  );
                                }}
                                className="mt-1.5 h-10 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 shadow-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                                disabled={loading}
                              />
                            </div>

                            <div>
                              <Label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                Status
                              </Label>
                              <select
                                value={a.status || "assigned"}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setAssignments((prev) =>
                                    prev.map((x, i) => (i === idx ? { ...x, status: val } : x))
                                  );
                                }}
                                className="mt-1.5 flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                                disabled={loading}
                              >
                                <option value="assigned">Assigned</option>
                                <option value="in_progress">In Progress</option>
                                <option value="ongoing">Ongoing</option>
                                <option value="review">Review</option>
                                <option value="completed">Completed</option>
                                <option value="on-hold">On Hold</option>
                              </select>
                            </div>
                          </div>

                          {/* WORK / SCOPE */}
                          <div>
                            <div className="mb-1.5 flex items-center gap-1.5">
                              <ClipboardList className="h-3.5 w-3.5 text-indigo-600" />
                              <Label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                Assigned Work / Scope Instructions
                              </Label>
                            </div>
                            <Textarea
                              value={a.work || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setAssignments((prev) =>
                                  prev.map((x, i) => (i === idx ? { ...x, work: val } : x))
                                );
                              }}
                              className="min-h-[85px] rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                              rows={3}
                              placeholder="Describe assigned responsibilities, modules, deliverables..."
                              disabled={loading}
                            />
                          </div>

                          {/* ADMIN COMMENT */}
                          <div>
                            <div className="mb-1.5 flex items-center gap-1.5">
                              <MessageSquare className="h-3.5 w-3.5 text-violet-600" />
                              <Label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                Admin Review Notes / Feedback
                              </Label>
                            </div>
                            <Textarea
                              value={a.admin_comment || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setAssignments((prev) =>
                                  prev.map((x, i) => (i === idx ? { ...x, admin_comment: val } : x))
                                );
                              }}
                              className="min-h-[70px] rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                              rows={2}
                              placeholder="Internal administrative comments, review feedback, milestone remarks..."
                              disabled={loading}
                            />
                          </div>

                          {/* EMPLOYEE COMMENT CALLOUT */}
                          {a.employee_comment ? (
                            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                              <div className="mb-1 flex items-center gap-1.5">
                                <MessageSquare className="h-3.5 w-3.5 text-amber-600" />
                                <div className="text-xs font-bold text-amber-800">
                                  Employee Feedback / Comment
                                </div>
                              </div>
                              <div className="whitespace-pre-wrap text-xs leading-5 text-amber-900">
                                {a.employee_comment}
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
          )}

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
                {title ||
                  "Your Project Name"}
              </h3>

              <div className="mt-2 text-xs text-blue-200">
                Project #
                {cleanText(projectId)}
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
                      {stats.total === 1
                        ? "Member"
                        : "Members"}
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
                      {ticketStats.total ===
                      1
                        ? "Ticket"
                        : "Tickets"}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-white px-3 py-2">
                    <div className="text-slate-400">
                      Pending
                    </div>

                    <div className="mt-0.5 font-bold text-amber-700">
                      {
                        ticketStats.pending
                      }
                    </div>
                  </div>

                  <div className="rounded-lg bg-white px-3 py-2">
                    <div className="text-slate-400">
                      Active
                    </div>

                    <div className="mt-0.5 font-bold text-blue-700">
                      {
                        ticketStats.inProgress
                      }
                    </div>
                  </div>

                  <div className="rounded-lg bg-white px-3 py-2">
                    <div className="text-slate-400">
                      Resolved
                    </div>

                    <div className="mt-0.5 font-bold text-emerald-700">
                      {
                        ticketStats.resolved
                      }
                    </div>
                  </div>

                  <div className="rounded-lg bg-white px-3 py-2">
                    <div className="text-slate-400">
                      Closed
                    </div>

                    <div className="mt-0.5 font-bold text-slate-700">
                      {
                        ticketStats.closed
                      }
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
                        {formatDate(
                          startDate
                        )}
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
                        {formatDate(
                          endDate
                        )}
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
                      {status ||
                        "planned"}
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
          {!isTeamSection && (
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
          )}

          
          {/* SAVE REMINDER */}
          <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50 p-5">
            <div className="flex gap-3">
              <div className="rounded-xl bg-white p-2.5 shadow-sm">
                <Save className="h-4 w-4 text-blue-600" />
              </div>

              <div>
                <div className="text-sm font-bold text-slate-800">
                  Remember to save
                </div>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Save your project changes after updating assignments,
                  dates or work instructions.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
    </main>
  </div>
);
}

export default function AdminPrivateProjectPlanPage() {
  return (
    <Suspense fallback={null}>
      <AdminPrivateProjectPlanContent />
    </Suspense>
  );
}
