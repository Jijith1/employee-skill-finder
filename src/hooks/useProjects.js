"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";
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
  id: String(match?.id || ""),
  name: String(match?.name || "").trim(),
  skills: normalizeSkills(match?.skills),
  matchedSkills: normalizeSkills(
    match?.matchedSkills
  ),
  missingSkills: normalizeSkills(
    match?.missingSkills
  ),
  matchPercentage:
    Number(match?.matchPercentage) || 0,
  assigned: match?.assigned === true,
});

const getError = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

export default function useProjects() {
  const [projects, setProjects] = useState([]);
  const [matches, setMatches] = useState([]);
  const [matchesProjectId, setMatchesProjectId] =
    useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] =
    useState(false);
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

      const loaded = Array.isArray(data.projects)
        ? data.projects
            .map(normalizeProject)
            .filter((project) => project.id)
        : [];

      setProjects(loaded);
      setHasMore(data.hasMore === true);
    } catch (error) {
      setError(
        getError(
          error,
          "Failed to fetch projects"
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMoreProjects = useCallback(async () => {
    if (loadingMore || !hasMore) return;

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

      const incoming = Array.isArray(
        data.projects
      )
        ? data.projects
            .map(normalizeProject)
            .filter((project) => project.id)
        : [];

      setProjects((current) => {
        const map = new Map();

        current.forEach((project) => {
          map.set(
            String(project.id),
            project
          );
        });

        incoming.forEach((project) => {
          map.set(
            String(project.id),
            project
          );
        });

        return Array.from(map.values());
      });

      setHasMore(data.hasMore === true);
    } catch (error) {
      setError(
        getError(
          error,
          "Failed to load more projects"
        )
      );
    } finally {
      setLoadingMore(false);
    }
  }, [
    projects.length,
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
        return {
          success: false,
          message: "Project name is required",
        };
      }

      if (!skills.length) {
        return {
          success: false,
          message:
            "At least one skill is required",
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
        normalizeProject({
          ...data.project,
          name,
          skills,
        });

      setProjects((current) => [
        newProject,
        ...current.filter(
          (item) =>
            String(item.id) !==
            String(newProject.id)
        ),
      ]);

      return {
        success: true,
        project: newProject,
      };
    } catch (error) {
      const message = getError(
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
        return {
          success: false,
          message:
            "Project ID is required",
        };
      }

      if (!name) {
        return {
          success: false,
          message:
            "Project name is required",
        };
      }

      if (!skills.length) {
        return {
          success: false,
          message:
            "At least one skill is required",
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
        normalizeProject({
          ...data.project,
          id: projectId,
          name,
          skills,
        });

      setProjects((current) =>
        current.map((item) =>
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
      const message = getError(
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
        return {
          success: false,
          message:
            "Project ID is required",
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

      setProjects((current) =>
        current.filter(
          (project) =>
            String(project.id) !==
            projectId
        )
      );

      setMatches([]);
      setMatchesProjectId("");

      return {
        success: true,
        message:
          data.message ||
          "Project deleted",
      };
    } catch (error) {
      const message = getError(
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
      setMatchesProjectId("");
      setHasMore(false);

      return {
        success: true,
        message:
          data.message ||
          "All projects cleared",
      };
    } catch (error) {
      const message = getError(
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
    async (projectId) => {
      try {
        setError("");

        const cleanId = String(
          projectId || ""
        ).trim();

        if (!cleanId) {
          setMatches([]);
          setMatchesProjectId("");

          return {
            success: false,
            message:
              "Project ID is required",
            matches: [],
          };
        }

        setMatches([]);
        setMatchesProjectId(cleanId);

        const { data } = await api.get(
          `/projects/${cleanId}/matches`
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

        setMatchesProjectId(cleanId);
        setMatches(loadedMatches);

        return {
          success: true,
          projectId: cleanId,
          matches: loadedMatches,
        };
      } catch (error) {
        setError(
          getError(
            error,
            "Failed to find matches"
          )
        );

        setMatches([]);
        setMatchesProjectId("");

        return {
          success: false,
          message: getError(
            error,
            "Failed to find matches"
          ),
          matches: [],
        };
      }
    },
    []
  );

const assignEmployee = useCallback(
  async (projectId, employeeId) => {
    try {
      setError("");

      const cleanProjectId = String(projectId || "").trim();
      const cleanEmployeeId = String(employeeId || "").trim();

      if (!cleanProjectId || !cleanEmployeeId) {
        return {
          success: false,
          message: "Project and employee are required",
        };
      }

      const { data } = await api.post(
        `/projects/${cleanProjectId}/assign`,
        {
          employeeId: cleanEmployeeId,
        }
      );

      if (!data?.success) {
        throw new Error(
          data?.message || "Failed to assign employee"
        );
      }

      setMatches((current) =>
        current.map((employee) =>
          String(employee.id) === cleanEmployeeId
            ? {
                ...employee,
                assigned: true,
              }
            : employee
        )
      );

      return {
        success: true,
        message: data.message || "Employee assigned",
        employee: data.employee,
        project: data.project,
      };
    } catch (error) {
      const message = getError(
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
  []
);

const removeEmployee = useCallback(
  async (projectId, employeeId) => {
    try {
      setError("");

      const cleanProjectId =
        String(projectId || "").trim();

      const cleanEmployeeId =
        String(employeeId || "").trim();

      if (
        !cleanProjectId ||
        !cleanEmployeeId
      ) {
        return {
          success: false,
          message:
            "Project and employee are required",
        };
      }

      const { data } = await api.delete(
        `/projects/${cleanProjectId}/assign`,
        {
          data: {
            employeeId:
              cleanEmployeeId,
          },
        }
      );

      if (!data?.success) {
        throw new Error(
          data?.message ||
            "Failed to remove employee"
        );
      }

      setMatches((current) =>
        current.map((employee) =>
          String(employee.id) ===
          cleanEmployeeId
            ? {
                ...employee,
                assigned: false,
              }
            : employee
        )
      );

      return {
        success: true,
        message:
          data.message ||
          "Employee removed",
      };
    } catch (error) {
      const message = getError(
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
  []
);

  useEffect(() => {
    getProjects();
  }, [getProjects]);

  return {
    projects,
    matches,
    matchesProjectId,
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