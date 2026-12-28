import { Link } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa";
import Header from "../../HeaderComp";
import Footer from "../../Footer";
import GuestDownload from "./GuestDownload";

const GuestHome = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--primary-bg)] text-[var(--text-color)]">
      <Header />
      <main className="flex-1 w-full max-w-screen-lg mx-auto px-4 sm:px-6 pt-24 pb-12">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-[var(--secondary-text)] hover:text-[var(--primary-text)] mb-5 transition"
        >
          <FaArrowLeft className="w-3 h-3" /> Back to upload
        </Link>
        <GuestDownload />
      </main>
      <Footer />
    </div>
  );
};

export default GuestHome;
