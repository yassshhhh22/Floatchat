import React from "react";
import Header from "./Header";
import ChatInterface from "./ChatInterface";

function Hero({ darkMode, setDarkMode }) {
  return (
    <div
      className="flex flex-col h-screen w-full overflow-hidden"
      style={{
        backgroundColor: "var(--bg-secondary)",
        color: "var(--text-primary)",
        transition: "background-color 0.3s, color 0.3s",
      }}
    >
      <Header darkMode={darkMode} setDarkMode={setDarkMode} />
      <div className="flex-1 overflow-hidden">
        <ChatInterface darkMode={darkMode} />
      </div>
    </div>
  );
}

export default Hero;
