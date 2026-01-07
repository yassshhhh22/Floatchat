import { sql } from "../db/postgres.js";
import { storeProfileEmbedding, generateEmbedding } from "../db/vector.js";
import ApiError from "../utils/ApiError.js";

// Generate natural language summary from profile data
export const generateProfileSummary = (profileData, measurements) => {
  const {
    platform_number,
    cycle_number,
    latitude,
    longitude,
    juld,
    direction,
  } = profileData;

  const date = new Date(juld).toLocaleDateString();
  const parametersAvailable = [];
  const qcSummary = {};

  // Initialize range variables
  let tempRange = null;
  let depthRange = null;

  // Analyze available measurements
  if (measurements.temp_adjusted && measurements.temp_adjusted.length > 0) {
    parametersAvailable.push("TEMP");
    tempRange = `${Math.min(...measurements.temp_adjusted).toFixed(
      2
    )}°C to ${Math.max(...measurements.temp_adjusted).toFixed(2)}°C`;
    qcSummary.temperature = analyzeQC(measurements.temp_qc);
  }

  if (measurements.psal_adjusted && measurements.psal_adjusted.length > 0) {
    parametersAvailable.push("PSAL");
    qcSummary.salinity = analyzeQC(measurements.psal_qc);
  }

  if (measurements.pres_adjusted && measurements.pres_adjusted.length > 0) {
    parametersAvailable.push("PRES");
    depthRange = `${Math.min(...measurements.pres_adjusted).toFixed(
      1
    )}m to ${Math.max(...measurements.pres_adjusted).toFixed(1)}m`;
    qcSummary.pressure = analyzeQC(measurements.pres_qc);
  }

  // Generate natural language summary
  const summary = `
    Oceanographic profile from ARGO float ${platform_number}, cycle ${cycle_number}.
    Collected on ${date} at coordinates ${latitude.toFixed(
    4
  )}°N, ${longitude.toFixed(4)}°E.
    Profile direction: ${direction}.
    Available parameters: ${parametersAvailable.join(", ")}.
    ${tempRange ? `Temperature measurements ranging ${tempRange}.` : ""}
    ${depthRange ? `Depth measurements ranging ${depthRange}.` : ""}
    Data quality: ${Object.entries(qcSummary)
      .map(([param, qc]) => `${param} ${qc}`)
      .join(", ")}.
  `
    .trim()
    .replace(/\s+/g, " ");

  return {
    summary_text: summary,
    parameters_available: parametersAvailable,
    qc_flags: qcSummary,
    date,
  };
};

// Analyze QC flags to provide quality summary
export const analyzeQC = (qcArray) => {
  if (!qcArray || qcArray.length === 0) {
    return "no quality information";
  }

  const qcCounts = {};
  qcArray.forEach((qc) => {
    if (qc) {
      qcCounts[qc] = (qcCounts[qc] || 0) + 1;
    }
  });

  const total = qcArray.length;
  const goodCount = (qcCounts["1"] || 0) + (qcCounts["2"] || 0);
  const goodPercentage = ((goodCount / total) * 100).toFixed(1);

  return `${goodPercentage}% good quality data`;
};

// Process and store profile with embeddings
export const processProfileForEmbedding = async (
  platform_number,
  cycle_number
) => {
  try {
    // Get profile and measurements from database
    const profileData = await sql`
      SELECT p.*, m.pres_adjusted, m.temp_adjusted, m.psal_adjusted, 
             m.pres_qc, m.temp_qc, m.psal_qc
      FROM profiles p
      LEFT JOIN measurements m ON p.id = m.profile_id
      WHERE p.platform_number = ${platform_number} 
        AND p.cycle_number = ${cycle_number}
    `;

    if (profileData.length === 0) {
      return null;
    }

    const profile = profileData[0];
    const measurements = {
      temp_adjusted: profile.temp_adjusted || [],
      psal_adjusted: profile.psal_adjusted || [],
      pres_adjusted: profile.pres_adjusted || [],
      temp_qc: profile.temp_qc || [],
      psal_qc: profile.psal_qc || [],
      pres_qc: profile.pres_qc || [],
    };

    // Generate summary
    const summaryData = generateProfileSummary(profile, measurements);

    // Store embedding
    const embeddingData = {
      platform_number: profile.platform_number,
      cycle_number: profile.cycle_number,
      date: profile.juld,
      lat: profile.latitude,
      lon: profile.longitude,
      parameters_available: summaryData.parameters_available,
      qc_flags: Object.keys(summaryData.qc_flags),
      summary_text: summaryData.summary_text,
    };

    await storeProfileEmbedding(embeddingData);
    return embeddingData;
  } catch (error) {
    console.error(
      `Error processing profile ${platform_number}_${cycle_number}:`,
      error
    );
    throw error;
  }
};

// Batch process multiple profiles
export const batchProcessProfiles = async (limit = 50) => {
  try {
    // Get profiles with measurements
    const profiles = await sql`
      SELECT p.*, m.pres_adjusted, m.temp_adjusted, m.psal_adjusted, 
             m.pres_qc, m.temp_qc, m.psal_qc
      FROM profiles p
      LEFT JOIN measurements m ON p.id = m.profile_id
      ORDER BY p.platform_number, p.cycle_number
      LIMIT ${limit}
    `;

    const results = [];
    let processed = 0;

    for (const profile of profiles) {
      try {
        const measurements = {
          temp_adjusted: profile.temp_adjusted || [],
          psal_adjusted: profile.psal_adjusted || [],
          pres_adjusted: profile.pres_adjusted || [],
          temp_qc: profile.temp_qc || [],
          psal_qc: profile.psal_qc || [],
          pres_qc: profile.pres_qc || [],
        };

        // Generate summary
        const summaryData = generateProfileSummary(profile, measurements);

        // Store embedding
        const embeddingData = {
          platform_number: profile.platform_number,
          cycle_number: profile.cycle_number,
          date: profile.juld,
          lat: profile.latitude,
          lon: profile.longitude,
          parameters_available: summaryData.parameters_available,
          qc_flags: Object.keys(summaryData.qc_flags),
          summary_text: summaryData.summary_text,
        };

        await storeProfileEmbedding(embeddingData);
        results.push(embeddingData);
        processed++;

        console.log(
          `✓ Processed profile ${profile.platform_number}_${profile.cycle_number}`
        );
      } catch (error) {
        console.error(
          `Failed to process profile ${profile.platform_number}_${profile.cycle_number}:`,
          error.message
        );
      }
    }

    return { processed, results };
  } catch (error) {
    console.error("Error in batch processing:", error);
    throw error;
  }
};
