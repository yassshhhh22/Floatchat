// Extract parameter type from API response
export const extractParameterType = (apiResponse) => {
  return apiResponse?.entities?.parameter_type || 
         apiResponse?.context?.parameter_type || 
         "temperature";
};

// Determine if it's single profile or comparison
export const determineChartType = (apiResponse) => {
  // Check entities first
  const platforms = apiResponse?.entities?.platform_numbers;
  if (Array.isArray(platforms) && platforms.length > 1) {
    return "comparison";
  }
  
  // Check comparison type
  if (apiResponse?.entities?.comparison_type === "compare") {
    return "comparison";
  }
  
  // Check if data has comparison structure
  if (apiResponse?.data?.type === "comparison") {
    return "comparison";
  }
  
  return "single";
};

// Transform single float data for plotting
export const transformApiDataForChart = (apiResponse) => {
  const parameterType = extractParameterType(apiResponse);
  
  // Handle direct profiles array
  let profiles = [];
  if (Array.isArray(apiResponse?.data?.profiles)) {
    profiles = apiResponse.data.profiles;
  }
  
  if (!profiles.length) return null;
  
  return {
    type: "single",
    parameterType,
    profiles: profiles // Return all cycles for single float
  };
};

// Transform comparison data for plotting
export const transformComparisonDataForChart = (apiResponse) => {
  const parameterType = extractParameterType(apiResponse);
  
  // Handle comparison structure
  let profiles = [];
  if (Array.isArray(apiResponse?.data?.profiles)) {
    profiles = apiResponse.data.profiles;
  } else if (Array.isArray(apiResponse?.data?.data?.profiles)) {
    profiles = apiResponse.data.data.profiles;
  }
  
  if (!profiles.length) return null;
  
  // Group by platform number and get latest cycle for each
  const floatGroups = {};
  profiles.forEach(profile => {
    const platformId = profile.platform_number;
    if (!floatGroups[platformId]) {
      floatGroups[platformId] = [];
    }
    floatGroups[platformId].push(profile);
  });
  
  // Get latest profile for each float (highest cycle number)
  const latestProfiles = Object.values(floatGroups).map(floatProfiles => {
    return floatProfiles.sort((a, b) => (b.cycle_number || 0) - (a.cycle_number || 0))[0];
  });
  
  return {
    type: "comparison", 
    parameterType,
    profiles: latestProfiles
  };
};

// Create plot traces from profile data
const createTraceFromProfile = (profile, parameterType, color, traceName) => {
  if (!profile?.measurements) return null;
  
  const measurements = profile.measurements;
  const paramKey = parameterType.toLowerCase();
  
  // Get parameter values
  let paramValues = [];
  if (measurements[paramKey]?.values) {
    paramValues = measurements[paramKey].values;
  } else if (Array.isArray(measurements[paramKey])) {
    paramValues = measurements[paramKey];
  }
  
  // Get depth/pressure values
  let depthValues = [];
  if (measurements.pressure?.values) {
    depthValues = measurements.pressure.values;
  } else if (measurements.pres_adjusted) {
    depthValues = Array.isArray(measurements.pres_adjusted) ? 
                  measurements.pres_adjusted : [measurements.pres_adjusted];
  } else {
    // Create synthetic depth values
    depthValues = paramValues.map((_, index) => index * 10);
  }
  
  if (!paramValues.length) return null;
  
  const xValues = []; // Depth
  const yValues = []; // Parameter
  
  for (let i = 0; i < paramValues.length; i++) {
    const paramValue = Number(paramValues[i]);
    const depthValue = Number(depthValues[i] || i * 10);
    
    if (isFinite(paramValue) && isFinite(depthValue)) {
      xValues.push(depthValue);
      yValues.push(paramValue);
    }
  }
  
  if (!xValues.length) return null;
  
  return {
    x: xValues,
    y: yValues,
    type: 'scatter',
    mode: 'lines+markers',
    name: traceName || `Float ${profile.platform_number}`,
    line: { color, width: 3 },
    marker: { color, size: 6 }
  };
};

// Create plotly data from transformed data
export const createPlotlyData = (transformedData) => {
  if (!transformedData?.profiles) return [];
  
  const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
  
  if (transformedData.type === 'single') {
    // For single float, plot all cycles
    return transformedData.profiles.map((profile, index) => {
      const traceName = `Float ${profile.platform_number} - Cycle ${profile.cycle_number}`;
      return createTraceFromProfile(
        profile, 
        transformedData.parameterType, 
        colors[index % colors.length],
        traceName
      );
    }).filter(Boolean);
  }
  
  // For comparison, plot latest cycle from each float
  return transformedData.profiles.map((profile, index) => {
    const traceName = `Float ${profile.platform_number}`;
    return createTraceFromProfile(
      profile, 
      transformedData.parameterType, 
      colors[index % colors.length],
      traceName
    );
  }).filter(Boolean);
};

// Create plotly layout
export const getPlotlyLayout = (transformedData, darkMode) => {
  const parameterType = transformedData?.parameterType || 'temperature';
  const displayName = parameterType.charAt(0).toUpperCase() + parameterType.slice(1);
  
  const units = {
    temperature: '(°C)',
    salinity: '(PSU)',
    pressure: '(dbar)'
  };
  
  const title = transformedData?.type === 'comparison' 
    ? `${displayName} Comparison - Multiple Floats`
    : `${displayName} Profile - Float ${transformedData?.profiles?.[0]?.platform_number}`;
  
  return {
    title: {
      text: title,
      font: {
        color: darkMode ? "#f9fafb" : "#111827",
        size: 16,
        family: "Fira Sans, sans-serif"
      }
    },
    xaxis: {
      title: 'Depth/Pressure (dbar)',
      color: darkMode ? "#d1d5db" : "#374151",
      gridcolor: darkMode ? "#374151" : "#e5e7eb",
      zerolinecolor: darkMode ? "#6b7280" : "#9ca3af"
    },
    yaxis: {
      title: `${displayName} ${units[parameterType] || ''}`,
      color: darkMode ? "#d1d5db" : "#374151",
      gridcolor: darkMode ? "#374151" : "#e5e7eb",
      zerolinecolor: darkMode ? "#6b7280" : "#9ca3af"
    },
    plot_bgcolor: darkMode ? "#1f2937" : "#ffffff",
    paper_bgcolor: darkMode ? "#111827" : "#f9fafb",
    font: { color: darkMode ? "#e5e7eb" : "#374151" },
    legend: {
      x: 0.02,
      y: 0.98,
      bgcolor: darkMode ? "rgba(31, 41, 55, 0.8)" : "rgba(255, 255, 255, 0.8)",
      bordercolor: darkMode ? "#4b5563" : "#d1d5db",
      borderwidth: 1
    },
    margin: { l: 60, r: 40, t: 60, b: 60 },
    hovermode: "closest"
  };
};