"use client";

export default function EntityDetail({
  children,
  empty = false,
  emptyIcon: EmptyIcon,
  emptyTitle = "Select an item",
  emptyDescription,
}) {
  return (
    <section className="min-h-0 overflow-y-auto p-6">
      {empty ? (
        <div className="flex min-h-[500px] flex-col items-center justify-center text-center">
          {EmptyIcon && (
            <EmptyIcon
              size={32}
              className="mb-4 text-muted-foreground"
            />
          )}

          <h2 className="text-lg font-semibold">
            {emptyTitle}
          </h2>

          {emptyDescription && (
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {emptyDescription}
            </p>
          )}
        </div>
      ) : (
        children
      )}
    </section>
  );
}