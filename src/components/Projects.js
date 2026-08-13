"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Check,
  FolderKanban,
  Loader2,
  Pencil,
  Trash2,
  UserCheck,
  UserMinus,
} from "lucide-react";
import { toast } from "react-toastify";

import useProjects from "@/hooks/useProjects";
import useEmployees from "@/hooks/useEmployees";

import ConfirmModal from "@/components/shared/ConfirmModal";
import EntityFormModal from "@/components/shared/EntityFormModal";
import EntityToolbar from "@/components/shared/EntityToolbar";
import EntityList from "@/components/shared/EntityList";
import EntityDetail from "@/components/shared/EntityDetail";

const normalizeSkills = (skills) => {
  const items = Array.isArray(skills)
    ? skills
    : String(skills || "").split(/[,;\n]+/);

  const seen = new Set();
  const result = [];

  for (const item of items) {
    const skill = String(item || "").trim();

    if (!skill) continue;

    const key = skill.toLowerCase();

    if (seen.has(key)) continue;

    seen.add(key);
    result.push(skill);
  }

  return result;
};

const normalizeProject = (project) => ({
  ...project,
  id: String(project?.id || ""),
  name: String(project?.name || "").trim(),
  skills: normalizeSkills(project?.skills),
});

const normalizeMatch = (employee) => ({
  ...employee,
  id: String(employee?.id || ""),
  name: String(employee?.name || "").trim(),
  skills: normalizeSkills(employee?.skills),
  matchedSkills: normalizeSkills(
    employee?.matchedSkills
  ),
  missingSkills: normalizeSkills(
    employee?.missingSkills
  ),
  percentage:
    Number(
      employee?.percentage ??
      employee?.matchPercentage
    ) || 0,
  assigned: employee?.assigned === true,
});

