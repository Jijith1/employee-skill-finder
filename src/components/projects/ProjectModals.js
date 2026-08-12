"use client";

import ConfirmModal from "@/components/shared/ConfirmModal";

export default function ProjectModals({
  showDeleteModal,
  deleteProjectTarget,
  deleting,
  onDelete,
  onCancelDelete,
  showClearModal,
  projectsCount,
  clearing,
  onClear,
  onCancelClear,
}) {
  return (
    <>
      <ConfirmModal
        open={showDeleteModal}
        title="Delete project?"
        description={
          deleteProjectTarget
            ? `Are you sure you want to delete "${deleteProjectTarget.name}"? This action cannot be undone.`
            : ""
        }
        confirmText={
          deleting ? "Deleting..." : "Delete"
        }
        cancelText="Cancel"
        loading={deleting}
        onConfirm={onDelete}
        onCancel={onCancelDelete}
        variant="danger"
      />

      <ConfirmModal
        open={showClearModal}
        title="Clear all projects?"
        description={`Are you sure you want to delete all ${projectsCount} projects? This action cannot be undone.`}
        confirmText={
          clearing ? "Clearing..." : "Clear All"
        }
        cancelText="Cancel"
        loading={clearing}
        onConfirm={onClear}
        onCancel={onCancelClear}
        variant="danger"
      />
    </>
  );
}