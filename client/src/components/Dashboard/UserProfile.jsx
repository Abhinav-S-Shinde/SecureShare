import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { deleteUser, updateUser } from "../../redux/slice/auth/authThunk";

const UserProfile = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [newUsername, setNewUsername] = useState(user?.username || "");

  const handleUpdate = (e) => {
    e?.preventDefault();
    dispatch(updateUser({ userId: user._id, username: newUsername }));
    setEditModalOpen(false);
  };

  const handleDelete = () => {
    dispatch(deleteUser(user._id));
    setDeleteModalOpen(false);
  };

  const initials = (user?.fullname || "U").charAt(0).toUpperCase();

  return (
    <section className="max-w-2xl bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-6 sm:p-8 shadow-sm">
      <h1 className="text-xl font-bold text-[var(--text-color)] mb-6">
        Profile &amp; Settings
      </h1>

      <div className="flex items-center gap-4 pb-6 border-b border-[var(--border-color)]">
        <div
          aria-hidden="true"
          className="w-14 h-14 rounded-full bg-[var(--primary-soft)] text-[var(--primary-text)] flex items-center justify-center text-xl font-bold shrink-0"
        >
          {initials}
        </div>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-[var(--text-color)] truncate">
            {user?.fullname}
          </h2>
          <p className="text-sm text-[var(--secondary-text)] truncate">
            @{user?.username} · {user?.email}
          </p>
        </div>
      </div>

      <dl className="py-6 space-y-3 text-sm border-b border-[var(--border-color)]">
        <div className="flex justify-between gap-4">
          <dt className="text-[var(--secondary-text)]">Full name</dt>
          <dd className="text-[var(--text-color)] font-medium">{user?.fullname}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-[var(--secondary-text)]">Username</dt>
          <dd className="text-[var(--text-color)] font-medium">@{user?.username}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-[var(--secondary-text)]">Email</dt>
          <dd className="text-[var(--text-color)] font-medium">{user?.email}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-[var(--secondary-text)]">User ID</dt>
          <dd className="text-[var(--secondary-text)] font-mono text-xs truncate">
            {user?._id || user?.id}
          </dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={() => {
            setNewUsername(user?.username || "");
            setEditModalOpen(true);
          }}
          className="px-4 py-2.5 text-sm font-semibold rounded-lg bg-[var(--primary-text)] text-white hover:opacity-90 transition"
        >
          Edit username
        </button>
        <button
          type="button"
          onClick={() => setDeleteModalOpen(true)}
          className="px-4 py-2.5 text-sm font-semibold rounded-lg border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
        >
          Delete account
        </button>
      </div>

      {/* Edit Modal */}
      {editModalOpen && (
        <div
          className="fixed inset-0 bg-black/50 flex justify-center items-center p-4 z-50"
          onClick={() => setEditModalOpen(false)}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Update username"
            onSubmit={handleUpdate}
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-color)] p-6 rounded-xl shadow-lg w-full max-w-sm space-y-4"
          >
            <h3 className="text-base font-semibold">Update username</h3>
            <input
              type="text"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border-color)] rounded-lg bg-[var(--primary-bg)] text-[var(--text-color)] focus:outline-none focus:border-[var(--primary-text)]"
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="px-4 py-2 text-sm rounded-lg border border-[var(--border-color)] hover:bg-[var(--hover-bg-color)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium bg-[var(--primary-text)] text-white rounded-lg hover:opacity-90"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Modal */}
      {deleteModalOpen && (
        <div
          className="fixed inset-0 bg-black/50 flex justify-center items-center p-4 z-50"
          onClick={() => setDeleteModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm account deletion"
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-color)] p-6 rounded-xl shadow-lg w-full max-w-sm space-y-4"
          >
            <h3 className="text-base font-semibold">Delete account?</h3>
            <p className="text-sm text-[var(--secondary-text)]">
              This action cannot be undone. Your account and settings will be removed.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 text-sm rounded-lg border border-[var(--border-color)] hover:bg-[var(--hover-bg-color)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default UserProfile;