export default function Projects() {
  const {
    projects: projectData = [],
    matches: matchData = [],
    matchesProjectId = "",
    loading = false,
    loadingMore = false,
    hasMore = false,
    error = "",
    loadMoreProjects,
    addProject,
    updateProject,
    deleteProject,
    clearAllProjects,
    getMatches,
    assignEmployee,
    removeEmployee,
  } = useProjects();

  const {
    employees = [],
    loading: employeesLoading = false,
  } = useEmployees();
  const [selectedProjectId, setSelectedProjectId] =
    useState(null);
  const projects = Array.isArray(projectData)
    ? projectData.map(normalizeProject)
    : [];

  const matches =
    String(matchesProjectId || "") ===
      String(selectedProjectId || "")
      ? Array.isArray(matchData)
        ? matchData.map(normalizeMatch)
        : []
      : [];


  const matchesProjectIdRef = useRef("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);

  const [editingProject, setEditingProject] =
    useState(null);

  const [name, setName] = useState("");
  const [skills, setSkills] = useState("");

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [clearing, setClearing] = useState(false);

  const [
    deleteProjectTarget,
    setDeleteProjectTarget,
  ] = useState(null);

  const [showClearModal, setShowClearModal] =
    useState(false);

  const [assigningEmployeeId, setAssigningEmployeeId] =
    useState(null);

  const [removingEmployeeId, setRemovingEmployeeId] =
    useState(null);

  const listRef = useRef(null);

  const selectedProject = useMemo(() => {
    if (!selectedProjectId) {
      return null;
    }

    return (
      projects.find(
        (project) =>
          String(project.id) ===
          String(selectedProjectId)
      ) || null
    );
  }, [projects, selectedProjectId]);

  useEffect(() => {
    if (!projects.length) {
      setSelectedProjectId(null);
      return;
    }

    setSelectedProjectId((current) => {
      if (
        current &&
        projects.some(
          (project) =>
            String(project.id) ===
            String(current)
        )
      ) {
        return current;
      }

      return projects[0].id;
    });
  }, [projects]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  useEffect(() => {
    if (!selectedProjectId) {
      return;
    }

    getMatches(selectedProjectId);
  }, [selectedProjectId, getMatches]);

  const filteredProjects = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) {
      return projects;
    }

    return projects.filter((project) => {
      const projectSkills = normalizeSkills(
        project.skills
      );

      return `${project.name} ${projectSkills.join(
        " "
      )}`
        .toLowerCase()
        .includes(value);
    });
  }, [projects, search]);

  const selectedMatches = useMemo(() => {
    if (!selectedProject) {
      return [];
    }

    const requiredSkills = normalizeSkills(
      selectedProject.skills
    );

    return matches
      .map((employee) => {
        const employeeSkills = normalizeSkills(
          employee.skills
        );

        const employeeSkillKeys = new Set(
          employeeSkills.map((skill) =>
            skill.toLowerCase()
          )
        );

        const matchedSkills =
          requiredSkills.filter((skill) =>
            employeeSkillKeys.has(
              skill.toLowerCase()
            )
          );

        const missingSkills =
          requiredSkills.filter(
            (skill) =>
              !employeeSkillKeys.has(
                skill.toLowerCase()
              )
          );

        const percentage = requiredSkills.length
          ? Math.round(
            (matchedSkills.length /
              requiredSkills.length) *
            100
          )
          : 0;

        return {
          ...employee,
          skills: employeeSkills,
          matchedSkills,
          missingSkills,
          percentage,
          assigned:
            employee.assigned === true,
        };
      })
      .filter(
        (employee) =>
          employee.percentage > 0 ||
          employee.assigned === true
      )
      .sort((a, b) => {
        if (a.assigned !== b.assigned) {
          return a.assigned ? -1 : 1;
        }

        return b.percentage - a.percentage;
      });
  }, [matches, selectedProject]);

  const assignedEmployees = useMemo(() => {
    if (!selectedProject) {
      return [];
    }

    if (
      String(matchesProjectId || "") !==
      String(selectedProject.id || "")
    ) {
      return [];
    }

    const assignedIds = new Set(
      matches
        .filter(
          (match) => match.assigned === true
        )
        .map((match) => String(match.id))
    );

    return employees
      .filter((employee) =>
        assignedIds.has(String(employee.id))
      )
      .map((employee) => {
        const match = matches.find(
          (item) =>
            String(item.id) ===
            String(employee.id)
        );

        return {
          ...employee,
          id: String(employee.id),
          skills: normalizeSkills(
            employee.skills
          ),
          assigned: true,
          percentage:
            Number(
              match?.percentage ??
              match?.matchPercentage
            ) || 0,
        };
      });
  }, [
    employees,
    matches,
    matchesProjectId,
    selectedProject,
  ]);

  const isAssigned = useCallback(
    (projectId, employeeId) => {
      if (
        String(matchesProjectId || "") !==
        String(projectId || "")
      ) {
        return false;
      }

      return matches.some(
        (match) =>
          String(match.id) ===
          String(employeeId) &&
          match.assigned === true
      );
    },
    [matches, matchesProjectId]
  );
  const handleProjectScroll = useCallback(
    async (event) => {
      if (
        search ||
        loadingMore ||
        !hasMore
      ) {
        return;
      }

      const element = event.currentTarget;

      const nearBottom =
        element.scrollTop +
        element.clientHeight >=
        element.scrollHeight - 100;

      if (nearBottom) {
        await loadMoreProjects();
      }
    },
    [
      search,
      loadingMore,
      hasMore,
      loadMoreProjects,
    ]
  );

  const openAddForm = useCallback(() => {
    if (
      saving ||
      clearing ||
      deletingId ||
      assigningEmployeeId ||
      removingEmployeeId
    ) {
      return;
    }

    setEditingProject(null);
    setName("");
    setSkills("");
    setShowForm(true);
  }, [
    saving,
    clearing,
    deletingId,
    assigningEmployeeId,
    removingEmployeeId,
  ]);

  const openEditForm = useCallback(
    (project) => {
      if (
        saving ||
        clearing ||
        deletingId ||
        assigningEmployeeId ||
        removingEmployeeId ||
        !project
      ) {
        return;
      }

      const normalized =
        normalizeProject(project);

      setEditingProject(normalized);
      setName(normalized.name);
      setSkills(
        normalized.skills.join(", ")
      );
      setShowForm(true);
    },
    [
      saving,
      clearing,
      deletingId,
      assigningEmployeeId,
      removingEmployeeId,
    ]
  );

  const closeForm = useCallback(() => {
    if (saving) {
      return;
    }

    setShowForm(false);
    setEditingProject(null);
    setName("");
    setSkills("");
  }, [saving]);

