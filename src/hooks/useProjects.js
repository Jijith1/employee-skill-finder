"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/axios";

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
  id: String(project?.id || ""),
  name: String(project?.name || "").trim(),
  skills: normalizeSkills(project?.skills),
});

const normalizeMatch = (match) => ({
  ...match,
  id: String(match?.id || ""),
  assigned: match?.assigned === true,
  skills: normalizeSkills(match?.skills),
  matchedSkills: normalizeSkills(match?.matchedSkills),
  missingSkills: normalizeSkills(match?.missingSkills),
  percentage: Number(match?.percentage) || 0,
});

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

export default function useProjects() {
  const [projects, setProjects] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");

  const getProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const { data } = await api.get(
        "/projects?limit=10&offset=0"
      );

      if (!data?.success) {
        throw new Error(
          data?.message ||
            "Failed to fetch projects"
        );
      }

      const loadedProjects = (data.projects || [])
        .map(normalizeProject)
        .filter((project) => project.id);

      setProjects(loadedProjects);
      setHasMore(data.hasMore === true);
    } catch (error) {
      setError(
        getErrorMessage(
          error,
          "Failed to fetch projects"
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMoreProjects = useCallback(async () => {
    if (
      loading ||
      loadingMore ||
      !hasMore
    ) {
      return;
    }

    try {
      setLoadingMore(true);
      setError("");

      const offset = projects.length;

      const { data } = await api.get(
        `/projects?limit=10&offset=${offset}`
      );

      if (!data?.success) {
        throw new Error(
          data?.message ||
            "Failed to load more projects"
        );
      }

      const newProjects = (data.projects || [])
        .map(normalizeProject)
        .filter((project) => project.id);

      setProjects((prev) => {
        const existingIds = new Set(
          prev.map((project) =>
            String(project.id)
          )
        );

        const uniqueProjects =
          newProjects.filter(
            (project) =>
              !existingIds.has(
                String(project.id)
              )
          );

        return [
          ...prev,
          ...uniqueProjects,
        ];
      });

      setHasMore(data.hasMore === true);
    } catch (error) {
      setError(
        getErrorMessage(
          error,
          "Failed to load more projects"
        )
      );
    } finally {
      setLoadingMore(false);
    }
  }, [
    projects.length,
    loading,
    loadingMore,
    hasMore,
  ]);

  const addProject = useCallback(
    async (project) => {
      try {
        setError("");

        const name = String(
          project?.name || ""
        ).trim();

        const skills = normalizeSkills(
          project?.skills
        );

        if (!name) {
          const message =
            "Project name is required";

          setError(message);

          return {
            success: false,
            message,
          };
        }

        if (!skills.length) {
          const message =
            "At least one skill is required";

          setError(message);

          return {
            success: false,
            message,
          };
        }

        const { data } = await api.post(
          "/projects",
          {
            name,
            skills,
          }
        );

        if (
          !data?.success ||
          !data?.project
        ) {
          throw new Error(
            data?.message ||
              "Failed to add project"
          );
        }

        const newProject =
          normalizeProject(data.project);

        setProjects((prev) => {
          const withoutDuplicate =
            prev.filter(
              (item) =>
                String(item.id) !==
                String(newProject.id)
            );

          return [
            newProject,
            ...withoutDuplicate,
          ];
        });

        setHasMore(true);

        return {
          success: true,
          project: newProject,
        };
      } catch (error) {
        const message =
          getErrorMessage(
            error,
            "Failed to add project"
          );

        setError(message);

        return {
          success: false,
          message,
        };
      }
    },
    []
  );

  const updateProject = useCallback(
    async (id, project) => {
      try {
        setError("");

        const projectId = String(
          id || ""
        ).trim();

        const name = String(
          project?.name || ""
        ).trim();

        const skills = normalizeSkills(
          project?.skills
        );

        if (!projectId) {
          const message =
            "Project ID is required";

          setError(message);

          return {
            success: false,
            message,
          };
        }

        if (!name) {
          const message =
            "Project name is required";

          setError(message);

          return {
            success: false,
            message,
          };
        }

        if (!skills.length) {
          const message =
            "At least one skill is required";

          setError(message);

          return {
            success: false,
            message,
          };
        }

        const { data } = await api.put(
          `/projects/${projectId}`,
          {
            name,
            skills,
          }
        );

        if (
          !data?.success ||
          !data?.project
        ) {
          throw new Error(
            data?.message ||
              "Failed to update project"
          );
        }

        const updatedProject =
          normalizeProject(data.project);

        setProjects((prev) =>
          prev.map((item) =>
            String(item.id) === projectId
              ? updatedProject
              : item
          )
        );

        return {
          success: true,
          project: updatedProject,
        };
      } catch (error) {
        const message =
          getErrorMessage(
            error,
            "Failed to update project"
          );

        setError(message);

        return {
          success: false,
          message,
        };
      }
    },
    []
  );

  const deleteProject = useCallback(
    async (id) => {
      try {
        setError("");

        const projectId = String(
          id || ""
        ).trim();

        if (!projectId) {
          const message =
            "Project ID is required";

          setError(message);

          return {
            success: false,
            message,
          };
        }

        const { data } = await api.delete(
          `/projects/${projectId}`
        );

        if (!data?.success) {
          throw new Error(
            data?.message ||
              "Failed to delete project"
          );
        }

        setProjects((prev) =>
          prev.filter(
            (project) =>
              String(project.id) !==
              projectId
          )
        );

        setMatches([]);

        return {
          success: true,
          message:
            data.message ||
            "Project deleted",
        };
      } catch (error) {
        const message =
          getErrorMessage(
            error,
            "Failed to delete project"
          );

        setError(message);

        return {
          success: false,
          message,
        };
      }
    },
    []
  );

  const clearAllProjects = useCallback(
    async () => {
      try {
        setError("");

        const { data } = await api.delete(
          "/projects"
        );

        if (!data?.success) {
          throw new Error(
            data?.message ||
              "Failed to clear projects"
          );
        }

        setProjects([]);
        setMatches([]);
        setHasMore(false);

        return {
          success: true,
          message:
            data.message ||
            "All projects cleared",
        };
      } catch (error) {
        const message =
          getErrorMessage(
            error,
            "Failed to clear projects"
          );

        setError(message);

        return {
          success: false,
          message,
        };
      }
    },
    []
  );

  const getMatches = useCallback(
    async (id) => {
      try {
        setError("");

        const projectId = String(
          id || ""
        ).trim();

        if (!projectId) {
          const message =
            "Project ID is required";

          setError(message);
          setMatches([]);

          return {
            success: false,
            message,
            matches: [],
          };
        }

        const { data } = await api.get(
          `/projects/${projectId}/matches`
        );

        if (!data?.success) {
          throw new Error(
            data?.message ||
              "Failed to find matches"
          );
        }

        const loadedMatches =
          Array.isArray(data.matches)
            ? data.matches.map(
                normalizeMatch
              )
            : [];

        setMatches(loadedMatches);

        return {
          success: true,
          matches: loadedMatches,
        };
      } catch (error) {
        const message =
          getErrorMessage(
            error,
            "Failed to find matches"
          );

        setError(message);
        setMatches([]);

        return {
          success: false,
          message,
          matches: [],
        };
      }
    },
    []
  );

  const assignEmployee = useCallback(
    async (
      projectId,
      employeeId
    ) => {
      try {
        setError("");

        const normalizedProjectId =
          String(projectId || "").trim();

        const normalizedEmployeeId =
          String(employeeId || "").trim();

        if (!normalizedProjectId) {
          const message =
            "Project ID is required";

          setError(message);

          return {
            success: false,
            message,
          };
        }

        if (!normalizedEmployeeId) {
          const message =
            "Employee ID is required";

          setError(message);

          return {
            success: false,
            message,
          };
        }

        const { data } = await api.post(
          `/projects/${normalizedProjectId}/assign`,
          {
            employeeId:
              normalizedEmployeeId,
          }
        );

        if (!data?.success) {
          throw new Error(
            data?.message ||
              "Failed to assign employee"
          );
        }

        const matchResult =
          await getMatches(
            normalizedProjectId
          );

        return {
          success: true,
          message:
            data.message ||
            "Employee assigned",
          employee: data.employee,
          project: data.project,
          matches:
            matchResult.matches || [],
        };
      } catch (error) {
        const message =
          getErrorMessage(
            error,
            "Failed to assign employee"
          );

        setError(message);

        return {
          success: false,
          message,
        };
      }
    },
    [getMatches]
  );

  const removeEmployee = useCallback(
    async (
      projectId,
      employeeId
    ) => {
      try {
        setError("");

        const normalizedProjectId =
          String(projectId || "").trim();

        const normalizedEmployeeId =
          String(employeeId || "").trim();

        if (!normalizedProjectId) {
          const message =
            "Project ID is required";

          setError(message);

          return {
            success: false,
            message,
          };
        }

        if (!normalizedEmployeeId) {
          const message =
            "Employee ID is required";

          setError(message);

          return {
            success: false,
            message,
          };
        }

        const { data } = await api.delete(
          `/projects/${normalizedProjectId}/assign`,
          {
            data: {
              employeeId:
                normalizedEmployeeId,
            },
          }
        );

        if (!data?.success) {
          throw new Error(
            data?.message ||
              "Failed to remove employee"
          );
        }

        const matchResult =
          await getMatches(
            normalizedProjectId
          );

        return {
          success: true,
          message:
            data.message ||
            "Employee removed",
          matches:
            matchResult.matches || [],
        };
      } catch (error) {
        const message =
          getErrorMessage(
            error,
            "Failed to remove employee"
          );

        setError(message);

        return {
          success: false,
          message,
        };
      }
    },
    [getMatches]
  );

  useEffect(() => {
    getProjects();
  }, [getProjects]);

  return {
    projects,
    matches,
    loading,
    loadingMore,
    hasMore,
    error,

    getProjects,
    loadMoreProjects,

    addProject,
    updateProject,
    deleteProject,
    clearAllProjects,

    getMatches,
    assignEmployee,
    removeEmployee,
  };
}