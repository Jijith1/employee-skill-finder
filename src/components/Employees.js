"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Trash2,
  Pencil,
} from "lucide-react";
import { toast } from "react-toastify";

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

export default function Employees() {
  const {
    employees,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMoreEmployees,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    clearAllEmployees,
  } = useEmployees();

  const [selectedEmployeeId, setSelectedEmployeeId] =
    useState(null);

  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);

  const [editingEmployee, setEditingEmployee] =
    useState(null);

  const [name, setName] = useState("");
  const [skills, setSkills] = useState("");

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [clearing, setClearing] = useState(false);

  const [confirmDelete, setConfirmDelete] =
    useState(null);

  const [confirmClearAll, setConfirmClearAll] =
    useState(false);

  const selectedEmployee = useMemo(() => {
    if (!selectedEmployeeId) {
      return null;
    }

    return (
      employees.find(
        (employee) =>
          String(employee.id) ===
          String(selectedEmployeeId)
      ) || null
    );
  }, [employees, selectedEmployeeId]);

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return employees;
    }

    return employees.filter((employee) => {
      const employeeText = [
        employee.name,
        ...normalizeSkills(employee.skills),
      ]
        .join(" ")
        .toLowerCase();

      return employeeText.includes(query);
    });
  }, [employees, search]);

  useEffect(() => {
    if (!selectedEmployeeId && employees.length > 0) {
      setSelectedEmployeeId(employees[0].id);
      return;
    }

    if (
      selectedEmployeeId &&
      !employees.some(
        (employee) =>
          String(employee.id) ===
          String(selectedEmployeeId)
      )
    ) {
      setSelectedEmployeeId(
        employees[0]?.id || null
      );
    }
  }, [employees, selectedEmployeeId]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  const handleScroll = async (event) => {
    if (search.trim()) {
      return;
    }

    const element = event.currentTarget;

    const nearBottom =
      element.scrollTop +
        element.clientHeight >=
      element.scrollHeight - 100;

    if (
      nearBottom &&
      hasMore &&
      !loadingMore &&
      !loading
    ) {
      await loadMoreEmployees();
    }
  };

  const openAddForm = () => {
    if (saving || deletingId || clearing) {
      return;
    }

    setEditingEmployee(null);
    setName("");
    setSkills("");
    setShowForm(true);
  };

  const openEditForm = (employee) => {
    if (saving || deletingId || clearing) {
      return;
    }

    if (!employee) {
      return;
    }

    setEditingEmployee(employee);
    setName(employee.name || "");
    setSkills(
      normalizeSkills(employee.skills).join(", ")
    );
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) {
      return;
    }

    setShowForm(false);
    setEditingEmployee(null);
    setName("");
    setSkills("");
  };

  const saveEmployee = async (event) => {
    event.preventDefault();

    if (saving) {
      return;
    }

    const cleanName = name.trim();
    const cleanSkills = normalizeSkills(skills);

    if (!cleanName) {
      toast.error("Employee name is required");
      return;
    }

    if (!cleanSkills.length) {
      toast.error("At least one skill is required");
      return;
    }

    try {
      setSaving(true);

      const employeeData = {
        name: cleanName,
        skills: cleanSkills,
      };

      if (editingEmployee) {
        const result = await updateEmployee(
          editingEmployee.id,
          employeeData
        );

        if (!result.success) {
          toast.error(result.message);
          return;
        }

        setSelectedEmployeeId(
          result.employee.id
        );

        toast.success("Employee updated");
      } else {
        const result = await addEmployee(
          employeeData
        );

        if (!result.success) {
          toast.error(result.message);
          return;
        }

        setSelectedEmployeeId(
          result.employee.id
        );

        toast.success("Employee added");
      }

      setShowForm(false);
      setEditingEmployee(null);
      setName("");
      setSkills("");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (
      !confirmDelete ||
      deletingId ||
      saving ||
      clearing
    ) {
      return;
    }

    try {
      setDeletingId(confirmDelete.id);

      const result = await deleteEmployee(
        confirmDelete.id
      );

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      if (
        String(selectedEmployeeId) ===
        String(confirmDelete.id)
      ) {
        const currentIndex =
          employees.findIndex(
            (item) =>
              String(item.id) ===
              String(confirmDelete.id)
          );

        const nextEmployee =
          employees[currentIndex + 1] ||
          employees[currentIndex - 1];

        setSelectedEmployeeId(
          nextEmployee?.id || null
        );
      }

      setConfirmDelete(null);

      toast.success(
        `${confirmDelete.name} deleted`
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearAll = async () => {
    if (
      clearing ||
      saving ||
      deletingId ||
      !employees.length
    ) {
      return;
    }

    try {
      setClearing(true);

      const result =
        await clearAllEmployees();

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      setSelectedEmployeeId(null);
      setSearch("");
      setConfirmClearAll(false);

      toast.success(
        result.message ||
          "All employees cleared"
      );
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="p-6 lg:p-8">
      <EntityToolbar
        title="Employees"
        description="Manage employees and their skills."
        onAdd={openAddForm}
        onClear={() => setConfirmClearAll(true)}
        addLabel="Add Employee"
        clearLabel="Clear All"
        clearing={clearing}
        disabled={
          saving ||
          Boolean(deletingId) ||
          loading
        }
        canClear={employees.length > 0}
      />

      <div className="grid h-[650px] grid-cols-1 overflow-hidden rounded-xl border bg-card lg:grid-cols-[360px_1fr]">
        <EntityList
          title="Employees"
          count={employees.length}
          countLabel="employees"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search employees..."
          onAdd={openAddForm}
          addLabel="Add Employee"
          loading={loading}
          loadingMore={loadingMore}
          hasMore={hasMore}
          onScroll={handleScroll}
          empty={filteredEmployees.length === 0}
          emptyIcon={Users}
          emptyTitle={
            search
              ? "No employees found"
              : "No employees yet"
          }
          emptyActionLabel={
            !search
              ? "Add your first employee"
              : undefined
          }
          onEmptyAction={
            !search
              ? openAddForm
              : undefined
          }
          disabled={
            saving ||
            Boolean(deletingId) ||
            clearing
          }
        >
          <div className="space-y-2">
            {filteredEmployees.map((employee) => {
              const employeeSkills =
                normalizeSkills(
                  employee.skills
                );

              const isSelected =
                String(selectedEmployeeId) ===
                String(employee.id);

              const isDeleting =
                String(deletingId) ===
                String(employee.id);

              return (
                <div
                  key={employee.id}
                  className={`flex items-center justify-between rounded-lg border p-4 transition ${
                    isSelected
                      ? "border-primary bg-primary/10"
                      : "hover:bg-muted"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedEmployeeId(
                        employee.id
                      )
                    }
                    disabled={
                      saving ||
                      Boolean(deletingId) ||
                      clearing
                    }
                    className="min-w-0 flex-1 text-left disabled:cursor-not-allowed"
                  >
                    <h3 className="truncate font-medium">
                      {employee.name}
                    </h3>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {employeeSkills.length}{" "}
                      {employeeSkills.length === 1
                        ? "skill"
                        : "skills"}
                    </p>
                  </button>

                  <div className="ml-3 flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        openEditForm(employee)
                      }
                      disabled={
                        saving ||
                        Boolean(deletingId) ||
                        clearing
                      }
                      className="rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label={`Edit ${employee.name}`}
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete(employee)
                      }
                      disabled={
                        saving ||
                        Boolean(deletingId) ||
                        clearing
                      }
                      className="rounded-md p-1.5 text-muted-foreground transition hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label={`Delete ${employee.name}`}
                    >
                      <Trash2
                        size={15}
                        className={
                          isDeleting
                            ? "animate-pulse"
                            : ""
                        }
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </EntityList>

        <EntityDetail
          empty={!selectedEmployee}
          emptyIcon={Users}
          emptyTitle="No employee selected"
        >
          {selectedEmployee && (
            <>
              <div className="mb-8 flex items-start justify-between gap-4">
                <div>
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Users size={26} />
                  </div>

                  <h2 className="text-2xl font-semibold">
                    {selectedEmployee.name}
                  </h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    Employee profile and technical
                    skills
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openEditForm(
                      selectedEmployee
                    )
                  }
                  disabled={
                    saving ||
                    Boolean(deletingId) ||
                    clearing
                  }
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-sm transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Pencil size={15} />
                  Edit
                </button>
              </div>

              <div className="rounded-xl border p-5">
                <div className="mb-4">
                  <h3 className="font-semibold">
                    Skills
                  </h3>

                  <p className="text-sm text-muted-foreground">
                    {
                      normalizeSkills(
                        selectedEmployee.skills
                      ).length
                    }{" "}
                    {normalizeSkills(
                      selectedEmployee.skills
                    ).length === 1
                      ? "skill"
                      : "skills"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {normalizeSkills(
                    selectedEmployee.skills
                  ).map((skill, index) => (
                    <span
                      key={`${selectedEmployee.id}-${skill.toLowerCase()}-${index}`}
                      className="rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}
        </EntityDetail>
      </div>

      <EntityFormModal
        open={showForm}
        editing={editingEmployee}
        name={name}
        skills={skills}
        setName={setName}
        setSkills={setSkills}
        saving={saving}
        onClose={closeForm}
        onSubmit={saveEmployee}
        titleAdd="Add Employee"
        titleEdit="Edit Employee"
        descriptionAdd="Add an employee with at least one skill."
        descriptionEdit="Update employee name and skills."
        nameLabel="Employee name"
        skillsLabel="Skills"
        namePlaceholder="Employee name"
        skillsPlaceholder="React, Node.js, Docker"
        submitAddText="Add Employee"
        submitEditText="Save Changes"
      />

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="Delete employee?"
        message={`Are you sure you want to delete ${
          confirmDelete?.name ||
          "this employee"
        }? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        loading={Boolean(deletingId)}
        onCancel={() => {
          if (!deletingId) {
            setConfirmDelete(null);
          }
        }}
        onConfirm={handleDelete}
      />

      <ConfirmModal
        open={confirmClearAll}
        title="Clear all employees?"
        message="Are you sure you want to delete all employees? This action cannot be undone."
        confirmText="Clear All"
        cancelText="Cancel"
        loading={clearing}
        onCancel={() => {
          if (!clearing) {
            setConfirmClearAll(false);
          }
        }}
        onConfirm={handleClearAll}
      />
    </div>
  );
}