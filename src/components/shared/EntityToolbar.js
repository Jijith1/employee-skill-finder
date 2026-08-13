"use client";

import { Plus, Trash2, Loader2 } from "lucide-react";

export default function EntityToolbar({
  title,
  description,

  onAdd,
  onClear,

  addLabel = "Add",
  clearLabel = "Clear All",

  adding = false,
  clearing = false,

  disabled = false,
  canClear = true,
}) {
  const isDisabled = disabled || adding || clearing;

  return (
    <div className="mb-8 flex items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {title}
        </h1>

        {description && (
          <p className="mt-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2">
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            disabled={isDisabled || !canClear}
            className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400"
          >
            {clearing ? (
              <Loader2
                size={17}
                className="animate-spin"
              />
            ) : (
              <Trash2 size={17} />
            )}

            {clearing
              ? "Clearing..."
              : clearLabel}
          </button>
        )}

        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            disabled={isDisabled}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {adding ? (
              <Loader2
                size={17}
                className="animate-spin"
              />
            ) : (
              <Plus size={17} />
            )}

            {adding
              ? "Adding..."
              : addLabel}
          </button>
        )}
      </div>
    </div>
  );
}