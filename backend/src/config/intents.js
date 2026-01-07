export const INTENT_DEFINITIONS = {
  // Data Retrieval Intents
  GET_FLOAT_DATA: {
    description: "Get basic information about a specific ARGO float",
    examples: [
      "Tell me about float 4901412",
      "Show me details of platform 5906468",
      "What information do you have on float WMO 2903330?",
    ],
    entities: ["platform_number"],
    handler_type: "sql",
    confidence_threshold: 0.8,
  },

  GET_PROFILE_DATA: {
    description: "Get profile data for specific float cycles",
    examples: [
      "Show me cycle 150 data for float 4901412",
      "Get profile information for float 5906468 cycle 89",
      "What measurements were taken in cycle 200?",
    ],
    entities: ["platform_number", "cycle_number"],
    handler_type: "sql",
    confidence_threshold: 0.8,
  },

  GET_MEASUREMENTS: {
    description:
      "Get specific oceanographic measurements (temperature, salinity, pressure)",
    examples: [
      "Show me temperature data for float 4901412",
      "Get salinity measurements from the Indian Ocean",
      "What's the pressure data for cycle 150?",
      "Show me temperature data for float 1901750 on 14 sept",
      "Get temperature for float 4901412 on September 22",
      "plot temperature vs depth for float 4901412",
      "graph temperature data for float 4901412",
      "show temperature plot for float 4901412",
      "chart temperature vs pressure for float 4901412",
      "display temperature profile for float 4901412",
      "visualize salinity data for float 4901412",
    ],
    entities: [
      "platform_number",
      "cycle_number",
      "parameter_type",
      "specific_date",
      "date_range",
    ],
    handler_type: "sql",
    confidence_threshold: 0.7,
  },

  LOCATION_QUERY: {
    description: "Find floats or data by geographic location",
    examples: [
      "Show me floats in the Indian Ocean",
      "Which floats are near coordinates 20N, 65E?",
      "Find data collected around the Arabian Sea",
    ],
    entities: ["region", "latitude", "longitude", "radius"],
    handler_type: "sql",
    confidence_threshold: 0.7,
  },

  TIME_BASED_QUERY: {
    description: "Get data from specific time periods or dates",
    examples: [
      "Show me data from March 2024",
      "Get measurements from the last 6 months",
      "Which floats were active in 2023?",
      "Show me temperature data for float 1901750 on 14 sept",
      "Get data for float 4901412 on September 22",
    ],
    entities: [
      "date_range",
      "start_date",
      "end_date",
      "specific_date",
      "platform_number",
      "parameter_type",
    ],
    handler_type: "sql",
    confidence_threshold: 0.7,
  },

  COMPARE_DATA: {
    description:
      "Compare measurements between floats, locations, or time periods",
    examples: [
      "Compare temperature between float 4901412 and 5906468",
      "How do salinity levels differ between regions?",
      "Show temperature trends over the last year",
    ],
    entities: [
      "platform_numbers",
      "parameter_type",
      "comparison_type",
      "region",
    ], // Added parameter_type and region
    handler_type: "semantic",
    confidence_threshold: 0.6,
  },

  TREND_ANALYSIS: {
    description: "Analyze trends and patterns in oceanographic data",
    examples: [
      "Show temperature trends for float 4901412",
      "Are there any salinity patterns in the Arabian Sea?",
      "How has ocean temperature changed over time?",
    ],
    entities: ["parameter_type", "trend_type", "region", "time_period"],
    handler_type: "semantic",
    confidence_threshold: 0.6,
  },

  DATA_QUALITY: {
    description: "Check data quality, QC flags, and measurement reliability",
    examples: [
      "What's the data quality for float 4901412?",
      "Show me QC flags for recent measurements",
      "Which profiles have good quality temperature data?",
    ],
    entities: ["platform_number", "qc_flag", "parameter_type"],
    handler_type: "sql",
    confidence_threshold: 0.7,
  },

  FLOAT_STATUS: {
    description: "Check operational status and activity of floats",
    examples: [
      "Is float 4901412 still active?",
      "When did float 5906468 last transmit?",
      "Show me active floats in the region",
    ],
    entities: ["platform_number", "status_type"],
    handler_type: "sql",
    confidence_threshold: 0.8,
  },

  SEMANTIC_SEARCH: {
    description:
      "Complex natural language queries about oceanographic conditions",
    examples: [
      "Find profiles with unusual temperature patterns",
      "Show me deep water measurements with high salinity",
      "Which floats detected temperature anomalies?",
    ],
    entities: ["conditions", "thresholds", "patterns"],
    handler_type: "semantic",
    confidence_threshold: 0.5,
  },

  RESEARCH_QUERY: {
    description: "Research-oriented questions about ocean science",
    examples: [
      "Explain the ocean stratification in this data",
      "What do these salinity values indicate?",
      "How does this temperature profile compare to normal conditions?",
    ],
    entities: ["scientific_concept", "interpretation_type"],
    handler_type: "semantic",
    confidence_threshold: 0.5,
  },

  HELP: {
    description: "User needs help or information about the system",
    examples: [
      "What can you help me with?",
      "How do I search for float data?",
      "What kind of measurements do you have?",
    ],
    entities: [],
    handler_type: "system",
    confidence_threshold: 0.9,
  },

  UNKNOWN: {
    description: "Unrecognized or unclear user intent",
    examples: [],
    entities: [],
    handler_type: "system",
    confidence_threshold: 0.0,
  },
};

