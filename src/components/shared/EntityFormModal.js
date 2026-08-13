"use client";

import { Loader2, X } from "lucide-react";

export default function EntityFormModal({
  open,
  editing,
  name,
  skills,
  setName,
  setSkills,
  saving,
  onClose,
  onSubmit,

  titleAdd,
  titleEdit,
  descriptionAdd,
  descriptionEdit,

  nameLabel,
  skillsLabel,

  namePlaceholder = "Name",
  skillsPlaceholder = "React, Node.js, Docker",

  submitAddText = "Add",
  submitEditText = "Save Changes",
}) {
  if (!open) {
    return null;
  }

  const title = editing ? titleEdit : titleAdd;
  const description = editing
    ? descriptionEdit
    : descriptionAdd;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"

    >
      <div
        className="w-full max-w-md rounded-xl border bg-card p-6 shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">
              {title}
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium">
              {nameLabel}
            </label>

            <input
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
              disabled={saving}
              autoFocus
              placeholder={namePlaceholder}
              className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              {skillsLabel}
            </label>

            <input
              value={skills}
              onChange={(event) =>
                setSkills(event.target.value)
              }
              disabled={saving}
              placeholder={skillsPlaceholder}
              className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary disabled:cursor-not-allowed disabled:opacity-60"
            />

            <p className="mt-1.5 text-xs text-muted-foreground">
              Separate skills with commas. At least one skill is required.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving && (
              <Loader2
                size={16}
                className="animate-spin"
              />
            )}

            {editing
              ? saving
                ? "Saving..."
                : submitEditText
              : saving
                ? "Adding..."
                : submitAddText}
          </button>
        </form>
      </div>
    </div>
  );
}