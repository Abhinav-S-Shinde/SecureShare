import React, { useState } from "react";
import Header from "./Header";
import Sidebar from "./SideBar";
import StatsGrid from "./StatesGrid";
import UserProfile from "./UserProfile";
import UploadPage from "./FileUpload/UploadPage";
import FileShow from "./FileShow";
import Logout from "./Logout";

const Dashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("home");

  return (
    <div className="min-h-screen flex bg-[var(--primary-bg)] text-[var(--text-color)]">
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        setActiveTab={setActiveTab}
        activeTab={activeTab}
      />
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="flex flex-col flex-1 min-w-0">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <main className="flex-1 w-full max-w-screen-xl mx-auto px-4 sm:px-6 pt-24 pb-12">
          {activeTab === "upload" && <UploadPage />}
          {activeTab === "files" && <FileShow />}
          {activeTab === "settings" && <UserProfile />}
          {activeTab === "logout" && <Logout />}
          {activeTab === "home" && (
            <div className="space-y-6">
              <StatsGrid setActiveTab={setActiveTab} />
              <FileShow />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
