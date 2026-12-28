import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaLock, FaDownload, FaFire } from "react-icons/fa";

const GuestDownload = () => {
  const { shortCode } = useParams();
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [isProtected, setIsProtected] = useState(false);
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const fetchFile = async () => {
      try {
        const res = await fetch(`http://localhost:6600/api/files/g/${shortCode}`, {
          signal: controller.signal,
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => null);
          throw new Error(errData?.error || "File not found or expired.");
        }

        const data = await res.json();
        setFile(data);
        setIsProtected(data.isPasswordProtected);
        setIsLoading(false);

        if (data.isPasswordProtected) {
          toast.info("This file is password protected.");
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
          setIsLoading(false);
        }
      }
    };

    fetchFile();
    return () => controller.abort();
  }, [shortCode]);

  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = file.downloadUrl;
    link.setAttribute("download", file.name);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const verifyFile = async (e) => {
    e?.preventDefault();
    if (!password) {
      toast.warn("Please enter a password.");
      return;
    }

    try {
      const res = await fetch(
        `http://localhost:6600/api/files/verifyGuestFilePassword`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ shortCode, password }),
        }
      );

      const result = await res.json();
      if (result.success) {
        toast.success("Password verified!");
        setFile((prev) => ({
          ...prev,
          downloadUrl: result.downloadUrl || prev?.downloadUrl,
          path: result.path || prev?.path,
          downloadedContent: result.downloadedContent ?? prev?.downloadedContent,
          maxDownloads: result.maxDownloads ?? prev?.maxDownloads,
          status: result.status || prev?.status,
        }));
        setIsVerified(true);
      } else {
        toast.error(result.error || "Incorrect password. Try again.");
      }
    } catch (err) {
      toast.error("Something went wrong. Please try again.");
    }
  };

  if (error) {
    return (
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-8 text-center text-sm text-red-500">
        {error}
      </div>
    );
  }

  if (isLoading || !file) {
    return (
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-8 text-center text-sm text-[var(--secondary-text)]">
        Loading file details...
      </div>
    );
  }

  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Preview */}
      <div className="lg:col-span-2 flex flex-col gap-4">
        <h1 className="text-xl font-semibold text-[var(--text-color)] break-words">
          {file.name}
        </h1>

        {isProtected && !isVerified ? (
          <div className="flex flex-col items-center justify-center border border-dashed border-[var(--border-color)] rounded-xl p-10 bg-[var(--primary-bg)] text-center">
            <div className="w-12 h-12 rounded-full bg-[var(--primary-soft)] text-[var(--primary-text)] flex items-center justify-center mb-3">
              <FaLock className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-[var(--text-color)]">
              Password protected file
            </p>
            <p className="mt-1 text-xs text-[var(--secondary-text)]">
              Enter the password to preview and download this file.
            </p>
          </div>
        ) : (
          <div className="border border-[var(--border-color)] rounded-xl overflow-hidden bg-[var(--primary-bg)] p-2">
            {file.type.startsWith("image/") && (
              <img
                src={file.path}
                alt={file.name}
                className="max-h-[60vh] mx-auto rounded-lg"
              />
            )}
            {file.type.startsWith("video/") && (
              <video controls className="w-full max-h-[60vh] rounded-lg">
                <source src={file.path} type={file.type} />
              </video>
            )}
            {file.type.startsWith("audio/") && (
              <audio controls className="w-full">
                <source src={file.path} type={file.type} />
              </audio>
            )}
            {file.type === "application/pdf" && (
              <iframe
                src={file.path}
                title="PDF Preview"
                className="w-full h-[60vh] rounded-lg"
              />
            )}
          </div>
        )}
      </div>

      {/* Details & Action */}
      <aside className="flex flex-col gap-4 border-t lg:border-t-0 lg:border-l border-[var(--border-color)] pt-6 lg:pt-0 lg:pl-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--secondary-text)]">
          File details
        </h2>

        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--secondary-text)]">Uploaded by</dt>
            <dd className="text-[var(--text-color)] font-medium text-right">
              {file.uploadedBy || "Guest"}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--secondary-text)]">Date</dt>
            <dd className="text-[var(--text-color)] font-medium">
              {new Date(file.createdAt).toLocaleDateString()}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--secondary-text)]">Size</dt>
            <dd className="text-[var(--text-color)] font-medium">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--secondary-text)]">Type</dt>
            <dd className="text-[var(--text-color)] font-medium truncate">
              {file.type}
            </dd>
          </div>
          {file.maxDownloads != null && (
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--secondary-text)]">Downloads</dt>
              <dd className="text-[var(--text-color)] font-medium">
                {file.downloadedContent ?? 0} / {file.maxDownloads}
              </dd>
            </div>
          )}
        </dl>

        {file.maxDownloads != null &&
          (file.downloadedContent ?? 0) >= file.maxDownloads && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-300">
              <FaFire className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>
                This link has reached its download limit and is now expired.
                Save the file before closing this page.
              </span>
            </div>
          )}

        {isProtected && !isVerified && file.maxDownloads === 1 && (
          <div className="flex items-start gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--primary-bg)] p-3 text-xs text-[var(--secondary-text)]">
            <FaFire className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-500" />
            <span>One-time link — expires right after this download.</span>
          </div>
        )}

        {isProtected && !isVerified ? (
          <form onSubmit={verifyFile} className="mt-2 flex flex-col gap-3">
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border-color)] rounded-lg bg-[var(--primary-bg)] text-[var(--text-color)] focus:outline-none focus:border-[var(--primary-text)]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[var(--primary-text)] text-white hover:opacity-90 transition"
            >
              <FaLock className="w-3.5 h-3.5" /> Verify &amp; Unlock
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={handleDownload}
            className="mt-2 inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[var(--primary-text)] text-white hover:opacity-90 transition"
          >
            <FaDownload className="w-3.5 h-3.5" /> Download file
          </button>
        )}
      </aside>
    </div>
  );
};

export default GuestDownload;
