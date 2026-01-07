import React, { useState, useRef, useEffect } from "react";
import ChartComponent from "./ChartComponent";
import MapComponent from "./MapComponent";

function RightPanel({
  darkMode,
  chartData,
  chartType,
  parameters,
  mapData,
  selectedProfile,
  setSelectedProfile,
}) {
  const [topPanelHeight, setTopPanelHeight] = useState(50);
  const [isVerticalResizing, setIsVerticalResizing] = useState(false);
  const containerRef = useRef(null);

  // Handle vertical resizing for map/chart split
  const handleVerticalMouseDown = (e) => {
    setIsVerticalResizing(true);
    e.preventDefault();
  };

  const handleVerticalMouseMove = (e) => {
    if (!isVerticalResizing || !containerRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const newHeight =
      ((e.clientY - containerRect.top) / containerRect.height) * 100;
    const constrainedHeight = Math.max(20, Math.min(80, newHeight));
    setTopPanelHeight(constrainedHeight);
  };

  const handleVerticalMouseUp = () => {
    setIsVerticalResizing(false);
  };

  useEffect(() => {
    if (isVerticalResizing) {
      document.addEventListener("mousemove", handleVerticalMouseMove);
      document.addEventListener("mouseup", handleVerticalMouseUp);
      document.body.style.cursor = "row-resize";
      document.body.style.userSelect = "none";
    } else {
      document.removeEventListener("mousemove", handleVerticalMouseMove);
      document.removeEventListener("mouseup", handleVerticalMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }

    return () => {
      document.removeEventListener("mousemove", handleVerticalMouseMove);
      document.removeEventListener("mouseup", handleVerticalMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isVerticalResizing]);

  // Enhanced mapData handling to ensure location queries are passed correctly
  const processedMapData = React.useMemo(() => {
    if (!mapData) return null;

    // For debugging - log what we're receiving
    console.log("RightPanel received mapData:", mapData);

    // Handle both existing profiles structure and location query structure
    return {
      // Keep existing profiles for backward compatibility
      profiles: mapData.profiles || [],
      // Pass the complete data structure for location queries
      data: mapData.data || null,
      // Pass any additional context that might be needed
      intent: mapData.intent || null,
      context: mapData.context || null,
    };
  }, [mapData]);

  return (
    <div
      ref={containerRef}
      className={`h-full w-full flex flex-col ${
        darkMode ? "bg-gray-900" : "bg-gray-50"
      }`}
    >
      {/* Map Component - Top */}
      <div
        className="min-h-0 overflow-hidden"
        style={{ height: `${topPanelHeight}%` }}
      >
        <MapComponent
          darkMode={darkMode}
          mapData={processedMapData}
          selectedProfile={selectedProfile}
          setSelectedProfile={setSelectedProfile}
        />
      </div>

      {/* Vertical Resizer Handle */}
      <div
        className={`h-1 cursor-row-resize hover:h-2 transition-all duration-200 flex-shrink-0 ${
          darkMode
            ? "bg-gray-600 hover:bg-blue-500"
            : "bg-gray-300 hover:bg-blue-400"
        } ${isVerticalResizing ? "bg-blue-500 h-2" : ""}`}
        onMouseDown={handleVerticalMouseDown}
      />

      {/* Chart Component - Bottom */}
      <div
        className="min-h-0 overflow-hidden"
        style={{ height: `${100 - topPanelHeight}%` }}
      >
        <ChartComponent
          darkMode={darkMode}
          chartData={chartData}
          chartType={chartType}
          parameters={parameters}
          selectedProfile={selectedProfile}
        />
      </div>
    </div>
  );
}

export default RightPanel;
