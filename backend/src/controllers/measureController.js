import { sql } from "../db/postgres.js";
import ApiError from "../utils/ApiError.js";

/**
 * CREATE Measurements
 * POST /measurements/:platform_number/:cycle_number
 */
export const saveMeasurementData = async (req, res) => {
  const {
    pres_adjusted,
    temp_adjusted,
    psal_adjusted,
    pres_qc,
    temp_qc,
    psal_qc,
  } = req.body;

  const { platform_number, cycle_number } = req.params;

  if (
    !Array.isArray(pres_adjusted) ||
    !Array.isArray(temp_adjusted) ||
    !Array.isArray(psal_adjusted) ||
    !Array.isArray(pres_qc) ||
    !Array.isArray(temp_qc) ||
    !Array.isArray(psal_qc)
  ) {
    throw new ApiError(400, "All measurement arrays are required");
  }

  // Find profile ID first
  const profile = await sql`
    SELECT id FROM profiles
    WHERE platform_number = ${platform_number}
      AND cycle_number = ${cycle_number}
  `;

  if (profile.length === 0) {
    throw new ApiError(
      404,
      `Profile not found for float ${platform_number}, cycle ${cycle_number}`
    );
  }

  const profile_id = profile[0].id;

  const result = await sql`
    INSERT INTO measurements (
      profile_id,
      pres_adjusted,
      temp_adjusted,
      psal_adjusted,
      pres_qc,
      temp_qc,
      psal_qc
    ) VALUES (
      ${profile_id},
      ${pres_adjusted},
      ${temp_adjusted},
      ${psal_adjusted},
      ${pres_qc},
      ${temp_qc},
      ${psal_qc}
    )
    RETURNING *;
  `;

  res.status(201).json({
    message: "Measurement data successfully inserted!",
    data: result[0],
  });
};

/**
 * READ All Measurements
 * GET /measurements
 */
export const getAllMeasurements = async (req, res) => {
  const measurements = await sql`
    SELECT m.*, p.platform_number, p.cycle_number
    FROM measurements m
    JOIN profiles p ON m.profile_id = p.id
  `;

  res.status(200).json({
    success: true,
    count: measurements.length,
    data: measurements,
  });
};

/**
 * READ Measurements by Float + Cycle
 * GET /measurements/:platform_number/:cycle_number
 */
export const getMeasurementsByProfile = async (req, res) => {
  const { platform_number, cycle_number } = req.params;

  const measurements = await sql`
    SELECT m.*, p.platform_number, p.cycle_number
    FROM measurements m
    JOIN profiles p ON m.profile_id = p.id
    WHERE p.platform_number = ${platform_number}
      AND p.cycle_number = ${cycle_number}
  `;

  if (measurements.length === 0) {
    throw new ApiError(
      404,
      `No measurements found for float ${platform_number}, cycle ${cycle_number}`
    );
  }

  res.status(200).json({
    success: true,
    data: measurements[0],
  });
};

/**
 * UPDATE Measurements
 * PUT /measurements/:platform_number/:cycle_number
 */
export const updateMeasurements = async (req, res) => {
  const { platform_number, cycle_number } = req.params;
  const {
    pres_adjusted,
    temp_adjusted,
    psal_adjusted,
    pres_qc,
    temp_qc,
    psal_qc,
  } = req.body;

  // Find profile ID
  const profile = await sql`
    SELECT id FROM profiles
    WHERE platform_number = ${platform_number}
      AND cycle_number = ${cycle_number}
  `;

  if (profile.length === 0) {
    throw new ApiError(
      404,
      `Profile not found for float ${platform_number}, cycle ${cycle_number}`
    );
  }

  const profile_id = profile[0].id;

  const result = await sql`
    UPDATE measurements
    SET pres_adjusted = COALESCE(${pres_adjusted}, pres_adjusted),
        temp_adjusted = COALESCE(${temp_adjusted}, temp_adjusted),
        psal_adjusted = COALESCE(${psal_adjusted}, psal_adjusted),
        pres_qc = COALESCE(${pres_qc}, pres_qc),
        temp_qc = COALESCE(${temp_qc}, temp_qc),
        psal_qc = COALESCE(${psal_qc}, psal_qc)
    WHERE profile_id = ${profile_id}
    RETURNING *;
  `;

  if (result.length === 0) {
    throw new ApiError(
      404,
      `Measurements not found for float ${platform_number}, cycle ${cycle_number}`
    );
  }

  res.status(200).json({
    message: "Measurements updated successfully!",
    data: result[0],
  });
};