// Update ENTITY_DEFINITIONS to include better date handling:

export const ENTITY_DEFINITIONS = {
  platform_number: {
    description: "ARGO float platform number (7-digit WMO code)",
    examples: ["4901412", "5906468", "2903330"],
    format: "7-digit number",
    aliases: ["float", "platform", "WMO"],
  },

  cycle_number: {
    description: "Profile cycle number for a specific float",
    examples: ["150", "89", "200"],
    format: "integer",
    aliases: ["cycle", "profile"],
  },

  parameter_type: {
    description: "Oceanographic measurement parameter",
    examples: ["temperature", "salinity", "pressure", "TEMP", "PSAL", "PRES"],
    format: "parameter name",
    aliases: ["measurement", "data", "param"],
  },

  platform_numbers: {
    description: "Multiple ARGO float platform numbers for comparison",
    examples: ['["4901412", "5906468"]', '["2903330", "4901412", "5906468"]'],
    format: "array of 7-digit numbers",
    aliases: ["floats", "platforms"],
  },

  latitude: {
    description: "Latitude coordinate in decimal degrees",
    examples: ["20.5", "-45.2", "0"],
    format: "decimal number between -90 and 90",
    aliases: ["lat"],
  },

  longitude: {
    description: "Longitude coordinate in decimal degrees",
    examples: ["65.3", "-120.5", "180"],
    format: "decimal number between -180 and 180",
    aliases: ["lon", "lng"],
  },

  radius: {
    description: "Search radius in kilometers",
    examples: ["100", "300", "500"],
    format: "positive integer",
    aliases: ["distance", "range"],
  },

  region: {
    description: "Ocean region or geographic area name",
    examples: [
      "Arabian Sea",
      "Bay of Bengal",
      "Indian Ocean",
      "Southern Ocean",
      "Pacific",
    ],
    format: "region name",
    aliases: ["area", "ocean", "sea"],
  },

  date_range: {
    description: "Time period, specific date, or date range for data queries",
    examples: [
      "March 2024",
      "last 6 months",
      "2023",
      "last month",
      "recent data",
      "yesterday",
    ],
    format: "natural language date expression",
    aliases: ["time", "period", "when", "during"],
  },

  specific_date: {
    description: "Specific date mentioned in query",
    examples: [
      "2025-09-14",
      "14 sept",
      "September 14",
      "22nd sept",
      "Sept 14 2025",
    ],
    format: "date string in various formats",
    aliases: ["on", "date", "day"],
  },

  start_date: {
    description: "Start date for a date range query",
    examples: ["2024-01-01", "January 2024", "March 1"],
    format: "date string",
    aliases: ["from", "since", "after"],
  },

  end_date: {
    description: "End date for a date range query",
    examples: ["2024-12-31", "December 2024", "March 31"],
    format: "date string",
    aliases: ["to", "until", "before"],
  },

  comparison_type: {
    description: "Type of comparison being requested",
    examples: ["between", "versus", "compare", "difference", "against"],
    format: "comparison word or phrase",
    aliases: ["vs", "compared to"],
  },

  qc_flag: {
    description: "Quality control flag value",
    examples: ["1", "2", "3", "4", "good", "bad"],
    format: "QC flag number or description",
    aliases: ["quality", "flag"],
  },

  status_type: {
    description: "Type of status information requested",
    examples: ["active", "inactive", "transmitting", "operational"],
    format: "status descriptor",
    aliases: ["state", "condition"],
  },
};

// Intent routing configuration (unchanged)
export const INTENT_HANDLERS = {
  sql: [
    "GET_FLOAT_DATA",
    "GET_PROFILE_DATA",
    "GET_MEASUREMENTS",
    "LOCATION_QUERY",
    "TIME_BASED_QUERY",
    "DATA_QUALITY",
    "FLOAT_STATUS",
  ],

  semantic: [
    "COMPARE_DATA",
    "TREND_ANALYSIS",
    "SEMANTIC_SEARCH",
    "RESEARCH_QUERY",
  ],

  system: ["HELP", "UNKNOWN"],
};
