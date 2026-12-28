import React, { useEffect, useState } from "react";
import { formatDistanceToNowStrict, differenceInDays } from "date-fns";
import {
  FaWhatsapp,
  FaTelegramPlane,
  FaEnvelope,
  FaDownload,
  FaCopy,
  FaEye,
  FaShareAlt,
  FaTrashAlt,
  FaSearch,
  FaTimes,
} from "react-icons/fa";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";

const formatBytes = (size) => {
  if (size > 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  if (size > 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${size} B`;
};

const shortName = (filename = "") =>
  filename.length > 28 ? `${filename.slice(0, 25)}...` : filename;

const GuestFilePreview = ({ guestFiles, updateFiles }) => {
  const [files, setFiles] = useState(guestFiles || []);
  const [previewFile, setPreviewFile] = useState(null);
  const [shareFile, setShareFile] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setFiles(guestFiles || []);
  }, [guestFiles]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setPreviewFile(null);
        setShareFile(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const buildShareLinks = (shortUrl) => {
    const fullUrl = `${window.location.origin}${shortUrl}`;
    return {
      whatsapp: `https://wa.me/?text=${encodeURIComponent("Download file: " + fullUrl)}`,
      telegram: `https://t.me/share/url?url=${encodeURIComponent(fullUrl)}&text=${encodeURIComponent("Download file")}`,
      email: `mailto:?subject=Shared File&body=${encodeURIComponent("Here is your file: " + fullUrl)}`,
      copy: fullUrl,
      qr: `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(fullUrl)}&size=180x180`,
    };
  };

  const deleteFile = (fileId) => {
    if (!fileId) {
      toast.error("File ID is invalid.");
      return;
    }
    const updatedFiles = files.filter((file) => file.id !== fileId);
    setFiles(updatedFiles);
    if (updateFiles) {
      updateFiles(updatedFiles);
    } else {
      localStorage.setItem("guestFiles", JSON.stringify(updatedFiles));
    }
    toast.success("File removed from list.");
  };

  const downloadQRCode = async (shortUrl) => {
    const qrUrl = buildShareLinks(shortUrl).qr;
    try {
      const response = await fetch(qrUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = "secureshare-qr.png";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      toast.error("Failed to download QR code.");
    }
  };

  const filteredFiles = (files || []).filter((file) => {
    const nameMatch = (file.name || "")
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const typeMatch = filterType ? file.type === filterType : true;
    const daysLeft = differenceInDays(new Date(file.expiresAt), new Date());
    const limitReached =
      file.maxDownloads != null &&
      (file.downloadedContent ?? 0) >= file.maxDownloads;
    const isFileExpired =
      daysLeft <= 0 || file.status === "expired" || limitReached;
    const statusMatch = filterStatus
      ? filterStatus === "expired"
        ? isFileExpired
        : !isFileExpired
      : true;
    return nameMatch && typeMatch && statusMatch;
  });

  const totalPages = Math.ceil(filteredFiles.length / itemsPerPage);
  const paginatedFiles = filteredFiles.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const hasActiveFilters = Boolean(searchTerm || filterType || filterStatus);

  return (
    <section className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
        <h2 className="text-lg font-semibold text-[var(--text-color)]">
          Recent uploads
        </h2>
        <p className="text-xs text-[var(--secondary-text)]">
          {filteredFiles.length} file{filteredFiles.length !== 1 ? "s" : ""}
        </p>
      </div>

      {files && files.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--secondary-text)]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-9 pr-3 py-2 w-full text-sm border border-[var(--border-color)] rounded-lg bg-[var(--primary-bg)] text-[var(--text-color)] focus:outline-none focus:border-[var(--primary-text)]"
              placeholder="Search by file name"
              aria-label="Search files"
            />
          </div>

          <select
            className="px-3 py-2 text-sm border border-[var(--border-color)] rounded-lg bg-[var(--primary-bg)] text-[var(--text-color)] focus:outline-none focus:border-[var(--primary-text)]"
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter by file type"
          >
            <option value="">All types</option>
            {[...new Set(files.map((f) => f.type))].map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            className="px-3 py-2 text-sm border border-[var(--border-color)] rounded-lg bg-[var(--primary-bg)] text-[var(--text-color)] focus:outline-none focus:border-[var(--primary-text)]"
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="">All status</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setFilterType("");
                setFilterStatus("");
                setCurrentPage(1);
              }}
              className="px-3 py-2 text-sm rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--hover-bg-color)] transition"
            >
              Reset
            </button>
          )}
        </div>
      )}

      {!files || files.length === 0 ? (
        <div className="py-10 text-center text-sm text-[var(--secondary-text)] border border-dashed border-[var(--border-color)] rounded-lg">
          No files uploaded yet. Upload a file above to get started.
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="py-8 text-center text-sm text-[var(--secondary-text)]">
          No files match your search.
        </div>
      ) : (
        <>
          <div
            tabIndex={0}
            role="region"
            aria-label="Uploaded guest files"
            className="overflow-x-auto border border-[var(--border-color)] rounded-lg"
          >
            <table className="min-w-full divide-y divide-[var(--border-color)] text-sm">
              <thead className="bg-[var(--primary-bg)] text-[var(--secondary-text)] hidden md:table-header-group">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                    Size
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                    Downloads
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                    Expires
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                    Uploaded
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--border-color)] bg-[var(--bg-card)]">
                {paginatedFiles.map((file) => {
                  const key = file._id || file.id || file.shortUrl;
                  const daysLeft = differenceInDays(
                    new Date(file.expiresAt),
                    new Date()
                  );
                  const limitReached =
                    file.maxDownloads != null &&
                    (file.downloadedContent ?? 0) >= file.maxDownloads;
                  const isExpired =
                    daysLeft <= 0 || file.status === "expired" || limitReached;
                  const downloadsLabel =
                    file.maxDownloads != null
                      ? `${file.downloadedContent ?? 0} / ${file.maxDownloads}`
                      : `${file.downloadedContent ?? 0}`;

                  return (
                    <tr
                      key={key}
                      className="block md:table-row hover:bg-[var(--hover-bg-color)] transition"
                    >
                      <td className="block md:table-cell px-4 py-3">
                        <div className="font-medium text-[var(--text-color)]" title={file.name}>
                          {shortName(file.name)}
                        </div>
                        <div className="text-xs text-[var(--secondary-text)] md:hidden mt-0.5">
                          {formatBytes(file.size)} · {downloadsLabel} downloads ·{" "}
                          <span className={isExpired ? "text-red-500" : "text-emerald-600"}>
                            {limitReached
                              ? "Limit reached"
                              : isExpired
                                ? "Expired"
                                : `${daysLeft}d left`}
                          </span>
                        </div>
                      </td>
                      <td className="hidden md:table-cell px-4 py-3 text-[var(--text-secondary)]">
                        {formatBytes(file.size)}
                      </td>
                      <td className="hidden md:table-cell px-4 py-3 text-[var(--text-secondary)]">
                        {downloadsLabel}
                      </td>
                      <td className="hidden md:table-cell px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            file.status === "active" && !isExpired
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                              : "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400"
                          }`}
                        >
                          {isExpired ? "expired" : file.status}
                        </span>
                      </td>
                      <td className="hidden md:table-cell px-4 py-3 text-[var(--text-secondary)]">
                        {isExpired ? "Expired" : `In ${daysLeft}d`}
                      </td>
                      <td className="hidden md:table-cell px-4 py-3 text-[var(--secondary-text)]">
                        {formatDistanceToNowStrict(new Date(file.createdAt), {
                          addSuffix: true,
                        })}
                      </td>
                      <td className="block md:table-cell px-4 pb-3 md:py-3">
                        <div className="flex md:justify-end items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewFile(file)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[var(--border-color)] text-[var(--text-color)] hover:bg-[var(--primary-bg)] transition"
                          >
                            <FaEye className="w-3 h-3" /> Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => setShareFile(file)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[var(--border-color)] text-[var(--primary-text)] hover:bg-[var(--primary-soft)] transition"
                          >
                            <FaShareAlt className="w-3 h-3" /> Share
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteFile(file.id)}
                            aria-label={`Delete ${file.name}`}
                            className="inline-flex items-center p-1.5 text-xs rounded-md border border-[var(--border-color)] text-[var(--secondary-text)] hover:text-red-500 hover:border-red-300 transition"
                          >
                            <FaTrashAlt className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 text-sm">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 rounded-lg border border-[var(--border-color)] text-[var(--text-color)] hover:bg-[var(--hover-bg-color)] disabled:opacity-40 transition"
              >
                Previous
              </button>
              <span className="text-[var(--secondary-text)]">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 rounded-lg border border-[var(--border-color)] text-[var(--text-color)] hover:bg-[var(--hover-bg-color)] disabled:opacity-40 transition"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      <p className="mt-6 text-center text-sm text-[var(--secondary-text)]">
        Want to keep your files synced across devices?{" "}
        <Link
          to="/login"
          className="font-medium text-[var(--primary-text)] hover:underline"
        >
          Log in
        </Link>{" "}
        or{" "}
        <Link
          to="/signup"
          className="font-medium text-[var(--primary-text)] hover:underline"
        >
          create an account
        </Link>
        .
      </p>

      {/* Preview Modal */}
      {previewFile && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => setPreviewFile(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Preview ${previewFile.name}`}
            className="bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-color)] rounded-xl shadow-lg max-w-2xl w-full p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3 className="text-base font-semibold truncate">
                {previewFile.name}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-md text-[var(--secondary-text)] hover:bg-[var(--hover-bg-color)]"
              >
                <FaTimes />
              </button>
            </div>

            {previewFile.type.startsWith("image/") && (
              <img
                src={previewFile.path}
                alt={previewFile.name}
                className="max-h-[65vh] mx-auto rounded-lg"
              />
            )}
            {previewFile.type.startsWith("video/") && (
              <video controls className="w-full max-h-[65vh] rounded-lg">
                <source src={previewFile.path} type={previewFile.type} />
              </video>
            )}
            {previewFile.type.startsWith("audio/") && (
              <audio controls className="w-full">
                <source src={previewFile.path} type={previewFile.type} />
              </audio>
            )}
            {previewFile.type === "application/pdf" && (
              <iframe
                src={previewFile.path}
                title="PDF Preview"
                className="w-full h-[60vh] rounded-lg border border-[var(--border-color)]"
              />
            )}
          </div>
        </div>
      )}

      {/* Share Modal */}
      {shareFile && (() => {
        const links = buildShareLinks(shareFile.shortUrl);
        return (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
            onClick={() => setShareFile(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Share ${shareFile.name}`}
              className="bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-color)] rounded-xl shadow-lg w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-4 mb-4">
                <h3 className="text-base font-semibold truncate">
                  Share &ldquo;{shareFile.name}&rdquo;
                </h3>
                <button
                  type="button"
                  onClick={() => setShareFile(null)}
                  aria-label="Close share dialog"
                  className="p-1.5 rounded-md text-[var(--secondary-text)] hover:bg-[var(--hover-bg-color)]"
                >
                  <FaTimes />
                </button>
              </div>

              {/* Copy link bar */}
              <div className="flex items-center gap-2 mb-5">
                <input
                  type="text"
                  readOnly
                  value={links.copy}
                  aria-label="Share URL"
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-[var(--border-color)] bg-[var(--primary-bg)] text-[var(--text-color)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(links.copy);
                    toast.success("Link copied!");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[var(--primary-text)] text-white hover:opacity-90 transition"
                >
                  <FaCopy className="w-3 h-3" /> Copy
                </button>
              </div>

              {/* Social links */}
              <div className="grid grid-cols-3 gap-2 mb-5">
                <a
                  href={links.whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-medium border border-[var(--border-color)] rounded-lg hover:bg-[var(--hover-bg-color)] transition"
                >
                  <FaWhatsapp className="text-emerald-500 text-sm" />
                  WhatsApp
                </a>
                <a
                  href={links.telegram}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-medium border border-[var(--border-color)] rounded-lg hover:bg-[var(--hover-bg-color)] transition"
                >
                  <FaTelegramPlane className="text-sky-500 text-sm" />
                  Telegram
                </a>
                <a
                  href={links.email}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-medium border border-[var(--border-color)] rounded-lg hover:bg-[var(--hover-bg-color)] transition"
                >
                  <FaEnvelope className="text-[var(--secondary-text)] text-sm" />
                  Email
                </a>
              </div>

              {/* QR Code */}
              <div className="flex flex-col items-center pt-4 border-t border-[var(--border-color)]">
                <img
                  src={links.qr}
                  alt="Share link QR code"
                  className="w-32 h-32 rounded-lg border border-[var(--border-color)] bg-white p-1"
                />
                <button
                  type="button"
                  onClick={() => downloadQRCode(shareFile.shortUrl)}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary-text)] hover:underline"
                >
                  <FaDownload className="w-3 h-3" /> Download QR code
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
};

export default GuestFilePreview;
