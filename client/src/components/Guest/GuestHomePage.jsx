import { useEffect, useState } from "react";
import Header from "../HeaderComp";
import Footer from "../Footer";
import GuestFilePreview from "./GuestFilePreview";
import GuestFileUpload from "./GuestFileUpload";

const GuestHomePage = () => {
  const [files, setFiles] = useState([]);

  useEffect(() => {
    const storedFiles = JSON.parse(localStorage.getItem("guestFiles")) || [];
    setFiles(storedFiles);
  }, []);

  const updateFiles = (newFiles) => {
    setFiles(newFiles);
    localStorage.setItem("guestFiles", JSON.stringify(newFiles));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--primary-bg)] text-[var(--text-color)]">
      <Header />
      <main className="flex-1 w-full max-w-screen-lg mx-auto px-4 sm:px-6 pt-24 pb-12 space-y-8">
        <GuestFileUpload guestFiles={files} updateFiles={updateFiles} />
        <GuestFilePreview guestFiles={files} updateFiles={updateFiles} />
      </main>
      <Footer />
    </div>
  );
};

export default GuestHomePage;
