import React from "react";
import {
  FaHome,
  FaCloudUploadAlt,
  FaFolderOpen,
  FaCog,
  FaSignOutAlt,
} from "react-icons/fa";

const Sidebar = ({ sidebarOpen, setSidebarOpen, setActiveTab, activeTab }) => {
  const handleTabClick = (tab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  const tabs = [
    { name: "Overview", icon: FaHome, id: "home" },
    { name: "Upload Files", icon: FaCloudUploadAlt, id: "upload" },
    { name: "My Files", icon: FaFolderOpen, id: "files" },
    { name: "Profile & Settings", icon: FaCog, id: "settings" },
  ];

  return (
    <aside
      className={`fixed inset-y-0 left-0 transform ${
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      } transition-transform duration-200 ease-in-out w-60 z-40 md:translate-x-0 md:static bg-[var(--bg-color)] text-[var(--text-color)] border-r border-[var(--border-color)] flex flex-col pt-20`}
    >
      <nav aria-label="Dashboard navigation" className="flex-1 px-3 py-5 space-y-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabClick(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-left w-full transition ${
                isActive
                  ? "bg-[var(--primary-soft)] text-[var(--primary-text)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--hover-bg-color)] hover:text-[var(--text-color)]"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[var(--border-color)]">
        <button
          type="button"
          onClick={() => handleTabClick("logout")}
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-left w-full text-[var(--text-secondary)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
        >
          <FaSignOutAlt className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