const saveProject = useCallback(
  async (event) => {
    event.preventDefault();

    if (saving) {
      return;
    }

    const cleanName = name.trim();
    const cleanSkills =
      normalizeSkills(skills);

    if (!cleanName) {
      toast.error(
        "Project name is required"
      );
      return;
    }

    if (!cleanSkills.length) {
      toast.error(
        "At least one skill is required"
      );
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: cleanName,
        skills: cleanSkills,
      };

      if (editingProject) {
        const id = String(
          editingProject.id
        );

        const result =
          await updateProject(
            id,
            payload
          );

        if (!result?.success) {
          toast.error(
            result?.message ||
              "Failed to update project"
          );
          return;
        }

        setSelectedProjectId(id);

        toast.success(
          "Project updated successfully"
        );
      } else {
        const result =
          await addProject(payload);

        if (!result?.success) {
          toast.error(
            result?.message ||
              "Failed to add project"
          );
          return;
        }

        const newProject =
          normalizeProject(
            result.project
          );

        setSelectedProjectId(
          newProject.id
        );

        toast.success(
          "Project created successfully"
        );
      }

      setShowForm(false);
      setEditingProject(null);
      setName("");
      setSkills("");
    } finally {
      setSaving(false);
    }
  },
  [
    saving,
    name,
    skills,
    editingProject,
    updateProject,
    addProject,
  ]
);

  const openDeleteModal = useCallback(
    (project) => {
      if (
        deletingId ||
        clearing ||
        saving ||
        assigningEmployeeId ||
        removingEmployeeId ||
        !project
      ) {
        return;
      }

      setDeleteProjectTarget(
        normalizeProject(project)
      );
    },
    [
      deletingId,
      clearing,
      saving,
      assigningEmployeeId,
      removingEmployeeId,
    ]
  );

  const closeDeleteModal = useCallback(() => {
    if (deletingId) {
      return;
    }

    setDeleteProjectTarget(null);
  }, [deletingId]);

  const handleDelete = useCallback(
    async () => {
      if (
        !deleteProjectTarget ||
        deletingId
      ) {
        return;
      }

      const project =
        deleteProjectTarget;

      setDeletingId(project.id);

      try {
        const result =
          await deleteProject(
            project.id
          );

        if (!result?.success) {
          toast.error(
            result?.message ||
            "Failed to delete project"
          );
          return;
        }

        setDeleteProjectTarget(null);

        if (
          String(selectedProjectId) ===
          String(project.id)
        ) {
          const remaining =
            projects.filter(
              (item) =>
                String(item.id) !==
                String(project.id)
            );

          setSelectedProjectId(
            remaining[0]?.id || null
          );
        }

        toast.success(
          result.message ||
          "Project deleted"
        );
      } finally {
        setDeletingId(null);
      }
    },
    [
      deleteProjectTarget,
      deletingId,
      deleteProject,
      selectedProjectId,
      projects,
    ]
  );

  const openClearModal = useCallback(() => {
    if (
      !projects.length ||
      clearing ||
      deletingId ||
      saving ||
      assigningEmployeeId ||
      removingEmployeeId
    ) {
      return;
    }

    setShowClearModal(true);
  }, [
    projects.length,
    clearing,
    deletingId,
    saving,
    assigningEmployeeId,
    removingEmployeeId,
  ]);

  const closeClearModal = useCallback(() => {
    if (clearing) {
      return;
    }

    setShowClearModal(false);
  }, [clearing]);

  const handleClearAll = useCallback(
    async () => {
      if (clearing) {
        return;
      }

      setClearing(true);

      try {
        const result =
          await clearAllProjects();

        if (!result?.success) {
          toast.error(
            result?.message ||
            "Failed to clear projects"
          );
          return;
        }

        setShowClearModal(false);
        setSelectedProjectId(null);

        toast.success(
          result.message ||
          "All projects cleared"
        );
      } finally {
        setClearing(false);
      }
    },
    [
      clearing,
      clearAllProjects,
    ]
  );

