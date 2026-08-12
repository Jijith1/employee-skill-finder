"use client";

import { useState } from "react";
import {
  Plus,
  Search,
  FolderKanban,
  X,
  Trash2,
  UserCheck,
  Check,
  Pencil,
  UserMinus,
  Loader2,
} from "lucide-react";

import ProjectModals from "./ProjectModals";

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

const Skeleton = ({ count = 6 }) => (
  <div className="space-y-2">
    {Array.from({ length: count }).map((_, index) => (
      <div
        key={index}
        className="animate-pulse rounded-lg border p-4"
      >
        <div className="h-4 w-32 rounded bg-muted" />

        <div className="mt-3 flex gap-2">
          <div className="h-5 w-14 rounded bg-muted" />
          <div className="h-5 w-20 rounded bg-muted" />
          <div className="h-5 w-16 rounded bg-muted" />
        </div>
      </div>
    ))}
  </div>
);

export default function ProjectContent({
  projects,
  filteredProjects,
  selectedProject,
  selectedProjectId,
  selectedMatches,
  assignedEmployees,
  employeesLoading,
  loading,
  loadingMore,
  hasMore,
  search,
  showForm,
  editingProject,
  name,
  skills,
  saving,
  deletingId,
  clearing,
  deleteProjectTarget,
  showClearModal,
  listRef,
  setSearch,
  setSelectedProjectId,
  setName,
  setSkills,
  handleProjectScroll,
  openAddForm,
  openEditForm,
  closeForm,
  saveProject,
  openDeleteModal,
  closeDeleteModal,
  handleDelete,
  openClearModal,
  closeClearModal,
  handleClearAll,
  handleAssign,
  handleRemove,
  isAssigned,
}) {
  const [assigningEmployeeId, setAssigningEmployeeId] =
    useState(null);

  const [removingEmployeeId, setRemovingEmployeeId] =
    useState(null);

  const handleAssignClick = async (
    projectId,
    employeeId
  ) => {
    if (
      assigningEmployeeId !== null ||
      removingEmployeeId !== null ||
      isAssigned(employeeId)
    ) {
      return;
    }

    try {
      setAssigningEmployeeId(employeeId);

      await handleAssign(
        projectId,
        employeeId
      );
    } finally {
      setAssigningEmployeeId(null);
    }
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

    try {
      setRemovingEmployeeId(employeeId);

      await handleRemove(
        projectId,
        employeeId
      );
    } finally {
      setRemovingEmployeeId(null);
    }
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Projects
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Create projects and assign employees based on skills.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openClearModal}
            disabled={
              !projects.length ||
              clearing ||
              saving ||
              Boolean(deletingId)
            }
            className="rounded-lg border px-3 py-2.5 text-sm font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            {clearing ? "Clearing..." : "Clear All"}
          </button>

          <button
            type="button"
            onClick={openAddForm}
            disabled={
              saving ||
              clearing ||
              Boolean(deletingId)
            }
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={17} />
            Add Project
          </button>
        </div>
      </div>

      <div className="grid h-[650px] grid-cols-1 overflow-hidden rounded-xl border bg-card lg:grid-cols-[360px_1fr]">
        <section className="flex min-h-0 flex-col border-b lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between border-b p-4">
            <div>
              <h2 className="font-semibold">Projects</h2>

              <p className="text-xs text-muted-foreground">
                {projects.length} projects
              </p>
            </div>

            <button
              type="button"
              onClick={openAddForm}
              className="rounded-lg bg-primary p-2 text-primary-foreground hover:opacity-90"
            >
              <Plus size={18} />
            </button>
          </div>

          <div className="border-b p-4">
            <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2">
              <Search
                size={16}
                className="text-muted-foreground"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search projects..."
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          <div
            ref={listRef}
            onScroll={handleProjectScroll}
            className="min-h-0 flex-1 overflow-y-auto p-3"
          >
            {loading ? (
              <Skeleton />
            ) : filteredProjects.length === 0 ? (
              <div className="flex min-h-48 flex-col items-center justify-center text-center">
                <FolderKanban
                  size={22}
                  className="mb-3 text-muted-foreground"
                />

                <p className="text-sm font-medium">
                  No projects found
                </p>

                <button
                  type="button"
                  onClick={openAddForm}
                  className="mt-3 text-sm text-primary hover:underline"
                >
                  Create your first project
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {filteredProjects.map((project) => {
                    const projectSkills =
                      normalizeSkills(
                        project.skills
                      );

                    const selected =
                      String(selectedProjectId) ===
                      String(project.id);

                    return (
                      <div
                        key={project.id}
                        className={`flex items-center rounded-lg border transition ${
                          selected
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
                          className="min-w-0 flex-1 p-4 text-left"
                        >
                          <h3 className="font-medium">
                            {project.name}
                          </h3>

                          <p className="mt-1 text-xs text-muted-foreground">
                            {projectSkills.length} skills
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
                            assigningEmployeeId !== null ||
                            removingEmployeeId !== null
                          }
                          className="mr-1 rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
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
                            assigningEmployeeId !== null ||
                            removingEmployeeId !== null
                          }
                          className="mr-2 rounded-md p-2 text-muted-foreground hover:bg-red-500/10 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {loadingMore && (
                  <div className="mt-3">
                    <Skeleton count={2} />
                  </div>
                )}

                {!hasMore && projects.length > 0 && (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    All projects loaded
                  </p>
                )}
              </>
            )}
          </div>
        </section>

        <section className="min-h-0 overflow-y-auto p-6">
          {!selectedProject ? (
            <div className="flex min-h-[500px] flex-col items-center justify-center text-center">
              <FolderKanban
                size={32}
                className="mb-4 text-muted-foreground"
              />

              <h2 className="text-lg font-semibold">
                Select a project
              </h2>

              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Select a project to see matching employees.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-8 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">
                    {selectedProject.name}
                  </h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    Best matching employees for this project.
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {normalizeSkills(
                      selectedProject.skills
                    ).map((skill, index) => (
                      <span
                        key={`${selectedProject.id}-${skill}-${index}`}
                        className="rounded-md bg-primary/10 px-2.5 py-1 text-xs text-primary"
                      >
                        {skill}
                      </span>
                    ))}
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
                    openEditForm(selectedProject)
                  }
                  disabled={
                    saving ||
                    assigningEmployeeId !== null ||
                    removingEmployeeId !== null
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
                      {assignedEmployees.length} assigned
                    </span>
                  </div>

                  <div className="space-y-2">
                    {assignedEmployees.map((employee) => {
                      const removing =
                        removingEmployeeId ===
                        employee.id;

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
                                (skill, index) => (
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
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-semibold">
                    Best Matches
                  </h3>

                  <span className="text-sm text-muted-foreground">
                    {selectedMatches.length} matches
                  </span>
                </div>

                {employeesLoading ? (
                  <div className="flex min-h-64 items-center justify-center rounded-xl border text-sm text-muted-foreground">
                    Loading employees...
                  </div>
                ) : selectedMatches.length === 0 ? (
                  <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border text-center">
                    <UserCheck
                      size={26}
                      className="mb-3 text-muted-foreground"
                    />

                    <h3 className="font-medium">
                      No matching employees
                    </h3>

                    <p className="mt-1 text-sm text-muted-foreground">
                      No employees currently match the
                      required skills.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedMatches.map((employee) => {
                      const assigned =
                        isAssigned(
                          employee.id
                        );

                      const assigning =
                        assigningEmployeeId ===
                        employee.id;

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
                              {employee.percentage}%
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
                              (skill, index) => (
                                <span
                                  key={`${employee.id}-matched-${skill}-${index}`}
                                  className="rounded-md bg-green-500/10 px-2 py-1 text-xs text-green-600"
                                >
                                  ✓ {skill}
                                </span>
                              )
                            )}

                            {employee.missingSkills.map(
                              (skill, index) => (
                                <span
                                  key={`${employee.id}-missing-${skill}-${index}`}
                                  className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground"
                                >
                                  Missing: {skill}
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
                            className={`mt-5 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                              assigned
                                ? "cursor-default bg-green-500/10 text-green-600"
                                : assigning
                                  ? "cursor-not-allowed bg-primary/50 text-primary-foreground"
                                  : "bg-primary text-primary-foreground hover:opacity-90"
                            }`}
                          >
                            {assigned ? (
                              <>
                                <Check size={15} />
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
                                <UserCheck size={15} />
                                Assign
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              closeForm();
            }
          }}
        >
          <div
            className="w-full max-w-md rounded-xl border bg-card p-6 shadow-xl"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">
                  {editingProject
                    ? "Edit Project"
                    : "Add Project"}
                </h2>

                <p className="text-sm text-muted-foreground">
                  {editingProject
                    ? "Update project details and skills."
                    : "Create a project with required skills."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg p-2 hover:bg-muted disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={saveProject}
              className="space-y-4"
            >
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Project name
                </label>

                <input
                  value={name}
                  onChange={(event) =>
                    setName(
                      event.target.value
                    )
                  }
                  disabled={saving}
                  placeholder="Project name"
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Required skills
                </label>

                <input
                  value={skills}
                  onChange={(event) =>
                    setSkills(
                      event.target.value
                    )
                  }
                  disabled={saving}
                  placeholder="React, Node.js, Docker"
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-50"
                />

                <p className="mt-1.5 text-xs text-muted-foreground">
                  Separate skills with commas. At least
                  one skill is required.
                </p>

                {normalizeSkills(skills)
                  .length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {normalizeSkills(
                      skills
                    ).map(
                      (skill, index) => (
                        <span
                          key={`${skill}-${index}`}
                          className="rounded-md bg-primary/10 px-2 py-1 text-xs text-primary"
                        >
                          {skill}
                        </span>
                      )
                    )}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving && (
                  <Loader2
                    size={16}
                    className="animate-spin"
                  />
                )}

                {editingProject
                  ? saving
                    ? "Saving..."
                    : "Save Changes"
                  : saving
                    ? "Creating..."
                    : "Create Project"}
              </button>
            </form>
          </div>
        </div>
      )}

      <ProjectModals
        showDeleteModal={Boolean(
          deleteProjectTarget
        )}
        deleteProjectTarget={
          deleteProjectTarget
        }
        deleting={Boolean(deletingId)}
        onDelete={handleDelete}
        onCancelDelete={closeDeleteModal}
        showClearModal={showClearModal}
        projectsCount={projects.length}
        clearing={clearing}
        onClear={handleClearAll}
        onCancelClear={closeClearModal}
      />
    </div>
  );
}