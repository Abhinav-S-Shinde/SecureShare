import React from "react";
import { FaCloudUploadAlt } from "react-icons/fa";

const WelcomeSection = ({ user, onUploadClick }) => {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "Good morning";
    if (hour >= 12 && hour < 17) return "Good afternoon";
    if (hour >= 17 && hour < 21) return "Good evening";
    return "Good night";
  };

  return (
    <section className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-color)]">
          {getGreeting()}, {user?.fullname || "there"}
        </h1>
        <p className="mt-1 text-sm text-[var(--secondary-text)]">
          {user?.email}
        </p>
      </div>

      {onUploadClick && (
        <button
          type="button"
          onClick={onUploadClick}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[var(--primary-text)] text-white hover:opacity-90 transition shrink-0"
        >
          <FaCloudUploadAlt className="w-4 h-4" />
          Upload files
        </button>
      )}
    </section>
  );
};

export default WelcomeSection;