const handleAssign = useCallback(
  async (projectId, employeeId) => {
    if (
      assigningEmployeeId ||
      removingEmployeeId
    ) {
      return;
    }

    if (isAssigned(projectId, employeeId)) {
      return;
    }

    setAssigningEmployeeId(String(employeeId));

    try {
      const result = await assignEmployee(
        projectId,
        employeeId
      );

      if (!result?.success) {
        toast.error(
          result?.message ||
            "Failed to assign employee"
        );
        return;
      }

      toast.success(
        result.message ||
          "Employee assigned"
      );
    } finally {
      setAssigningEmployeeId(null);
    }
  },
  [
    assigningEmployeeId,
    removingEmployeeId,
    isAssigned,
    assignEmployee,
  ]
);

const handleRemove = useCallback(
  async (
    projectId,
    employeeId
  ) => {
    if (
      assigningEmployeeId ||
      removingEmployeeId
    ) {
      return;
    }

    setRemovingEmployeeId(
      String(employeeId)
    );

    try {
      const result =
        await removeEmployee(
          projectId,
          employeeId
        );

      if (!result?.success) {
        toast.error(
          result?.message ||
          "Failed to remove employee"
        );
        return;
      }

      toast.success(
        result.message ||
        "Employee removed"
      );
    } finally {
      setRemovingEmployeeId(null);
    }
  },
  [
    assigningEmployeeId,
    removingEmployeeId,
    removeEmployee,
  ]
);

  const handleAssignClick = async (
    projectId,
    employeeId
  ) => {
    if (
      assigningEmployeeId !== null ||
      removingEmployeeId !== null ||
      isAssigned(projectId, employeeId)
    ) {
      return;
    }

    await handleAssign(
      projectId,
      employeeId
    );
  };

  const handleRemoveClick = async (
    projectId,
    employeeId
  ) => {
    if (
      assigningEmployeeId !== null ||
      removingEmployeeId !== null
    ) {
      return;
    }

    await handleRemove(
      projectId,
      employeeId
    );
  };

  return (
    <div className="p-6 lg:p-8">
      <EntityToolbar
        title="Projects"
        description="Create projects and assign employees based on skills."
        onAdd={openAddForm}
        onClear={openClearModal}
        addLabel="Add Project"
        clearLabel="Clear All"
        clearing={clearing}
        disabled={
          saving ||
          Boolean(deletingId) ||
          Boolean(assigningEmployeeId) ||
          Boolean(removingEmployeeId)
        }
        canClear={projects.length > 0}
      />

      <div className="grid h-[650px] grid-cols-1 overflow-hidden rounded-xl border bg-card lg:grid-cols-[360px_1fr]">
        <EntityList
          title="Projects"
          count={projects.length}
          countLabel="projects"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search projects..."
          onAdd={openAddForm}
          addLabel="Add Project"
          loading={loading}
          loadingMore={loadingMore}
          hasMore={hasMore}
          onScroll={handleProjectScroll}
          empty={filteredProjects.length === 0}
          emptyIcon={FolderKanban}
          emptyTitle="No projects found"
          emptyActionLabel="Create your first project"
          onEmptyAction={openAddForm}
          disabled={
            saving ||
            clearing ||
            Boolean(deletingId) ||
            Boolean(assigningEmployeeId) ||
            Boolean(removingEmployeeId)
          }
        >
          <div className="space-y-2">
            {filteredProjects.map((project) => {
              const projectSkills =
                normalizeSkills(
                  project.skills
                );

              const selected =
                String(
                  selectedProjectId
                ) ===
                String(project.id);

              return (
                <div
                  key={project.id}
                  className={`flex items-center rounded-lg border transition ${selected
                    ? "border-primary bg-primary/10"
                    : "hover:bg-muted"
                    }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedProjectId(
                        project.id
                      )
                    }
                    disabled={
                      saving ||
                      Boolean(deletingId) ||
                      Boolean(
                        assigningEmployeeId
                      ) ||
                      Boolean(
                        removingEmployeeId
                      )
                    }
                    className="min-w-0 flex-1 p-4 text-left disabled:cursor-not-allowed"
                  >
                    <h3 className="font-medium">
                      {project.name}
                    </h3>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {projectSkills.length}{" "}
                      {projectSkills.length ===
                        1
                        ? "skill"
                        : "skills"}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {projectSkills.map(
                        (skill, index) => (
                          <span
                            key={`${project.id}-${skill}-${index}`}
                            className="rounded-md bg-primary/10 px-2 py-1 text-[11px] text-primary"
                          >
                            {skill}
                          </span>
                        )
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      openEditForm(project)
                    }
                    disabled={
                      saving ||
                      Boolean(
                        assigningEmployeeId
                      ) ||
                      Boolean(
                        removingEmployeeId
                      )
                    }
                    className="mr-1 rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label={`Edit ${project.name}`}
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      openDeleteModal(project)
                    }
                    disabled={
                      saving ||
                      Boolean(
                        assigningEmployeeId
                      ) ||
                      Boolean(
                        removingEmployeeId
                      )
                    }
                    className="mr-2 rounded-md p-2 text-muted-foreground hover:bg-red-500/10 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label={`Delete ${project.name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        </EntityList>

        <EntityDetail
          empty={!selectedProject}
          emptyIcon={FolderKanban}
          emptyTitle="Select a project"
          emptyDescription="Select a project to see matching employees."
        >
          {selectedProject && (
            <>
              <div className="mb-8 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">
                    {selectedProject.name}
                  </h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    Best matching employees
                    for this project.
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {normalizeSkills(
                      selectedProject.skills
                    ).map(
                      (skill, index) => (
                        <span
                          key={`${selectedProject.id}-${skill}-${index}`}
                          className="rounded-md bg-primary/10 px-2.5 py-1 text-xs text-primary"
                        >
                          {skill}
                        </span>
                      )
                    )}
                  </div>

                  <p className="mt-2 text-xs text-muted-foreground">
                    {
                      normalizeSkills(
                        selectedProject.skills
                      ).length
                    }{" "}
                    required skills
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openEditForm(
                      selectedProject
                    )
                  }
                  disabled={
                    saving ||
                    Boolean(
                      assigningEmployeeId
                    ) ||
                    Boolean(
                      removingEmployeeId
                    )
                  }
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Pencil size={15} />
                  Edit
                </button>
              </div>

              {assignedEmployees.length > 0 && (
                <div className="mb-8">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Check
                        size={18}
                        className="text-green-600"
                      />

                      <h3 className="font-semibold">
                        Assigned Employees
                      </h3>
                    </div>

                    <span className="text-sm text-muted-foreground">
                      {
                        assignedEmployees.length
                      }{" "}
                      assigned
                    </span>
                  </div>

                  <div className="space-y-2">
                    {assignedEmployees.map(
                      (employee) => {
                        const removing =
                          removingEmployeeId ===
                          String(
                            employee.id
                          );

                        return (
                          <div
                            key={employee.id}
                            className="flex items-center justify-between gap-4 rounded-xl border border-green-500/20 bg-green-500/5 p-4"
                          >
                            <div className="min-w-0">
                              <p className="font-medium">
                                {employee.name}
                              </p>

                              <div className="mt-2 flex flex-wrap gap-2">
                                {normalizeSkills(
                                  employee.skills
                                ).map(
                                  (
                                    skill,
                                    index
                                  ) => (
                                    <span
                                      key={`${employee.id}-${skill}-${index}`}
                                      className="rounded-md bg-muted px-2 py-1 text-xs"
                                    >
                                      {skill}
                                    </span>
                                  )
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveClick(
                                  selectedProject.id,
                                  employee.id
                                )
                              }
                              disabled={
                                removingEmployeeId !==
                                null ||
                                assigningEmployeeId !==
                                null
                              }
                              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-sm text-red-600 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {removing ? (
                                <>
                                  <Loader2
                                    size={15}
                                    className="animate-spin"
                                  />
                                  Removing...
                                </>
                              ) : (
                                <>
                                  <UserMinus
                                    size={15}
                                  />
                                  Remove
                                </>
                              )}
                            </button>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-semibold">
                    Best Matches
                  </h3>

                  <span className="text-sm text-muted-foreground">
                    {
                      selectedMatches.length
                    }{" "}
                    matches
                  </span>
                </div>

                {employeesLoading ? (
                  <div className="flex min-h-64 items-center justify-center rounded-xl border text-sm text-muted-foreground">
                    Loading employees...
                  </div>
                ) : selectedMatches.length ===
                  0 ? (
                  <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border text-center">
                    <UserCheck
                      size={26}
                      className="mb-3 text-muted-foreground"
                    />

                    <h3 className="font-medium">
                      No matching employees
                    </h3>

                    <p className="mt-1 text-sm text-muted-foreground">
                      No employees currently
                      match the required
                      skills.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedMatches.map(
                      (employee) => {
                        const assigned =
                          isAssigned(
                            selectedProject.id,
                            employee.id
                          );

                        const assigning =
                          assigningEmployeeId ===
                          String(
                            employee.id
                          );

                        return (
                          <div
                            key={employee.id}
                            className="rounded-xl border p-5"
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <h3 className="font-semibold">
                                  {employee.name}
                                </h3>

                                <p className="mt-1 text-sm text-muted-foreground">
                                  {
                                    employee
                                      .matchedSkills
                                      .length
                                  }{" "}
                                  of{" "}
                                  {
                                    normalizeSkills(
                                      selectedProject.skills
                                    ).length
                                  }{" "}
                                  skills matched
                                </p>
                              </div>

                              <span className="shrink-0 rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
                                {
                                  employee.percentage
                                }
                                %
                              </span>
                            </div>

                            <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-primary transition-all"
                                style={{
                                  width: `${employee.percentage}%`,
                                }}
                              />
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2">
                              {employee.matchedSkills.map(
                                (
                                  skill,
                                  index
                                ) => (
                                  <span
                                    key={`${employee.id}-matched-${skill}-${index}`}
                                    className="rounded-md bg-green-500/10 px-2 py-1 text-xs text-green-600"
                                  >
                                    ✓ {skill}
                                  </span>
                                )
                              )}

                              {employee.missingSkills.map(
                                (
                                  skill,
                                  index
                                ) => (
                                  <span
                                    key={`${employee.id}-missing-${skill}-${index}`}
                                    className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground"
                                  >
                                    Missing:{" "}
                                    {skill}
                                  </span>
                                )
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                handleAssignClick(
                                  selectedProject.id,
                                  employee.id
                                )
                              }
                              disabled={
                                assigned ||
                                assigningEmployeeId !==
                                null ||
                                removingEmployeeId !==
                                null
                              }
                              className={`mt-5 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${assigned
                                ? "cursor-default bg-green-500/10 text-green-600"
                                : assigning
                                  ? "cursor-not-allowed bg-primary/50 text-primary-foreground"
                                  : "bg-primary text-primary-foreground hover:opacity-90"
                                }`}
                            >
                              {assigned ? (
                                <>
                                  <Check
                                    size={15}
                                  />
                                  Assigned
                                </>
                              ) : assigning ? (
                                <>
                                  <Loader2
                                    size={15}
                                    className="animate-spin"
                                  />
                                  Assigning...
                                </>
                              ) : (
                                <>
                                  <UserCheck
                                    size={15}
                                  />
                                  Assign
                                </>
                              )}
                            </button>
                          </div>
                        );
                      }
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </EntityDetail>
      </div>

      <EntityFormModal
        open={showForm}
        editing={editingProject}
        name={name}
        skills={skills}
        setName={setName}
        setSkills={setSkills}
        saving={saving}
        onClose={closeForm}
        onSubmit={saveProject}
        titleAdd="Add Project"
        titleEdit="Edit Project"
        descriptionAdd="Create a project with required skills."
        descriptionEdit="Update project details and skills."
        nameLabel="Project name"
        skillsLabel="Required skills"
        namePlaceholder="Project name"
        skillsPlaceholder="React, Node.js, Docker"
        submitAddText="Create Project"
        submitEditText="Save Changes"
      />

      <ConfirmModal
        open={Boolean(deleteProjectTarget)}
        title="Delete project?"
        description={
          deleteProjectTarget
            ? `Are you sure you want to delete "${deleteProjectTarget.name}"? This action cannot be undone.`
            : ""
        }
        confirmText={
          deletingId
            ? "Deleting..."
            : "Delete"
        }
        cancelText="Cancel"
        loading={Boolean(deletingId)}
        onConfirm={handleDelete}
        onCancel={closeDeleteModal}
        variant="danger"
      />

      <ConfirmModal
        open={showClearModal}
        title="Clear all projects?"
        description={`Are you sure you want to delete all ${projects.length} projects? This action cannot be undone.`}
        confirmText={
          clearing
            ? "Clearing..."
            : "Clear All"
        }
        cancelText="Cancel"
        loading={clearing}
        onConfirm={handleClearAll}
        onCancel={closeClearModal}
        variant="danger"
      />
    </div>
  );
}