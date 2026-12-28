import React from "react";
import { FaGithub, FaLinkedin, FaEnvelope } from "react-icons/fa";

function Footer() {
  return (
    <footer className="w-full border-t border-[var(--border-color)] bg-[var(--bg-color)] text-[var(--text-secondary)]">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
        <p>
          <span className="font-semibold text-[var(--text-color)]">SecureShare</span>{" "}
          — Simple &amp; secure file sharing
        </p>

        <div className="flex items-center gap-4">
          <a
            href="https://www.linkedin.com/in/prince-kumar-788673253/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="hover:text-[var(--primary-text)] transition"
          >
            <FaLinkedin className="w-4 h-4" />
          </a>
          <a
            href="https://github.com/princeInScripts"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="hover:text-[var(--primary-text)] transition"
          >
            <FaGithub className="w-4 h-4" />
          </a>
          <a
            href="mailto:pk8917912@example.com"
            aria-label="Email"
            className="hover:text-[var(--primary-text)] transition"
          >
            <FaEnvelope className="w-4 h-4" />
          </a>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
