"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "react-toastify";

import useProjects from "@/hooks/useProjects";
import useEmployees from "@/hooks/useEmployees";
import ProjectContent from "./ProjectContent";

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

export default function Projects() {
  const {
    projects: projectData = [],
    matches: matchData = [],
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

  const projects = Array.isArray(projectData)
    ? projectData.map(normalizeProject)
    : [];

  const matches = Array.isArray(matchData)
    ? matchData
    : [];

  const [selectedProjectId, setSelectedProjectId] =
    useState(null);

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

  const listRef = useRef(null);

  const selectedProject = useMemo(() => {
    if (!selectedProjectId) return null;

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
    if (!selectedProjectId) return;

    getMatches(selectedProjectId);
  }, [selectedProjectId, getMatches]);

  const filteredProjects = useMemo(() => {
    const value = search
      .trim()
      .toLowerCase();

    if (!value) {
      return projects;
    }

    return projects.filter((project) => {
      const projectSkills =
        normalizeSkills(project.skills);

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

    const requiredSkills =
      normalizeSkills(
        selectedProject.skills
      );

    return matches
      .map((employee) => {
        const employeeSkills =
          normalizeSkills(
            employee?.skills
          );

        const employeeSkillKeys =
          new Set(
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

        const percentage =
          requiredSkills.length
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
        };
      })
      .filter(
        (employee) =>
          employee.percentage > 0
      )
      .sort(
        (a, b) =>
          b.percentage -
          a.percentage
      );
  }, [matches, selectedProject]);

  const assignedEmployees = useMemo(() => {
    if (!selectedProject) {
      return [];
    }

    return employees.filter((employee) =>
      matches.some(
        (match) =>
          String(match?.id) ===
            String(employee.id) &&
          match?.assigned === true
      )
    );
  }, [
    employees,
    matches,
    selectedProject,
  ]);

  const isAssigned = useCallback(
    (employeeId) =>
      matches.some(
        (match) =>
          String(match?.id) ===
            String(employeeId) &&
          match?.assigned === true
      ),
    [matches]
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

      const element =
        event.currentTarget;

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
    setEditingProject(null);
    setName("");
    setSkills("");
    setShowForm(true);
  }, []);

  const openEditForm = useCallback(
    (project) => {
      const normalized =
        normalizeProject(project);

      setEditingProject(normalized);
      setName(normalized.name);
      setSkills(
        normalized.skills.join(", ")
      );
      setShowForm(true);
    },
    []
  );

  const closeForm = useCallback(() => {
    if (saving) return;

    setShowForm(false);
    setEditingProject(null);
    setName("");
    setSkills("");
  }, [saving]);

  const saveProject = useCallback(
    async (event) => {
      event.preventDefault();

      if (saving) return;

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

          await getMatches(id);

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

          await getMatches(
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
      getMatches,
    ]
  );

  const openDeleteModal = useCallback(
    (project) => {
      if (
        deletingId ||
        clearing ||
        saving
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
    ]
  );

  const closeDeleteModal = useCallback(() => {
    if (deletingId) return;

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
      saving
    ) {
      return;
    }

    setShowClearModal(true);
  }, [
    projects.length,
    clearing,
    deletingId,
    saving,
  ]);

  const closeClearModal = useCallback(() => {
    if (clearing) return;

    setShowClearModal(false);
  }, [clearing]);

  const handleClearAll = useCallback(
    async () => {
      if (clearing) return;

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
    async (
      projectId,
      employeeId
    ) => {
      const result =
        await assignEmployee(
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

      await getMatches(projectId);

      toast.success(
        result.message ||
          "Employee assigned"
      );
    },
    [
      assignEmployee,
      getMatches,
    ]
  );

  const handleRemove = useCallback(
    async (
      projectId,
      employeeId
    ) => {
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

      await getMatches(projectId);

      toast.success(
        result.message ||
          "Employee removed"
      );
    },
    [
      removeEmployee,
      getMatches,
    ]
  );

  return (
    <ProjectContent
      projects={projects}
      filteredProjects={
        filteredProjects
      }
      selectedProject={
        selectedProject
      }
      selectedProjectId={
        selectedProjectId
      }
      selectedMatches={
        selectedMatches
      }
      assignedEmployees={
        assignedEmployees
      }
      employeesLoading={
        employeesLoading
      }
      loading={loading}
      loadingMore={loadingMore}
      hasMore={hasMore}
      search={search}
      showForm={showForm}
      editingProject={
        editingProject
      }
      name={name}
      skills={skills}
      saving={saving}
      deletingId={deletingId}
      clearing={clearing}
      deleteProjectTarget={
        deleteProjectTarget
      }
      showClearModal={
        showClearModal
      }
      listRef={listRef}
      setSearch={setSearch}
      setSelectedProjectId={
        setSelectedProjectId
      }
      setName={setName}
      setSkills={setSkills}
      handleProjectScroll={
        handleProjectScroll
      }
      openAddForm={openAddForm}
      openEditForm={openEditForm}
      closeForm={closeForm}
      saveProject={saveProject}
      openDeleteModal={
        openDeleteModal
      }
      closeDeleteModal={
        closeDeleteModal
      }
      handleDelete={handleDelete}
      openClearModal={
        openClearModal
      }
      closeClearModal={
        closeClearModal
      }
      handleClearAll={
        handleClearAll
      }
      handleAssign={handleAssign}
      handleRemove={handleRemove}
      isAssigned={isAssigned}
    />
  );
}