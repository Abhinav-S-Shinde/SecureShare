import React, { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getUser } from "../../redux/slice/auth/authThunk";
import WelcomeSection from "./WelcomeSection";

const StatsGrid = ({ setActiveTab }) => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const hasFetched = useRef(false);

  useEffect(() => {
    if (user && (user.id || user._id) && !hasFetched.current) {
      dispatch(getUser(user.id || user._id));
      hasFetched.current = true;
    }
  }, [user, dispatch]);

  const cards = [
    {
      title: "Total Uploads",
      value: user?.totalUploads ?? 0,
    },
    {
      title: "Total Downloads",
      value: user?.totalDownloads ?? 0,
    },
    {
      title: "Images",
      value: user?.imageCount ?? 0,
    },
    {
      title: "Videos",
      value: user?.videoCount ?? 0,
    },
    {
      title: "Documents",
      value: user?.documentCount ?? 0,
    },
    {
      title: "Last Login",
      value: user?.lastLogin
        ? new Date(user.lastLogin).toLocaleDateString()
        : "N/A",
    },
  ];

  return (
    <div className="space-y-6">
      <WelcomeSection
        user={user}
        onUploadClick={setActiveTab ? () => setActiveTab("upload") : undefined}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {cards.map((card) => (
          <div
            key={card.title}
            className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-4 shadow-sm"
          >
            <p className="text-xs font-medium text-[var(--secondary-text)]">
              {card.title}
            </p>
            <p className="mt-1.5 text-xl font-bold text-[var(--text-color)] truncate">
              {card.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatsGrid;
