import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { FaPalette } from "react-icons/fa";

const colorMap = {
  pink: "bg-pink-500",
  blue: "bg-blue-500",
  green: "bg-green-500",
  red: "bg-red-500",
  purple: "bg-purple-500",
};

const Header = ({ sidebarOpen, setSidebarOpen }) => {
  const { user } = useSelector((state) => state.auth);
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);
  const [mode, setModeState] = useState("light");
  const [theme, setThemeState] = useState("pink");

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "pink";
    const savedMode = localStorage.getItem("mode") || "light";
    setThemeState(savedTheme);
    setModeState(savedMode);
    document.body.setAttribute("data-theme", savedTheme);
    document.body.setAttribute("data-mode", savedMode);
  }, []);

  const setTheme = (newTheme) => {
    document.body.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
    setThemeState(newTheme);
  };

  const setMode = (newMode) => {
    document.body.setAttribute("data-mode", newMode);
    localStorage.setItem("mode", newMode);
    setModeState(newMode);
  };

  return (
    <header className="w-full flex items-center justify-between px-6 py-3.5 border-b shadow-sm fixed top-0 left-0 z-50 bg-[var(--bg-color)]/95 backdrop-blur-md text-[var(--text-color)]">
      {/* Hamburger for Mobile */}
      <button
        className="focus:outline-none md:hidden"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle sidebar"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          {sidebarOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
      </button>

      {/* Branding */}
      <div className="hidden sm:flex flex-col">
        <Link to="/" className="flex items-center">
          <span className="text-2xl font-extrabold tracking-tight text-[var(--primary-text)]">SecureShare</span>
        </Link>
        <span className="text-xs text-[var(--secondary-text)]">Simple &amp; Secure File Sharing</span>
      </div>

      {/* Theme and User */}
      <div className="flex items-center space-x-4">
        {/* Dark/Light Toggle */}
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={mode === "dark"}
            onChange={() => setMode(mode === "light" ? "dark" : "light")}
            className="sr-only peer"
          />
          <div className={`w-11 h-6 bg-gray-300 peer-checked:bg-[var(--primary-text)] rounded-full relative transition`}>
            <div
              className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                mode === "dark" ? "translate-x-5" : ""
              }`}
            ></div>
          </div>
        </label>

        {/* Theme Dropdown */}
        <div className="relative">
          <button
            onClick={() => setThemeDropdownOpen(!themeDropdownOpen)}
            aria-label="Theme settings"
            className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition focus:outline-none"
          >
            <FaPalette className="w-4 h-4 text-[var(--primary-text)]" />
          </button>
          {themeDropdownOpen && (
            <div className="absolute right-0 mt-2 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg shadow-lg p-3 z-50 min-w-[150px]">
              <div className="flex space-x-2 mb-2">
                {Object.keys(colorMap).map((color) => (
                  <button
                    key={color}
                    onClick={() => setTheme(color)}
                    className={`w-5 h-5 rounded-full ${colorMap[color]}`}
                    aria-label={`${color} theme`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Info */}
        <div className="flex items-center space-x-2 cursor-pointer" tabIndex={0} role="button">
          <div className="w-9 h-9 rounded-full bg-[var(--primary-text)] flex items-center justify-center text-white font-bold">
            {user?.fullname?.charAt(0).toUpperCase() || "U"}
          </div>
          <div className="hidden md:block">
            <h3 className="text-sm font-medium">{user?.fullname || "User"}</h3>
            <p className="text-xs text-gray-500">{user?.email || "user@example.com"}</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
