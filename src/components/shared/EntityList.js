"use client";

import { Plus, Search, Loader2 } from "lucide-react";

export default function EntityList({
  title,
  count,
  countLabel,

  search,
  onSearchChange,
  searchPlaceholder = "Search...",

  onAdd,
  addLabel = "Add",

  loading = false,
  loadingMore = false,
  hasMore = false,

  onScroll,

  children,

  empty = false,
  emptyIcon: EmptyIcon,
  emptyTitle = "No items found",
  emptyActionLabel,
  onEmptyAction,

  disabled = false,
}) {
  return (
    <section className="flex min-h-0 flex-col border-b lg:border-b-0 lg:border-r">
      {/* List Header */}
      <div className="flex items-center justify-between border-b p-4">
        <div>
          <h2 className="font-semibold">
            {title}
          </h2>

          {typeof count === "number" && (
            <p className="text-xs text-muted-foreground">
              {count}{" "}
              {countLabel ||
                (count === 1
                  ? "item"
                  : "items")}
            </p>
          )}
        </div>

        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            disabled={disabled}
            aria-label={addLabel}
            title={addLabel}
            className="rounded-lg bg-primary p-2 text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} />
          </button>
        )}
      </div>

      {/* Search */}
      <div className="border-b p-4">
        <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2">
          <Search
            size={16}
            className="shrink-0 text-muted-foreground"
          />

          <input
            value={search}
            onChange={(event) =>
              onSearchChange(event.target.value)
            }
            placeholder={searchPlaceholder}
            disabled={disabled}
            className="w-full bg-transparent text-sm outline-none disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
      </div>

      {/* List */}
      <div
        onScroll={onScroll}
        className="min-h-0 flex-1 overflow-y-auto p-3"
      >
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map(
              (_, index) => (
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
              )
            )}
          </div>
        ) : empty ? (
          <div className="flex min-h-48 flex-col items-center justify-center text-center">
            {EmptyIcon && (
              <EmptyIcon
                size={26}
                className="mb-3 text-muted-foreground"
              />
            )}

            <p className="text-sm font-medium">
              {emptyTitle}
            </p>

            {emptyActionLabel &&
              onEmptyAction && (
                <button
                  type="button"
                  onClick={onEmptyAction}
                  disabled={disabled}
                  className="mt-3 text-sm text-primary hover:underline disabled:opacity-50"
                >
                  {emptyActionLabel}
                </button>
              )}
          </div>
        ) : (
          <>
            {children}

            {loadingMore && (
              <div className="mt-3 flex items-center justify-center py-3">
                <Loader2
                  size={18}
                  className="animate-spin text-muted-foreground"
                />
              </div>
            )}

            {!hasMore && count > 0 && (
              <p className="py-4 text-center text-xs text-muted-foreground">
                All {title.toLowerCase()} loaded
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}