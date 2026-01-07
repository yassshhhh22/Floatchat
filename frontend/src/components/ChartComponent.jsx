import React, { useRef, useState, useEffect, useMemo } from "react";
import Plot from "react-plotly.js";
import {
  determineChartType,
  transformApiDataForChart,
  transformComparisonDataForChart,
  createPlotlyData,
  getPlotlyLayout,
} from "../utils/apiDataTransform";
import { FaChartLine } from "react-icons/fa";

function ChartComponent({
  darkMode,
  chartData,
  chartType,
  parameters,
  selectedProfile,
}) {
  const chartRef = useRef(null);
  const [basePlotData, setBasePlotData] = useState([]);
  const [plotData, setPlotData] = useState([]);
  const [layout, setLayout] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [selectedDepthRange, setSelectedDepthRange] = useState("full");

  const depthOptions = [
    { value: "350", label: "0 – 350 dbar" },
    { value: "700", label: "0 – 700 dbar" },
    { value: "1500", label: "0 – 1500 dbar" },
    { value: "full", label: "Full profile" },
  ];

  // Transform API data for plotting
  const processedChartData = useMemo(() => {
    if (!chartData) return null;

    const detectedType = chartType || determineChartType(chartData);

    let transformed;
    if (detectedType === "comparison") {
      transformed = transformComparisonDataForChart(chartData);
    } else {
      transformed = transformApiDataForChart(chartData);
    }

    return transformed;
  }, [chartData, chartType]);

  // Apply depth range filtering
  const applyDepthRange = useMemo(
    () => (dataSeries, rangeKey) => {
      if (
        !Array.isArray(dataSeries) ||
        dataSeries.length === 0 ||
        rangeKey === "full"
      ) {
        return dataSeries;
      }

      const maxDepth = Number(rangeKey);
      if (!isFinite(maxDepth)) return dataSeries;

      return dataSeries.map((trace) => {
        if (!Array.isArray(trace?.x) || !Array.isArray(trace?.y)) return trace;

        const filteredX = [];
        const filteredY = [];

        for (let i = 0; i < trace.x.length; i++) {
          if (trace.x[i] <= maxDepth) {
            filteredX.push(trace.x[i]);
            filteredY.push(trace.y[i]);
          }
        }

        return { ...trace, x: filteredX, y: filteredY };
      });
    },
    []
  );

  // Update chart when data changes
  useEffect(() => {
    if (!processedChartData) {
      setBasePlotData([]);
      setPlotData([]);
      setLayout({});
      return;
    }

    setIsLoading(true);

    try {
      const plotlyData = createPlotlyData(processedChartData);
      // Make lines thinner by adding line width property
      const thinnedPlotlyData = plotlyData.map((trace) => ({
        ...trace,
        line: {
          ...trace.line,
          width: 1.2, // Even thinner lines
        },
        marker: {
          ...trace.marker,
          size: 3, // Smaller markers if present
        },
      }));

      const plotlyLayout = getPlotlyLayout(processedChartData, darkMode);

      // Ensure proper axis labels with actual parameter names
    const enhancedLayout = {
      ...plotlyLayout,
      margin: {
        l: 80,
        r: 20,
        t: 60,
        b: 120, // extra space at bottom so legend is visible
        pad: 5,
      },
      autosize: true,
      legend: {
        orientation: "h",   // horizontal legend
        xanchor: "left",
        x: 0,               // align legend to the left
        yanchor: "top",
        y: -0.25,           // push legend below the chart (adjust if needed)
        font: {
          size: 12,
          color: darkMode ? "#e5e7eb" : "#374151", // legend text color
        },
        bgcolor: darkMode
          ? "rgba(31, 41, 55, 0.8)"   // dark mode background
          : "rgba(255, 255, 255, 0.8)", // light mode background
        bordercolor: darkMode ? "#6b7280" : "#d1d5db", // ✅ border color you mentioned
        borderwidth: 1, // ✅ border width
      },
    };

      setBasePlotData(thinnedPlotlyData);
      setLayout(enhancedLayout);
      setSelectedDepthRange("full");
    } catch (error) {
      console.error("Error processing chart data:", error);
      setBasePlotData([]);
      setPlotData([]);
      setLayout({});
    } finally {
      setIsLoading(false);
    }
  }, [processedChartData, darkMode]);

  // Apply depth filtering when range changes
  useEffect(() => {
    if (!basePlotData.length) {
      setPlotData([]);
      return;
    }

    const filtered = applyDepthRange(basePlotData, selectedDepthRange);
    setPlotData(filtered);
  }, [basePlotData, selectedDepthRange, applyDepthRange]);

  const config = {
    displayModeBar: true,
    displaylogo: false,
    modeBarButtonsToRemove: [
      "select2d",
      "lasso2d",
      "autoScale2d",
      "hoverClosestCartesian",
      "hoverCompareCartesian",
      "toggleSpikelines",
    ],
    doubleClick: "reset",
    responsive: true,
    showTips: false,
    toImageButtonOptions: {
      format: "png",
      filename: "ocean_data_visualization",
      height: 600,
      width: 1000,
      scale: 2,
    },
  };

  if (isLoading) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center ${
          darkMode ? "bg-gray-800" : "bg-white"
        }`}
      >
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className={`mt-4 ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
            Loading chart...
          </p>
        </div>
      </div>
    );
  }

  if (!processedChartData || plotData.length === 0) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center ${
          darkMode ? "bg-gray-800" : "bg-white"
        }`}
      >
        <div className="text-center">
          <div
            className={`text-6xl mb-4 ${
              darkMode ? "text-gray-600" : "text-gray-400"
            }`}
          >
            <FaChartLine className="w-16 h-16 mx-auto" />
          </div>
          <h3
            className={`text-xl font-semibold mb-3 ${
              darkMode ? "text-gray-300" : "text-gray-700"
            }`}
          >
            No Chart Data
          </h3>
          <p
            className={`text-sm ${
              darkMode ? "text-gray-400" : "text-gray-600"
            }`}
          >
            Send a command to plot oceanographic data
          </p>
          <p
            className={`text-xs mt-2 ${
              darkMode ? "text-gray-500" : "text-gray-500"
            }`}
          >
            Try: "plot 5905467" or "compare 5905467 6904229"
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full h-full relative ${
        darkMode ? "bg-gray-900" : "bg-white"
      }`}
    >
      {/* Compact depth range selector - positioned absolutely in top-right */}
      <div className="absolute top-14 right-4 z-20">
        <div
          className="flex items-center space-x-2 bg-opacity-95 backdrop-blur-sm rounded-md px-2 py-1 shadow-sm text-xs"
          style={{
            backgroundColor: darkMode
              ? "rgba(31, 41, 55, 0.95)"
              : "rgba(255, 255, 255, 0.95)",
            border: `1px solid ${
              darkMode ? "rgba(75, 85, 99, 0.5)" : "rgba(209, 213, 219, 0.5)"
            }`,
          }}
        >
          <label
            htmlFor="depth-range"
            className={`text-xs font-medium ${
              darkMode ? "text-gray-300" : "text-gray-600"
            }`}
          >
            Depth:
          </label>
          <select
            id="depth-range"
            value={selectedDepthRange}
            onChange={(e) => setSelectedDepthRange(e.target.value)}
            className={`text-xs px-1 py-0.5 rounded border focus:outline-none focus:ring-1 focus:ring-blue-500 ${
              darkMode
                ? "bg-gray-700 border-gray-600 text-gray-100"
                : "bg-white border-gray-300 text-gray-800"
            }`}
          >
            {depthOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Chart takes complete component space */}
      <div className="absolute inset-0 w-full h-full">
        <Plot
          data={plotData}
          layout={layout}
          config={config}
          style={{ width: "100%", height: "100%" }}
          useResizeHandler={true}
          className="w-full h-full"
        />
      </div>
    </div>
  );
}

export default ChartComponent;