/**
 * DELETE Measurements
 * DELETE /measurements/:platform_number/:cycle_number
 */
export const deleteMeasurements = async (req, res) => {
  const { platform_number, cycle_number } = req.params;

  // Find profile ID
  const profile = await sql`
    SELECT id FROM profiles
    WHERE platform_number = ${platform_number}
      AND cycle_number = ${cycle_number}
  `;

  if (profile.length === 0) {
    throw new ApiError(
      404,
      `Profile not found for float ${platform_number}, cycle ${cycle_number}`
    );
  }

  const profile_id = profile[0].id;

  const result = await sql`
    DELETE FROM measurements
    WHERE profile_id = ${profile_id}
    RETURNING *;
  `;

  if (result.length === 0) {
    throw new ApiError(
      404,
      `Measurements not found for float ${platform_number}, cycle ${cycle_number}`
    );
  }

  res.status(200).json({
    message: "Measurements deleted successfully!",
    data: result[0],
  });
};

/**
 * CREATE Profile with Measurements (for JSON import)
 * POST /measurements/profile-with-measurements
 */
export const saveProfileWithMeasurements = async (req, res) => {
  const {
    platform_number,
    cycle_number,
    direction,
    config_mission_number,
    position_qc,
    measurements,
    juld,
    latitude,
    longitude,
  } = req.body;

  if (!platform_number || !cycle_number || !measurements) {
    throw new ApiError(
      400,
      "Platform number, cycle number, and measurements are required"
    );
  }

  // First, find or ensure profile exists
  let profile = await sql`
    SELECT id FROM profiles
    WHERE platform_number = ${platform_number}
      AND cycle_number = ${cycle_number}
  `;

  let profile_id;

  if (profile.length === 0) {
    // Create profile if it doesn't exist
    const newProfile = await sql`
      INSERT INTO profiles (
        platform_number,
        cycle_number,
        direction,
        config_mission_number,
        juld,
        latitude,
        longitude,
        position_qc
      ) VALUES (
        ${platform_number},
        ${cycle_number},
        ${direction || "A"},
        ${config_mission_number || 1},
        ${juld ? new Date(juld).toISOString() : null},
        ${latitude || null},
        ${longitude || null},
        ${position_qc || "1"}
      )
      RETURNING id;
    `;
    profile_id = newProfile[0].id;
  } else {
    profile_id = profile[0].id;
  }

  // Extract measurement arrays from the nested structure
  const {
    pres_adjusted = [],
    temp_adjusted = [],
    psal_adjusted = [],
    pres_qc = [],
    temp_qc = [],
    psal_qc = [],
  } = measurements;

  // Check if measurements already exist
  const existingMeasurements = await sql`
    SELECT id FROM measurements WHERE profile_id = ${profile_id}
  `;

  let result;

  if (existingMeasurements.length === 0) {
    // Insert new measurements
    result = await sql`
      INSERT INTO measurements (
        profile_id,
        pres_adjusted,
        temp_adjusted,
        psal_adjusted,
        pres_qc,
        temp_qc,
        psal_qc
      ) VALUES (
        ${profile_id},
        ${pres_adjusted},
        ${temp_adjusted},
        ${psal_adjusted},
        ${pres_qc},
        ${temp_qc},
        ${psal_qc}
      )
      RETURNING *;
    `;
  } else {
    // Update existing measurements
    result = await sql`
      UPDATE measurements
      SET pres_adjusted = ${pres_adjusted},
          temp_adjusted = ${temp_adjusted},
          psal_adjusted = ${psal_adjusted},
          pres_qc = ${pres_qc},
          temp_qc = ${temp_qc},
          psal_qc = ${psal_qc}
      WHERE profile_id = ${profile_id}
      RETURNING *;
    `;
  }

  res.status(201).json({
    message: "Profile with measurements successfully saved!",
    data: {
      profile_id,
      platform_number,
      cycle_number,
      measurements: result[0],
    },
  });
};
