import { sql } from "../db/postgres.js";
import ApiError from "../utils/ApiError.js";

/**
 * CREATE Profile
 * POST /profiles/:platform_number
 */
export const saveProfileData = async (req, res) => {
  const {
    cycle_number,
    direction,
    config_mission_number,
    juld,
    latitude,
    longitude,
    position_qc,
  } = req.body;

  const { platform_number } = req.params;

  if (
    !platform_number ||
    cycle_number === undefined ||
    !direction ||
    !config_mission_number ||
    !juld ||
    latitude === undefined ||
    longitude === undefined ||
    !position_qc
  ) {
    throw new ApiError(400, "All fields are required");
  }

  // Convert ISO string to timestamp if needed
  const timestamp = new Date(juld).toISOString();

  const result = await sql`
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
      ${direction},
      ${config_mission_number},
      ${timestamp},
      ${latitude},
      ${longitude},
      ${position_qc}
    )
    RETURNING *;
  `;

  res.status(201).json({
    message: "Profile data successfully inserted!",
    data: result[0],
  });
};

/**
 * READ All Profiles (across floats)
 * GET /profiles
 */
export const getProfiles = async (req, res) => {
  const profiles = await sql`
    SELECT * FROM profiles
  `;

  res.status(200).json({
    success: true,
    count: profiles.length,
    data: profiles,
  });
};

/**
 * READ Profiles by Float
 * GET /profiles/:platform_number
 */
export const getProfilesByFloat = async (req, res) => {
  const { platform_number } = req.params;

  const profiles = await sql`
    SELECT * FROM profiles
    WHERE platform_number = ${platform_number}
  `;

  if (profiles.length === 0) {
    throw new ApiError(404, `No profiles found for float ${platform_number}`);
  }

  res.status(200).json({
    success: true,
    count: profiles.length,
    data: profiles,
  });
};

/**
 * READ Specific Profile
 * GET /profiles/:platform_number/:cycle_number
 */
export const getProfileByCycle = async (req, res) => {
  const { platform_number, cycle_number } = req.params;

  const profile = await sql`
    SELECT * FROM profiles
    WHERE platform_number = ${platform_number}
      AND cycle_number = ${cycle_number}
  `;

  if (profile.length === 0) {
    throw new ApiError(
      404,
      `Profile not found for float ${platform_number}, cycle ${cycle_number}`
    );
  }

  res.status(200).json({
    success: true,
    data: profile[0],
  });
};

/**
 * UPDATE Profile
 * PUT /profiles/:platform_number/:cycle_number
 */
export const updateProfile = async (req, res) => {
  const { platform_number, cycle_number } = req.params;
  const {
    direction,
    config_mission_number,
    juld,
    latitude,
    longitude,
    position_qc,
  } = req.body;

  const result = await sql`
    UPDATE profiles
    SET direction = COALESCE(${direction}, direction),
        config_mission_number = COALESCE(${config_mission_number}, config_mission_number),
        juld = COALESCE(${juld}, juld),
        latitude = COALESCE(${latitude}, latitude),
        longitude = COALESCE(${longitude}, longitude),
        position_qc = COALESCE(${position_qc}, position_qc)
    WHERE platform_number = ${platform_number}
      AND cycle_number = ${cycle_number}
    RETURNING *;
  `;

  if (result.length === 0) {
    throw new ApiError(
      404,
      `Profile not found for float ${platform_number}, cycle ${cycle_number}`
    );
  }

  res.status(200).json({
    message: "Profile updated successfully!",
    data: result[0],
  });
};

/**
 * DELETE Profile
 * DELETE /profiles/:platform_number/:cycle_number
 */
export const deleteProfile = async (req, res) => {
  const { platform_number, cycle_number } = req.params;

  const result = await sql`
    DELETE FROM profiles
    WHERE platform_number = ${platform_number}
      AND cycle_number = ${cycle_number}
    RETURNING *;
  `;

  if (result.length === 0) {
    throw new ApiError(
      404,
      `Profile not found for float ${platform_number}, cycle ${cycle_number}`
    );
  }

  res.status(200).json({
    message: "Profile deleted successfully!",
    data: result[0],
  });
};
