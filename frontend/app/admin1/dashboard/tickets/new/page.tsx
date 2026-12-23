"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Plus,
  Trash2,
  User,
  UserPlus,
} from "lucide-react";

import { API_URL } from "@/lib/config";
import useAuth from "@/hooks/useAuth";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type TicketPriority = "low" | "medium" | "high" | "urgent";

interface Employee {
  id: number | string;
  employee_id?: string;
  name?: string;
  username?: string;
  email?: string;
  designation?: string;
}

interface ProjectAssignment {
  employee?: number | string;
  employee_id?: number | string;
  id?: number | string;
  name?: string;
  employee_name?: string;
}

interface Project {
  id: number | string;
  title?: string;
  name?: string;
  project_name?: string;
  status?: string;
  plan?: {
    assignments?: ProjectAssignment[];
    employees?: ProjectAssignment[];
  };
}

interface WorkAssignment {
  id: string;
  title: string;
  assigneeId: string;
}

const createAssignment = (): WorkAssignment => ({
  id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  title: "",
  assigneeId: "",
});

const getEmployeeName = (
  employee?: Employee,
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

const getProjectName = (project?: Project) => {
  if (!project) return "Project";

  return (
    project.project_name ||
    project.title ||
    project.name ||
    `Project ${project.id}`
  );
};

function NewTicketContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();

  const queryProjectId = searchParams.get("projectId") || searchParams.get("project") || "";
  const fromUrl = auth.companyRole === "hr" ? "" : (searchParams.get("from") || "");
  const ticketsHref = `${auth.companyBase}/dashboard/tickets`;

  const [employees, setEmployees] = useState<Employee[]>([]);

  /*
   * Project related state
   *
   * projects:
   *   All available private projects.
   *
   * projectId:
   *   Currently selected project.
   *
   * projectEmployeeIds:
   *   Employees who belong to the selected project.
   *
   * projectAssigneeIds:
   *   Employees from the selected project who are actually
   *   selected for this ticket.
   */
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectId, setProjectId] = useState<string>(queryProjectId);
  const [projectEmployeeIds, setProjectEmployeeIds] = useState<string[]>([]);
  const [projectAssigneeIds, setProjectAssigneeIds] = useState<string[]>([]);
  const [loadingProjectEmployees, setLoadingProjectEmployees] =
    useState(false);

  const [ticketMode, setTicketMode] = useState<"project" | "direct">("project");

  useEffect(() => {
    if (queryProjectId) {
      setProjectId(queryProjectId);
      setTicketMode("project");
    }
  }, [queryProjectId]);
  const [directEmployeeId, setDirectEmployeeId] = useState<string>("");

  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] =
    useState<TicketPriority>("medium");

  const [workAssignments, setWorkAssignments] = useState<
    WorkAssignment[]
  >([createAssignment()]);

  /*
   * Fast employee lookup.
   */
  const employeeMap = useMemo(() => {
    const map = new Map<number, Employee>();

    employees.forEach((employee) => {
      if (employee.id !== undefined && employee.id !== null) {
        map.set(Number(employee.id), employee);
      }
    });

    return map;
  }, [employees]);

  /*
   * Load employees.
   *
   * Existing workflow preserved.
   */
  useEffect(() => {
    const loadEmployees = async () => {
      setLoadingEmployees(true);

      try {
        const response = await auth.authFetch(
          `${API_URL}/api/employees/`,
          {
            method: "GET",
          }
        );

        if (!response.ok) {
          setEmployees([]);
          return;
        }

        const data = await response.json();

        const result = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
            ? data.results
            : [];

        setEmployees(
          result.filter(
            (item: any) =>
              item?.id !== undefined &&
              item?.id !== null
          )
        );
      } catch (error) {
        console.error("Failed to load employees:", error);
        setEmployees([]);
      } finally {
        setLoadingEmployees(false);
      }
    };

    loadEmployees();
  }, [auth]);

  /*
   * Load available private projects.
   *
   * No project selected = existing standalone ticket workflow.
   */
  useEffect(() => {
    const loadProjects = async () => {
      setLoadingProjects(true);

      try {
        const response = await auth.authFetch(
          `${API_URL}/api/private-projects/`,
          {
            method: "GET",
          }
        );

        if (!response.ok) {
          setProjects([]);
          return;
        }

        const data = await response.json();

        const result = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
            ? data.results
            : [];

        setProjects(result);
      } catch (error) {
        console.error("Failed to load projects:", error);
        setProjects([]);
      } finally {
        setLoadingProjects(false);
      }
    };

    loadProjects();
  }, [auth]);

  /*
   * Load employees assigned to the selected project.
   *
   * IMPORTANT:
   * projectEmployeeIds = available employees
   * projectAssigneeIds = employees selected for this ticket
   *
   * They intentionally remain separate.
   */
  useEffect(() => {
    const loadProjectMembers = async () => {
      setProjectEmployeeIds([]);
      setProjectAssigneeIds([]);

      if (!projectId) {
        return;
      }

      setLoadingProjectEmployees(true);

      try {
        const response = await auth.authFetch(
          `${API_URL}/api/private-projects/${projectId}/`,
          {
            method: "GET",
          }
        );

        if (!response.ok) {
          return;
        }

        const data = await response.json();

        const assignments =
          data?.plan?.assignments ||
          data?.plan?.employees ||
          [];

        const ids = assignments
          .map((item: ProjectAssignment) => {
            /*
             * Depending on the serializer response, the employee
             * may be returned as:
             *
             * employee
             * employee_id
             * id
             */
            return (
              item?.employee ??
              item?.employee_id ??
              item?.id
            );
          })
          .filter(
            (id: any) =>
              id !== undefined &&
              id !== null &&
              String(id).trim() !== ""
          )
          .map((id: any) => String(id));

        /*
         * Remove duplicate employee IDs.
         */
        setProjectEmployeeIds(
          Array.from(new Set(ids))
        );
      } catch (error) {
        console.error(
          "Failed to load project employees:",
          error
        );
      } finally {
        setLoadingProjectEmployees(false);
      }
    };

    loadProjectMembers();
  }, [auth, projectId]);

  /*
   * Work assignment functionality.
   *
   * Existing workflow preserved.
   */
  const updateWorkAssignment = (
    assignmentId: string,
    field: "title" | "assigneeId",
    value: string
  ) => {
    setWorkAssignments((previous) =>
      previous.map((assignment) =>
        assignment.id === assignmentId
          ? {
            ...assignment,
            [field]: value,
          }
          : assignment
      )
    );
  };

  const addWorkAssignment = () => {
    setWorkAssignments((previous) => [
      ...previous,
      createAssignment(),
    ]);
  };

  const removeWorkAssignment = (
    assignmentId: string
  ) => {
    setWorkAssignments((previous) => {
      if (previous.length === 1) {
        return [createAssignment()];
      }

      return previous.filter(
        (assignment) =>
          assignment.id !== assignmentId
      );
    });
  };

  /*
   * Toggle a project employee for the ticket.
   */
  const toggleProjectAssignee = (
    employeeIdToToggle: string
  ) => {
    setProjectAssigneeIds((previous) =>
      previous.includes(employeeIdToToggle)
        ? previous.filter(
          (id) => id !== employeeIdToToggle
        )
        : [...previous, employeeIdToToggle]
    );
  };

  /*
   * Create ticket.
   *
   * Existing standalone-ticket behavior remains unchanged.
   *
   * Additional payload when project is selected:
   *
   * project_id:
   *   Selected project.
   *
   * assignee_ids:
   *   Employees selected from that project's members.
   */
  const handleSubmit = async () => {
    if (ticketMode === "project") {
      if (!projectId) {
        alert("Please select a project.");
        return;
      }

      if (projectAssigneeIds.length === 0) {
        alert("Please select at least one project employee for the ticket.");
        return;
      }

      if (!title.trim()) {
        alert("Please enter a ticket title.");
        return;
      }

      // Safety check: every selected ticket assignee must belong to the project.
      const invalidAssignee = projectAssigneeIds.some(
        (id) => !projectEmployeeIds.includes(id)
      );

      if (invalidAssignee) {
        alert(
          "One or more selected employees are not assigned to the selected project."
        );
        return;
      }
    } else {
      if (!directEmployeeId) {
        alert("Please select an employee for the direct employee ticket.");
        return;
      }

      if (!title.trim()) {
        alert("Please enter a ticket title.");
        return;
      }
    }

    setSubmitting(true);

    try {
      let payload: Record<string, any>;

      if (ticketMode === "project") {
        // In project mode, link ticket to project and project employees
        const primaryEmployeeId = projectAssigneeIds[0];
        payload = {
          employee: Number(primaryEmployeeId),
          title: title.trim(),
          description: description.trim(),
          priority,
          status: "open",
          project_id: Number(projectId),
          assignee_ids: projectAssigneeIds.map(Number),
        };
      } else {
        // In direct employee mode, link directly to employee without project
        payload = {
          employee: Number(directEmployeeId),
          title: title.trim(),
          description: description.trim(),
          priority,
          status: "open",
          assignee_ids: [Number(directEmployeeId)],
        };
      }

      console.log("Creating ticket with payload:", payload);

      const response = await auth.authFetch(
        `${API_URL}/api/employee-tickets/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        console.error("Ticket creation failed:", data);

        const errorMessage =
          data?.detail ||
          data?.project_id?.[0] ||
          data?.assignee_ids?.[0] ||
          data?.employee?.[0] ||
          data?.error ||
          "Failed to create ticket.";

        alert(
          typeof errorMessage === "string"
            ? errorMessage
            : JSON.stringify(errorMessage)
        );
        return;
      }

      const created =
        data?.ticket && typeof data.ticket === "object"
          ? { ...data, ...data.ticket }
          : data;

      console.log("Ticket created successfully:", created);

      router.push(fromUrl || ticketsHref);
    } catch (error) {
      console.error("Error creating ticket:", error);
      alert("Network error while creating ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href={fromUrl || ticketsHref}
          className="inline-flex"
        >
          <Button
            variant="outline"
            className="border border-indigo-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {fromUrl ? "Back" : "Back to Tickets"}
          </Button>
        </Link>

        <Badge className="bg-indigo-100 text-indigo-700">
          New Ticket
        </Badge>
      </div>

      <Card className="overflow-hidden border-slate-200 shadow-sm">
        <CardHeader className="border-b bg-slate-50/70 px-6 py-5">
          <CardTitle className="text-xl font-bold text-slate-900">
            Create Employee Ticket
          </CardTitle>

          <p className="mt-1 text-sm text-slate-600">
            Add a ticket with the required assignment
            details and keep the dashboard flow intact.
          </p>
        </CardHeader>

        <CardContent className="space-y-6 p-6">
          {/* ========================================================= */}
          {/* TICKET CREATION MODE SELECTOR                              */}
          {/* ========================================================= */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-800">
              Ticket Creation Mode
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setTicketMode("project")}
                disabled={submitting}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                  ticketMode === "project"
                    ? "border-indigo-600 bg-indigo-50/70 text-indigo-950 ring-2 ring-indigo-500/20 shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    ticketMode === "project"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <Briefcase className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-semibold text-sm">Ticket within Project</div>
                  <div className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                    Link ticket to a Project and assign employees who belong to that project.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTicketMode("direct")}
                disabled={submitting}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                  ticketMode === "direct"
                    ? "border-indigo-600 bg-indigo-50/70 text-indigo-950 ring-2 ring-indigo-500/20 shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    ticketMode === "direct"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-semibold text-sm">Direct Employee Ticket</div>
                  <div className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                    Create ticket directly for any company employee without selecting any project.
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* ========================================================= */}
          {/* MODE 1: TICKET WITHIN PROJECT                             */}
          {/* ========================================================= */}
          {ticketMode === "project" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/30 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-indigo-600" />

                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                      Select Project
                    </h3>

                    <p className="text-xs text-slate-500">
                      Select the project this ticket belongs to.
                      Ticket assignees are selected from this project.
                    </p>
                  </div>
                </div>

                <select
                  value={projectId}
                  onChange={(e) => {
                    const value = e.target.value;
                    setProjectId(value);
                    setProjectEmployeeIds([]);
                    setProjectAssigneeIds([]);
                  }}
                  className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  disabled={loadingProjects || submitting}
                >
                  <option value="">Select project</option>

                  {projects.map((project) => (
                    <option key={project.id} value={String(project.id)}>
                      {getProjectName(project)}
                    </option>
                  ))}
                </select>

                {loadingProjects && (
                  <p className="mt-2 text-xs text-slate-500">
                    Loading projects...
                  </p>
                )}

                {!loadingProjects && projects.length === 0 && (
                  <p className="mt-2 text-xs text-amber-600">
                    No projects are available.
                  </p>
                )}
              </div>

              {projectId && (
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-indigo-600" />

                        <h3 className="text-sm font-semibold text-slate-800">
                          Assign Ticket to Project Employee(s)
                        </h3>
                      </div>

                      <p className="mt-1 text-xs text-slate-500">
                        Select one or more employees who are assigned to the selected project.
                      </p>
                    </div>

                    <Badge
                      variant="outline"
                      className="border-indigo-200 bg-white text-indigo-700"
                    >
                      {projectAssigneeIds.length} selected
                    </Badge>
                  </div>

                  {loadingProjectEmployees ? (
                    <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-500">
                      Loading project employees...
                    </div>
                  ) : projectEmployeeIds.length === 0 ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
                      No employees are currently assigned to this project. Please assign employees to the project first.
                    </div>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {projectEmployeeIds.map((projectEmployeeId) => {
                        const employee = employeeMap.get(Number(projectEmployeeId));
                        if (!employee) return null;

                        const checked = projectAssigneeIds.includes(projectEmployeeId);

                        return (
                          <label
                            key={projectEmployeeId}
                            className={`flex cursor-pointer items-center gap-3 rounded-lg border bg-white p-3 shadow-sm transition ${
                              checked
                                ? "border-indigo-300 bg-indigo-50"
                                : "border-white hover:border-indigo-200 hover:bg-indigo-50"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProjectAssignee(projectEmployeeId)}
                              disabled={submitting}
                              className="h-4 w-4 rounded border-slate-300"
                            />

                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium text-slate-800">
                                {getEmployeeName(employee)}
                              </div>

                              {employee.employee_id && (
                                <div className="text-xs text-slate-500">
                                  {employee.employee_id}
                                </div>
                              )}

                              {employee.designation && (
                                <div className="truncate text-xs text-slate-400">
                                  {employee.designation}
                                </div>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {projectAssigneeIds.length > 0 && (
                    <div className="mt-3 rounded-lg border border-indigo-100 bg-white px-3 py-2 text-xs text-indigo-700">
                      {projectAssigneeIds.length} project employee
                      {projectAssigneeIds.length !== 1 ? "s" : ""} will be assigned to this ticket.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* MODE 2: DIRECT EMPLOYEE TICKET                            */}
          {/* ========================================================= */}
          {ticketMode === "direct" && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/30 p-4">
              <div className="mb-3 flex items-center gap-2">
                <User className="h-4 w-4 text-indigo-600" />

                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Select Employee
                  </h3>

                  <p className="text-xs text-slate-500">
                    Select any employee to create a ticket directly for them (No project required).
                  </p>
                </div>
              </div>

              <select
                value={directEmployeeId}
                onChange={(e) => setDirectEmployeeId(e.target.value)}
                className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                disabled={loadingEmployees || submitting}
              >
                <option value="">Select employee</option>

                {employees.map((employee) => (
                  <option key={employee.id} value={String(employee.id)}>
                    {getEmployeeName(employee)}
                    {employee.employee_id ? ` (${employee.employee_id})` : ""}
                    {employee.designation ? ` - ${employee.designation}` : ""}
                  </option>
                ))}
              </select>

              {loadingEmployees && (
                <p className="mt-2 text-xs text-slate-500">
                  Loading employees...
                </p>
              )}

              {directEmployeeId && (
                <div className="mt-3 rounded-lg border border-indigo-100 bg-white px-3 py-2 text-xs text-indigo-700">
                  Direct ticket will be created for{" "}
                  <strong>{getEmployeeName(employeeMap.get(Number(directEmployeeId)))}</strong>.
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TICKET TITLE                                               */}
          {/* ========================================================= */}

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Ticket Title
            </label>

            <Input
              value={title}
              onChange={(e) =>
                setTitle(e.target.value)
              }
              placeholder="Enter ticket title"
              className="h-10"
              disabled={submitting}
            />
          </div>

          {/* ========================================================= */}
          {/* DESCRIPTION                                                */}
          {/* ========================================================= */}

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Description
            </label>

            <Textarea
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
              placeholder="Describe the issue or task"
              rows={6}
              disabled={submitting}
            />
          </div>

          {/* ========================================================= */}
          {/* PRIORITY                                                   */}
          {/* ========================================================= */}

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Ticket Priority
            </label>

            <select
              value={priority}
              onChange={(e) =>
                setPriority(
                  e.target.value as TicketPriority
                )
              }
              className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
              disabled={submitting}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">
                Urgent
              </option>
            </select>
          </div>

          {/* ========================================================= */}
          {/* WORK ASSIGNMENTS                                           */}
          {/* ========================================================= */}


          {/* ========================================================= */}
          {/* FOOTER                                                     */}
          {/* ========================================================= */}

          <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <UserPlus className="h-4 w-4 text-indigo-600" />

              {ticketMode === "project" ? (
                projectAssigneeIds.length > 0 ? (
                  <>
                    {projectAssigneeIds.length} project employee
                    {projectAssigneeIds.length !== 1 ? "s" : ""} selected
                  </>
                ) : (
                  "Select at least one project employee"
                )
              ) : directEmployeeId ? (
                <>
                  Assigned to:{" "}
                  <strong className="ml-1 font-semibold text-slate-800">
                    {getEmployeeName(employeeMap.get(Number(directEmployeeId)))}
                  </strong>
                </>
              ) : (
                "Select an employee for the ticket"
              )}
            </div>

            <div className="flex gap-3">
              <Link href={fromUrl || ticketsHref}>
                <Button
                  variant="outline"
                  disabled={submitting}
                >
                  Cancel
                </Button>
              </Link>

              <Button
                onClick={handleSubmit}
                disabled={
                  submitting ||
                  loadingEmployees ||
                  (ticketMode === "project" && (loadingProjects || loadingProjectEmployees))
                }
                className="bg-indigo-600 text-white hover:bg-indigo-700"
              >
                {submitting ? (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4 animate-pulse" />
                    Creating...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Create Ticket
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function NewTicketPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] items-center justify-center p-6 text-sm text-slate-500">
          Loading ticket form...
        </div>
      }
    >
      <NewTicketContent />
    </Suspense>
  );
}

