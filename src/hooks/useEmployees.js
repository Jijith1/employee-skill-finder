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

const normalizeEmployee = (employee) => ({
  id: employee?.id || "",
  name: String(employee?.name || "").trim(),
  skills: normalizeSkills(employee?.skills),
});

const getErrorMessage = (error, fallback) => {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

export default function useEmployees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");

  const getEmployees = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const { data } = await api.get(
        "/employees?limit=10&offset=0"
      );

      if (!data?.success) {
        throw new Error(
          data?.message || "Failed to fetch employees"
        );
      }

      const loadedEmployees = (data.employees || [])
        .map(normalizeEmployee)
        .filter((employee) => employee.id);

      setEmployees(loadedEmployees);
      setHasMore(
        data.hasMore === true
      );
    } catch (error) {
      setError(
        getErrorMessage(
          error,
          "Failed to fetch employees"
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMoreEmployees = useCallback(async () => {
    if (loading || loadingMore || !hasMore) {
      return;
    }

    try {
      setLoadingMore(true);
      setError("");

      const offset = employees.length;

      const { data } = await api.get(
        `/employees?limit=10&offset=${offset}`
      );

      if (!data?.success) {
        throw new Error(
          data?.message ||
            "Failed to load more employees"
        );
      }

      const newEmployees = (data.employees || [])
        .map(normalizeEmployee)
        .filter((employee) => employee.id);

      setEmployees((prev) => {
        const existingIds = new Set(
          prev.map((employee) => employee.id)
        );

        const uniqueEmployees =
          newEmployees.filter(
            (employee) =>
              !existingIds.has(employee.id)
          );

        return [
          ...prev,
          ...uniqueEmployees,
        ];
      });

      setHasMore(
        data.hasMore === true
      );
    } catch (error) {
      setError(
        getErrorMessage(
          error,
          "Failed to load more employees"
        )
      );
    } finally {
      setLoadingMore(false);
    }
  }, [
    employees.length,
    hasMore,
    loading,
    loadingMore,
  ]);

  const addEmployee = useCallback(
    async (employee) => {
      try {
        setError("");

        const name = String(
          employee?.name || ""
        ).trim();

        const skills = normalizeSkills(
          employee?.skills
        );

        if (!name) {
          const message =
            "Employee name is required";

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
          "/employees",
          {
            name,
            skills,
          }
        );

        if (
          !data?.success ||
          !data?.employee
        ) {
          throw new Error(
            data?.message ||
              "Failed to add employee"
          );
        }

        const newEmployee =
          normalizeEmployee(data.employee);

        setEmployees((prev) => {
          const withoutDuplicate =
            prev.filter(
              (item) =>
                item.id !== newEmployee.id
            );

          return [
            newEmployee,
            ...withoutDuplicate,
          ];
        });

        setHasMore(true);

        return {
          success: true,
          employee: newEmployee,
        };
      } catch (error) {
        const message = getErrorMessage(
          error,
          "Failed to add employee"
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

const updateEmployee = useCallback(
  async (id, employee) => {
    try {
      setError("");

      const employeeId = String(id || "").trim();
      const name = String(
        employee?.name || ""
      ).trim();

      const skills = normalizeSkills(
        employee?.skills
      );

      if (!employeeId) {
        const message =
          "Employee ID is required";

        setError(message);

        return {
          success: false,
          message,
        };
      }

      if (!name) {
        const message =
          "Employee name is required";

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
        `/employees/${employeeId}`,
        {
          name,
          skills,
        }
      );

      if (!data?.success) {
        throw new Error(
          data?.message ||
            "Failed to update employee"
        );
      }

      const updatedEmployee = {
        id: employeeId,
        name,
        skills: [...skills],
      };

      setEmployees((prev) =>
        prev.map((item) =>
          String(item.id) === employeeId
            ? updatedEmployee
            : item
        )
      );

      return {
        success: true,
        employee: updatedEmployee,
      };
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Failed to update employee"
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

  const deleteEmployee = useCallback(
    async (id) => {
      try {
        setError("");

        if (!id) {
          const message =
            "Employee ID is required";

          setError(message);

          return {
            success: false,
            message,
          };
        }

        const { data } = await api.delete(
          `/employees/${id}`
        );

        if (!data?.success) {
          throw new Error(
            data?.message ||
              "Failed to delete employee"
          );
        }

        setEmployees((prev) =>
          prev.filter(
            (employee) =>
              employee.id !== id
          )
        );

        return {
          success: true,
          message:
            data.message ||
            "Employee deleted",
        };
      } catch (error) {
        const message = getErrorMessage(
          error,
          "Failed to delete employee"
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

  const clearAllEmployees = useCallback(
    async () => {
      try {
        setError("");

        const { data } = await api.delete(
          "/employees"
        );

        if (!data?.success) {
          throw new Error(
            data?.message ||
              "Failed to clear employees"
          );
        }

        setEmployees([]);
        setHasMore(false);

        return {
          success: true,
          message:
            data.message ||
            "All employees cleared",
        };
      } catch (error) {
        const message = getErrorMessage(
          error,
          "Failed to clear employees"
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
    getEmployees();
  }, [getEmployees]);

  return {
    employees,
    loading,
    loadingMore,
    hasMore,
    error,
    getEmployees,
    loadMoreEmployees,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    clearAllEmployees,
  };
}