import { useState, useEffect, useRef } from "react";
import SidePanel from "./SidePanel";
import { MdLightMode, MdDarkMode } from "react-icons/md";
import { FaRegUserCircle } from "react-icons/fa";
import { IoMdMenu } from "react-icons/io";
import gsap from "gsap";

function Header({ darkMode, setDarkMode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const panelRef = useRef(null);

  const openPanel = () => {
    setMenuOpen(true);
  };

  const closePanel = () => {
    setMenuOpen(false);
  };

  // Toggle theme when darkMode changes
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  // GSAP animation for sliding panel
  useEffect(() => {
    if (menuOpen && panelRef.current) {
      gsap.fromTo(
        panelRef.current,
        { x: "100%" },
        { x: 0, duration: 0.4, ease: "power3.out" }
      );
    }
  }, [menuOpen]);

  // Close panel when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(event.target) &&
        menuOpen
      ) {
        closePanel();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen]);

  return (
    <header
      className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
        borderColor: "var(--border-primary)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      {/* Logo */}
      <div className="flex items-center space-x-3">
        <img src="/logo.png" alt="FloatChat Logo" className="w-8 h-8" />
        <span className="font-bold text-xl">FloatChat</span>
        <span className="text-sm text-gray-500 hidden sm:inline">
          - Your Ocean Data Assistant
        </span>
      </div>

      {/* Right side controls */}
      <div className="flex items-center space-x-4">
        {/* Dark mode toggle */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className={`p-2 rounded-lg transition-colors ${
            darkMode
              ? "bg-gray-700 text-yellow-400 hover:bg-gray-600"
              : "bg-gray-200 text-gray-600 hover:bg-gray-300"
          }`}
        >
          {darkMode ? <MdLightMode size={20} /> : <MdDarkMode size={20} />}
        </button>

        {/* Menu button */}
        <button
          onClick={openPanel}
          className="p-2 rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
        >
          <IoMdMenu size={20} />
        </button>
      </div>

      {/* Side Panel */}
      <SidePanel
        ref={panelRef}
        menuOpen={menuOpen}
        closePanel={closePanel}
        darkMode={darkMode}
      />
    </header>
  );
}

export default Header;
