import React, { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import RightPanel from "./RightPanel";
import { IoMdSend } from "react-icons/io";
import {
  determineChartType,
  extractParameterType,
} from "../utils/apiDataTransform";

function ChatInterface({ darkMode }) {
  const [messages, setMessages] = useState([
    {
      type: "assistant",
      content: `Hello! I'm FloatChat, your ocean data assistant. 

I can help you:
• **Plot float data** - "plot 5905467" or "show temperature for float 5905467"
• **Compare floats** - "compare 5905467 6904229" 
• **View locations** - Float locations will appear on the map

Send me a command to get started!`,
    },
  ]);
  const [input, setInput] = useState("");
  const [leftPanelWidth, setLeftPanelWidth] = useState(50);
  const [isResizing, setIsResizing] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const [chartData, setChartData] = useState(null);
  const [chartType, setChartType] = useState(null);
  const [parameters, setParameters] = useState([]);
  const [selectedProfile, setSelectedProfile] = useState(null);

  const containerRef = useRef(null);

  // Mouse resize handling
  const handleMouseDown = (e) => {
    setIsResizing(true);
    e.preventDefault();
  };
  const handleMouseMove = (e) => {
    if (!isResizing || !containerRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    const newWidth =
      ((e.clientX - containerRect.left) / containerRect.width) * 100;
    const constrainedWidth = Math.max(25, Math.min(75, newWidth));
    setLeftPanelWidth(constrainedWidth);
  };
  const handleMouseUp = () => {
    setIsResizing(false);
  };
  useEffect(() => {
    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    } else {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing]);

  // Custom ReactMarkdown components
  const markdownComponents = {
    table: ({ children }) => (
      <div className="overflow-x-auto my-4">
        <table
          className={`min-w-full border-collapse text-sm ${
            darkMode ? "border-gray-600" : "border-gray-300"
          }`}
        >
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => (
      <thead className={darkMode ? "bg-gray-700" : "bg-gray-100"}>
        {children}
      </thead>
    ),
    th: ({ children }) => (
      <th
        className={`border px-4 py-2 text-left font-semibold ${
          darkMode
            ? "border-gray-600 text-gray-200"
            : "border-gray-300 text-gray-800"
        }`}
      >
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td
        className={`border px-4 py-2 align-top ${
          darkMode
            ? "border-gray-600 text-gray-300"
            : "border-gray-300 text-gray-700"
        }`}
      >
        {children}
      </td>
    ),
    code: ({ inline, children }) =>
      inline ? (
        <code
          className={`px-1 py-0.5 rounded text-sm font-mono ${
            darkMode ? "bg-gray-700 text-gray-300" : "bg-gray-200 text-gray-800"
          }`}
        >
          {children}
        </code>
      ) : (
        <pre
          className={`p-4 rounded-lg overflow-x-auto my-2 text-sm font-mono ${
            darkMode ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-800"
          }`}
        >
          {children}
        </pre>
      ),
    a: ({ href, children }) => (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`underline ${
          darkMode
            ? "text-blue-400 hover:text-blue-300"
            : "text-blue-600 hover:text-blue-800"
        }`}
      >
        {children}
      </a>
    ),
    blockquote: ({ children }) => (
      <blockquote
        className={`border-l-4 pl-4 italic my-2 ${
          darkMode
            ? "border-gray-500 text-gray-300"
            : "border-gray-300 text-gray-700"
        }`}
      >
        {children}
      </blockquote>
    ),
    ul: ({ children }) => (
      <ul className="list-disc list-inside my-2 space-y-1">{children}</ul>
    ),
    ol: ({ children }) => (
      <ol className="list-decimal list-inside my-2 space-y-1">{children}</ol>
    ),
    li: ({ children }) => (
      <li className={darkMode ? "text-gray-300" : "text-gray-700"}>
        {children}
      </li>
    ),
    h1: ({ children }) => (
      <h1
        className={`text-xl font-bold my-3 ${
          darkMode ? "text-gray-100" : "text-gray-900"
        }`}
      >
        {children}
      </h1>
    ),
    h2: ({ children }) => (
      <h2
        className={`text-lg font-semibold my-2 ${
          darkMode ? "text-gray-100" : "text-gray-900"
        }`}
      >
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3
        className={`text-md font-medium my-2 ${
          darkMode ? "text-gray-200" : "text-gray-800"
        }`}
      >
        {children}
      </h3>
    ),
    p: ({ children }) => (
      <p
        className={`my-2 leading-relaxed ${
          darkMode ? "text-gray-300" : "text-gray-700"
        }`}
      >
        {children}
      </p>
    ),
    strong: ({ children }) => (
      <strong
        className={
          darkMode
            ? "text-gray-100 font-semibold"
            : "text-gray-900 font-semibold"
        }
      >
        {children}
      </strong>
    ),
    em: ({ children }) => (
      <em
        className={darkMode ? "text-gray-300 italic" : "text-gray-700 italic"}
      >
        {children}
      </em>
    ),
  };

  // Fetch + response handling stays same
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!input || isSending) return;
    setMessages((prev) => [...prev, { type: "user", content: input }]);
    setInput("");
    setIsSending(true);

    try {
      const response = await fetch(
        "https://floatchat-ins.onrender.com/api/chat",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: input, sessionId: "test_session_1" }),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }

      const apiResponse = await response.json();
      console.log("API Response:", apiResponse);

      const assistantText =
        apiResponse?.response ||
        "✅ Request processed. Check the chart and map panels.";
      setMessages((prev) => [
        ...prev,
        { type: "assistant", content: assistantText },
      ]);

      const parameterType = extractParameterType(apiResponse);
      if (parameterType) {
        const displayName =
          parameterType.charAt(0).toUpperCase() + parameterType.slice(1);
        setParameters([displayName]);
      } else {
        setParameters([]);
      }

      const detectedChartType = determineChartType(apiResponse);

      // Check for profiles data (existing logic)
      const hasProfiles =
        Array.isArray(apiResponse?.data?.profiles) ||
        Array.isArray(apiResponse?.data?.data?.profiles);

      // Check for location query data (new logic)
      const hasLocationData =
        apiResponse?.intent === "LOCATION_QUERY" &&
        apiResponse?.data?.data &&
        Array.isArray(apiResponse.data.data);

      if (hasProfiles) {
        setChartData(apiResponse);
        setChartType(detectedChartType);
        let profiles =
          apiResponse?.data?.profiles ||
          apiResponse?.data?.data?.profiles ||
          [];
        if (profiles.length > 0) {
          setSelectedProfile(profiles[0]);
        }
      } else if (hasLocationData) {
        // Handle location queries - set chart data for map but no chart type for plotting
        setChartData(apiResponse);
        setChartType(null); // No chart plotting for location queries
        setSelectedProfile(null); // No specific profile selected initially
      } else {
        setChartData(null);
        setChartType(null);
        setSelectedProfile(null);
      }
    } catch (error) {
      console.error("Chat API Error:", error);
      setMessages((prev) => [
        ...prev,
        {
          type: "assistant",
          content:
            "❌ Sorry, I couldn't process that request. Please try again or check if the server is running.",
        },
      ]);
      setChartData(null);
      setChartType(null);
      setParameters([]);
      setSelectedProfile(null);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div ref={containerRef} className="flex h-full w-full overflow-hidden">
      {/* Left Panel */}
      <div
        className="flex flex-col h-full border-r border-gray-300 dark:border-gray-600 min-w-0"
        style={{ width: `${leftPanelWidth}%` }}
      >
        <div
          className={`flex flex-col h-full p-4 ${
            darkMode ? "bg-gray-800 text-white" : "bg-[#f8f9fa] text-gray-900"
          }`}
        >
          <div className="flex-1 overflow-y-auto mb-4 space-y-4 min-h-0 scroll-smooth">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`max-w-[85%] ${
                  msg.type === "user" ? "ml-auto" : "mr-auto"
                }`}
              >
                <div
                  className={`p-4 rounded-lg ${
                    msg.type === "user"
                      ? darkMode
                        ? "bg-blue-600 text-white"
                        : "bg-blue-500 text-white"
                      : darkMode
                      ? "bg-gray-700 text-gray-100"
                      : "bg-white text-gray-800 shadow-sm border"
                  }`}
                >
                  {msg.type === "assistant" ? (
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      rehypePlugins={[rehypeRaw]}
                      components={markdownComponents}
                      className="text-sm leading-relaxed"
                    >
                      {msg.content}
                    </ReactMarkdown>
                  ) : (
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">
                      {msg.content}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="max-w-[85%] mr-auto">
                <div
                  className={`p-4 rounded-lg ${
                    darkMode
                      ? "bg-gray-700 text-gray-100"
                      : "bg-white text-gray-800 shadow-sm border"
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                    <span className="text-sm">Processing your request...</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="flex-shrink-0">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Enter command (e.g., plot 5905467 or compare 5905467 6904229)..."
                className={`flex-1 px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${
                  darkMode
                    ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                    : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                }`}
                disabled={isSending}
              />
              <button
                type="submit"
                disabled={isSending || !input}
                className={`px-4 py-3 rounded-lg transition-colors ${
                  isSending || !input
                    ? darkMode
                      ? "bg-gray-600 text-gray-400 cursor-not-allowed"
                      : "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : darkMode
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-blue-500 text-white hover:bg-blue-600"
                }`}
              >
                {isSending ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current" />
                ) : (
                  <IoMdSend size={20} />
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Resizer */}
      <div
        className={`w-1 cursor-col-resize hover:w-2 transition-all duration-200 flex-shrink-0 ${
          darkMode
            ? "bg-gray-600 hover:bg-blue-500"
            : "bg-gray-300 hover:bg-blue-400"
        } ${isResizing ? "bg-blue-500 w-2" : ""}`}
        onMouseDown={handleMouseDown}
      />

      {/* Right Panel */}
      <div className="flex-1 min-w-0">
        <RightPanel
          darkMode={darkMode}
          chartData={chartData}
          chartType={chartType}
          parameters={parameters}
          mapData={
            chartData
              ? (() => {
                  const mapDataObj = {
                    // Existing profiles structure for specific float queries
                    profiles:
                      chartData?.data?.profiles ||
                      chartData?.data?.data?.profiles ||
                      [],
                    // Pass complete data structure for location queries
                    data: chartData?.data || null,
                    // Pass intent and context for better handling
                    intent: chartData?.intent || null,
                    context: chartData?.context || null,
                    // Pass the complete response for debugging
                    _fullResponse: chartData,
                  };
                  console.log(
                    "ChatInterface passing mapData to RightPanel:",
                    mapDataObj
                  );
                  console.log("Original chartData:", chartData);
                  return mapDataObj;
                })()
              : null
          }
          selectedProfile={selectedProfile}
          setSelectedProfile={setSelectedProfile}
        />
      </div>
    </div>
  );
}

export default ChatInterface;
