import { forwardRef, useState } from "react";
import { IoSettingsSharp, IoLogOutOutline } from "react-icons/io5";
import { MdOutlineHelpOutline } from "react-icons/md";
import { IoMdClose } from "react-icons/io";


const SidePanel = forwardRef(({ menuOpen, closePanel, darkMode }, ref) => {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const confirmLogout = () => {
    setShowLogoutConfirm(false);
    console.log("User logged out!");
  };

  return (
    <>
      {menuOpen && (
        <div
          ref={ref}   
          className="fixed top-0 right-0 w-72 h-full shadow-lg z-[10000] flex flex-col"
          style={{
            backgroundColor: "var(--bg-secondary)",
            color: "var(--text-primary)",
            transition: "background-color 0.3s, color 0.3s",
          }}
        >
          {/* Close button */}
          <button 
            onClick={closePanel} 
            className="self-end m-4 text-2xl hover:text-[var(--text-secondary)] transition-colors">
            <IoMdClose />
           </button>

          <div className="p-6 text-center">
            <img
              src="/avatar.png"
              alt="Profile"
              className="w-16 h-16 mx-auto rounded-full"
            />
            <h2 className="mt-4 text-lg font-bold">Adarsh Jha</h2>
            <p className="text-sm text-gray-500 dark:text-[var(--text-secondary)]">
              adarshjha4425@gmail.com
            </p>
          </div>

          <nav className="flex flex-col mt-6 space-y-2 px-6">
            <button className="flex items-center gap-3 py-2 px-3 rounded-md border-b border-gray-200 dark:border-[var(--border-primary)] hover:bg-[var(--bg-hover)] transition-colors">
              <IoSettingsSharp className="text-xl" /> Settings
            </button>
            <button className="flex items-center gap-3 py-2 px-3 rounded-md border-b border-gray-200 dark:border-[var(--border-primary)] hover:bg-[var(--bg-hover)] transition-colors">
              <MdOutlineHelpOutline className="text-xl" /> Help
            </button>
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="flex items-center gap-3 py-2 px-3 rounded-md hover:bg-[var(--bg-hover)] transition-colors"
            >
              <IoLogOutOutline className="text-xl" /> Logout
            </button>
          </nav>
        </div>
      )}

        {showLogoutConfirm && (
            <div className="fixed inset-0 flex items-center justify-center z-[20000] bg-black/50 dark:bg-black/70">
                <div
                className="p-6 rounded-xl shadow-lg w-80"
                style={{
                    backgroundColor: "var(--bg-primary)",
                    color: "var(--text-primary)",
                }}
                >
                <h3 className="text-lg font-semibold mb-6 text-center">
                    Are you sure you want to logout?
                </h3>

                <div className="flex justify-center gap-4">
                    {/* Cancel Button */}
                    <button
                    onClick={() => setShowLogoutConfirm(false)}
                    className="px-6 py-2 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-primary)] font-medium shadow hover:bg-[var(--bg-hover)] hover:scale-105 transition-all"
                    >
                    Cancel
                    </button>

                    {/* Logout Button */}
                    <button
                    onClick={confirmLogout}
                    className="px-6 py-2 rounded-full bg-[var(--text-secondary)] text-white font-medium shadow hover:opacity-90 hover:scale-105 transition-all"
                    >
                    Logout
                    </button>
                </div>
                </div>
            </div>
    )}
    </>
  );
});

export default SidePanel;
