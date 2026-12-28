import React, { useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  FaCloudUploadAlt,
  FaFileAlt,
  FaLock,
  FaClock,
  FaTimes,
  FaFire,
} from "react-icons/fa";
import axiosInstance from "../../config/axiosInstance";

const formatBytes = (bytes) => {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
};

const GuestFileUpload = ({ guestFiles, updateFiles }) => {
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [files, setFiles] = useState([]);
  const [enablePassword, setEnablePassword] = useState(false);
  const [password, setPassword] = useState("");
  const [enableExpiry, setEnableExpiry] = useState(false);
  const [expiryDate, setExpiryDate] = useState("");
  const [maxDownloads, setMaxDownloads] = useState("unlimited");

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  const handleFiles = (fileList) => {
    const incoming = Array.from(fileList);
    const valid = incoming.filter((file) => file.size <= 10 * 1024 * 1024);
    const rejected = incoming.length - valid.length;

    if (rejected > 0) {
      toast.warn(`${rejected} file(s) skipped (max size 10 MB).`);
    }
    if (valid.length > 0) {
      setFiles((prev) => [...prev, ...valid]);
      toast.success(`${valid.length} file(s) added`);
    }
  };

  const handleFileInputChange = (e) => {
    handleFiles(e.target.files);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const totalSize = files.reduce((acc, file) => acc + file.size, 0);

  const handleUpload = async () => {
    if (files.length === 0) {
      toast.error("Please select at least one file.");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    formData.append("hasExpiry", enableExpiry);

    if (enableExpiry && expiryDate) {
      const hours = Math.ceil(
        (new Date(expiryDate) - new Date()) / (1000 * 60 * 60)
      );
      formData.append("expiresAt", hours);
    }

    formData.append("isPassword", enablePassword);
    if (enablePassword && password) {
      formData.append("password", password);
    }

    if (maxDownloads !== "unlimited") {
      formData.append("maxDownloads", maxDownloads);
    }

    try {
      const response = await axiosInstance.post("/files/upload-guest", formData);
      if (
        response.data.message ||
        response.data.message === "Files uploaded successfully!"
      ) {
        toast.success("Files uploaded successfully!");
        const newFiles = response.data.files || [];
        const updatedFiles = [...(guestFiles || []), ...newFiles];
        updateFiles(updatedFiles);
        setFiles([]);
        setPassword("");
        setEnablePassword(false);
        setExpiryDate("");
        setEnableExpiry(false);
        setMaxDownloads("unlimited");
      }
    } catch (err) {
      toast.error(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          err?.message ||
          "Upload failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-6 sm:p-8 shadow-sm">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-color)]">
          Upload &amp; share files
        </h1>
        <p className="mt-1 text-sm text-[var(--secondary-text)]">
          Drop files below to generate an instant share link. No account required.
        </p>
      </div>

      {/* Dropzone */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleBrowseClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleBrowseClick();
          }
        }}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl px-6 py-10 text-center cursor-pointer transition ${
          isDragging
            ? "border-[var(--primary-text)] bg-[var(--primary-soft)]"
            : "border-[var(--border-color)] hover:border-[var(--primary-text)] hover:bg-[var(--hover-bg-color)]"
        }`}
      >
        <FaCloudUploadAlt className="w-9 h-9 text-[var(--primary-text)] mb-3" />
        <p className="text-sm font-medium text-[var(--text-color)]">
          Drag &amp; drop files here, or{" "}
          <span className="text-[var(--primary-text)] underline underline-offset-2">
            browse
          </span>
        </p>
        <p className="mt-1 text-xs text-[var(--secondary-text)]">
          JPG, PNG, WebP, PDF, MP4, MOV, AVI, MKV · Max 10 MB per file
        </p>
        <input
          type="file"
          ref={fileInputRef}
          multiple
          accept=".jpg,.jpeg,.webp,.png,.mp4,.avi,.mov,.mkv,.mk3d,.mks,.mka,.pdf"
          onChange={handleFileInputChange}
          className="hidden"
          aria-label="Select files to upload"
        />
      </div>

      {/* Options */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="border border-[var(--border-color)] rounded-lg p-4 bg-[var(--primary-bg)]">
          <div className="flex items-center justify-between">
            <label
              htmlFor="guest-enable-password"
              className="flex items-center gap-2 text-sm font-medium text-[var(--text-color)] cursor-pointer"
            >
              <FaLock className="w-3.5 h-3.5 text-[var(--secondary-text)]" />
              Password protection
            </label>
            <input
              id="guest-enable-password"
              type="checkbox"
              checked={enablePassword}
              onChange={(e) => setEnablePassword(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary-text)] cursor-pointer"
            />
          </div>
          {enablePassword && (
            <input
              type="password"
              placeholder="Set a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-3 w-full px-3 py-2 text-sm rounded-lg border border-[var(--border-color)] bg-[var(--bg-color)] text-[var(--text-color)] focus:outline-none focus:border-[var(--primary-text)]"
            />
          )}
        </div>

        <div className="border border-[var(--border-color)] rounded-lg p-4 bg-[var(--primary-bg)]">
          <div className="flex items-center justify-between">
            <label
              htmlFor="guest-enable-expiry"
              className="flex items-center gap-2 text-sm font-medium text-[var(--text-color)] cursor-pointer"
            >
              <FaClock className="w-3.5 h-3.5 text-[var(--secondary-text)]" />
              Expiry date
            </label>
            <input
              id="guest-enable-expiry"
              type="checkbox"
              checked={enableExpiry}
              onChange={(e) => setEnableExpiry(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary-text)] cursor-pointer"
            />
          </div>
          {enableExpiry && (
            <input
              type="datetime-local"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="mt-3 w-full px-3 py-2 text-sm rounded-lg border border-[var(--border-color)] bg-[var(--bg-color)] text-[var(--text-color)] focus:outline-none focus:border-[var(--primary-text)]"
            />
          )}
        </div>

        <div className="border border-[var(--border-color)] rounded-lg p-4 bg-[var(--primary-bg)] sm:col-span-2 lg:col-span-1">
          <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-color)]">
            <FaFire className="w-3.5 h-3.5 text-[var(--secondary-text)]" />
            <span>Download limit</span>
          </div>
          <div
            role="group"
            aria-label="Download limit"
            className="mt-3 grid grid-cols-3 gap-1.5"
          >
            {[
              { value: "1", label: "1" },
              { value: "5", label: "5" },
              { value: "unlimited", label: "Unlimited" },
            ].map((option) => {
              const isSelected = maxDownloads === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setMaxDownloads(option.value)}
                  aria-pressed={isSelected}
                  className={`px-2 py-1.5 text-xs font-medium rounded-md border transition ${
                    isSelected
                      ? "bg-[var(--primary-text)] text-white border-[var(--primary-text)]"
                      : "bg-[var(--bg-color)] text-[var(--text-color)] border-[var(--border-color)] hover:border-[var(--primary-text)]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          {maxDownloads === "1" && (
            <p className="mt-2 text-xs text-[var(--secondary-text)]">
              Burn after reading — expires after the first download.
            </p>
          )}
        </div>
      </div>

      {/* Selected files list */}
      {files.length > 0 && (
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between text-xs text-[var(--secondary-text)]">
            <span>
              {files.length} file{files.length !== 1 ? "s" : ""} selected
            </span>
            <span>Total: {formatBytes(totalSize)}</span>
          </div>

          <ul className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-lg overflow-hidden">
            {files.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[var(--bg-color)]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FaFileAlt className="w-4 h-4 shrink-0 text-[var(--secondary-text)]" />
                  <span className="text-sm truncate text-[var(--text-color)]" title={file.name}>
                    {file.name}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-[var(--secondary-text)]">
                    {formatBytes(file.size)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    aria-label={`Remove ${file.name}`}
                    className="p-1 rounded text-[var(--secondary-text)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                  >
                    <FaTimes className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Action */}
      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={handleUpload}
          disabled={loading || files.length === 0}
          className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-[var(--primary-text)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          {loading ? "Uploading..." : "Upload Files"}
        </button>
      </div>
    </section>
  );
};

export default GuestFileUpload;
