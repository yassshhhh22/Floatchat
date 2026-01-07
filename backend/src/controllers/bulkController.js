import { sql } from "../db/postgres.js";
import ApiError  from "../utils/ApiError.js";

export const bulkInsertFromJSON = async (req, res) => {
  const { metadata, floats, profiles_with_measurements } = req.body;

  if (!floats || !profiles_with_measurements) {
    throw new ApiError(
      400,
      "Both 'floats' and 'profiles_with_measurements' arrays are required"
    );
  }

  try {
    let floatsInserted = 0;
    let profilesInserted = 0;
    let measurementsInserted = 0;

    console.log(
      `Processing ${floats.length} floats and ${
        profiles_with_measurements.length
      } profiles from ${metadata?.filename || "unknown file"}`
    );

    // Insert all floats first
    for (const float of floats) {
      try {
        await sql`
          INSERT INTO floats (platform_number, project_name, pi_name, platform_type, float_serial_no, wmo_inst_type)
          VALUES (${float.platform_number}, ${
          float.project_name || "Unknown"
        }, ${float.pi_name || "Unknown"}, ${
          float.platform_type || "Unknown"
        }, ${float.float_serial_no || "Unknown"}, ${float.wmo_inst_type})
          ON CONFLICT (platform_number) DO UPDATE SET
            project_name = EXCLUDED.project_name,
            pi_name = EXCLUDED.pi_name,
            platform_type = EXCLUDED.platform_type,
            float_serial_no = EXCLUDED.float_serial_no,
            wmo_inst_type = EXCLUDED.wmo_inst_type;
        `;
        floatsInserted++;
      } catch (error) {
        console.error(
          `Error inserting float ${float.platform_number}:`,
          error.message
        );
      }
    }

    // Insert profiles and measurements
    for (const profile of profiles_with_measurements) {
      try {
        // Insert profile
        const profileResult = await sql`
          INSERT INTO profiles (
            platform_number, cycle_number, direction, config_mission_number,
            juld, latitude, longitude, position_qc
          ) VALUES (
            ${profile.platform_number}, ${profile.cycle_number}, ${
          profile.direction || "A"
        },
            ${profile.config_mission_number || 1}, ${
          profile.juld ? new Date(profile.juld).toISOString() : null
        },
            ${profile.latitude}, ${profile.longitude}, ${
          profile.position_qc || "1"
        }
          )
          ON CONFLICT (platform_number, cycle_number) DO UPDATE SET
            direction = EXCLUDED.direction,
            config_mission_number = EXCLUDED.config_mission_number,
            juld = EXCLUDED.juld,
            latitude = EXCLUDED.latitude,
            longitude = EXCLUDED.longitude,
            position_qc = EXCLUDED.position_qc
          RETURNING id;
        `;

        const profile_id = profileResult[0].id;
        profilesInserted++;

        // Insert measurements if they exist
        if (
          profile.measurements &&
          Object.keys(profile.measurements).length > 0
        ) {
          const {
            pres_adjusted = [],
            temp_adjusted = [],
            psal_adjusted = [],
            pres_qc = [],
            temp_qc = [],
            psal_qc = [],
          } = profile.measurements;

          // Only insert if we have actual measurement data
          if (
            pres_adjusted.length > 0 ||
            temp_adjusted.length > 0 ||
            psal_adjusted.length > 0
          ) {
            await sql`
              INSERT INTO measurements (
                profile_id, pres_adjusted, temp_adjusted, psal_adjusted,
                pres_qc, temp_qc, psal_qc
              ) VALUES (
                ${profile_id}, ${pres_adjusted}, ${temp_adjusted}, ${psal_adjusted},
                ${pres_qc}, ${temp_qc}, ${psal_qc}
              )
              ON CONFLICT (profile_id) DO UPDATE SET
                pres_adjusted = EXCLUDED.pres_adjusted,
                temp_adjusted = EXCLUDED.temp_adjusted,
                psal_adjusted = EXCLUDED.psal_adjusted,
                pres_qc = EXCLUDED.pres_qc,
                temp_qc = EXCLUDED.temp_qc,
                psal_qc = EXCLUDED.psal_qc;
            `;
            measurementsInserted++;
          }
        }
      } catch (error) {
        console.error(
          `Error inserting profile ${profile.platform_number}_${profile.cycle_number}:`,
          error.message
        );
      }
    }

    res.status(201).json({
      message: "Bulk insert completed successfully!",
      source_file: metadata?.filename || "unknown",
      extraction_date: metadata?.extraction_date,
      summary: {
        floats_processed: floats.length,
        floats_inserted: floatsInserted,
        profiles_processed: profiles_with_measurements.length,
        profiles_inserted: profilesInserted,
        measurements_inserted: measurementsInserted,
        total_profiles_with_data: metadata?.total_profiles_with_data,
        total_floats: metadata?.total_floats,
      },
    });
  } catch (error) {
    console.error("Bulk insert error:", error);
    throw new ApiError(500, "Bulk insert failed: " + error.message);
  }
};

// Remove the processArgoJSON function since we're handling the format directly
