import { useState, useEffect } from "react";
import SplashScreen from "./components/SplashScreen";
import Hero from "./components/Hero";
import "leaflet/dist/leaflet.css";

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  // Detect system theme at load
  useEffect(() => {
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    setDarkMode(prefersDark);

    if (prefersDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  // Update theme class when darkMode changes
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 3500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden">
      {showSplash ? (
        <SplashScreen
          darkMode={darkMode}
          onFinish={() => setShowSplash(false)}
        />
      ) : (
        <Hero darkMode={darkMode} setDarkMode={setDarkMode} />
      )}
    </div>
  );
}

export default App;
