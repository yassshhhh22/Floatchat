export const SQL_TEMPLATES = {
  // Float information queries - using actual columns from your floats table
  GET_FLOAT_INFO: `
    SELECT 
      platform_number,
      project_name,
      pi_name,
      platform_type,
      float_serial_no,
      wmo_inst_type
    FROM floats 
    WHERE platform_number = $1
  `,

  // Profile data queries - using actual columns from your profiles table
  GET_PROFILE_BY_CYCLE: `
    SELECT 
      id,
      platform_number,
      cycle_number,
      direction,
      config_mission_number,
      juld,
      latitude,
      longitude,
      position_qc
    FROM profiles 
    WHERE platform_number = $1 AND cycle_number = $2
  `,

  GET_RECENT_PROFILES: `
    SELECT 
      id,
      platform_number,
      cycle_number,
      direction,
      config_mission_number,
      juld,
      latitude,
      longitude,
      position_qc
    FROM profiles 
    WHERE platform_number = $1 
    ORDER BY cycle_number DESC 
    LIMIT 10
  `,

  // Measurement data queries - using actual measurements table structure
  GET_MEASUREMENTS_BASE: `
    SELECT 
      p.platform_number,
      p.cycle_number,
      p.latitude,
      p.longitude,
      p.juld,
      m.pres_adjusted,
      m.temp_adjusted,
      m.psal_adjusted,
      m.pres_qc,
      m.temp_qc,
      m.psal_qc,
      m.profile_id
    FROM measurements m
    JOIN profiles p ON m.profile_id = p.id
  `,

  // Location-based queries using your actual schema
  GET_FLOATS_BY_COORDINATES: `
    SELECT DISTINCT
      p.platform_number,
      f.project_name,
      p.latitude,
      p.longitude,
      p.cycle_number,
      p.juld,
      (
        6371 * acos(
          cos(radians($1)) * cos(radians(p.latitude)) * 
          cos(radians(p.longitude) - radians($2)) + 
          sin(radians($1)) * sin(radians(p.latitude))
        )
      ) AS distance_km
    FROM profiles p
    JOIN floats f ON p.platform_number = f.platform_number
    WHERE (
      6371 * acos(
        cos(radians($1)) * cos(radians(p.latitude)) * 
        cos(radians(p.longitude) - radians($2)) + 
        sin(radians($1)) * sin(radians(p.latitude))
      )
    ) <= $3
    ORDER BY distance_km
  `,

  GET_FLOATS_BY_REGION: `
    SELECT DISTINCT
      p.platform_number,
      f.project_name,
      f.pi_name,
      p.latitude,
      p.longitude,
      COUNT(p.cycle_number) as profile_count,
      MAX(p.juld) as last_position_date
    FROM profiles p
    JOIN floats f ON p.platform_number = f.platform_number
    WHERE f.project_name ILIKE $1 
       OR f.pi_name ILIKE $1
    GROUP BY p.platform_number, f.project_name, f.pi_name, p.latitude, p.longitude
    ORDER BY last_position_date DESC
  `,

  // Time-based queries
  GET_DATA_BY_TIME: `
    SELECT 
      p.platform_number,
      p.cycle_number,
      p.latitude,
      p.longitude,
      p.juld,
      CASE WHEN m.profile_id IS NOT NULL THEN 1 ELSE 0 END as has_measurements
    FROM profiles p
    LEFT JOIN measurements m ON p.id = m.profile_id
  `,

  // Data quality queries - adapted for your array-based measurements
  GET_DATA_QUALITY: `
    SELECT 
      p.platform_number,
      COUNT(m.profile_id) as profiles_with_measurements,
      COUNT(CASE WHEN array_length(m.temp_qc, 1) > 0 THEN 1 END) as temp_profiles,
      COUNT(CASE WHEN array_length(m.psal_qc, 1) > 0 THEN 1 END) as psal_profiles,
      COUNT(CASE WHEN array_length(m.pres_qc, 1) > 0 THEN 1 END) as pres_profiles
    FROM profiles p
    LEFT JOIN measurements m ON p.id = m.profile_id
  `,

  // Float status queries
  GET_FLOAT_STATUS: `
    SELECT 
      f.platform_number,
      f.project_name,
      f.platform_type,
      f.pi_name,
      MAX(p.juld) as last_transmission,
      MAX(p.cycle_number) as last_cycle,
      COUNT(p.cycle_number) as total_cycles,
      MAX(p.latitude) as last_latitude,
      MAX(p.longitude) as last_longitude,
      CASE 
        WHEN MAX(p.juld) > NOW() - INTERVAL '30 days' THEN 'ACTIVE'
        WHEN MAX(p.juld) > NOW() - INTERVAL '90 days' THEN 'INACTIVE'
        ELSE 'LIKELY_DEAD'
      END as status
    FROM floats f
    LEFT JOIN profiles p ON f.platform_number = p.platform_number
    WHERE f.platform_number = $1
    GROUP BY f.platform_number, f.project_name, f.platform_type, f.pi_name
  `,

  // Additional queries for your specific schema
  GET_MEASUREMENTS_BY_PARAMETER: `
    SELECT 
      p.platform_number,
      p.cycle_number,
      p.latitude,
      p.longitude,
      p.juld,
      CASE 
        WHEN $3 = 'TEMP' THEN m.temp_adjusted
        WHEN $3 = 'PSAL' THEN m.psal_adjusted  
        WHEN $3 = 'PRES' THEN m.pres_adjusted
      END as parameter_values,
      CASE 
        WHEN $3 = 'TEMP' THEN m.temp_qc
        WHEN $3 = 'PSAL' THEN m.psal_qc
        WHEN $3 = 'PRES' THEN m.pres_qc
      END as qc_flags
    FROM measurements m
    JOIN profiles p ON m.profile_id = p.id
    WHERE p.platform_number = $1 
    AND ($2::text IS NULL OR p.cycle_number = $2::int)
  `,

  // Get all measurements for a profile
  GET_PROFILE_MEASUREMENTS: `
    SELECT 
      p.platform_number,
      p.cycle_number,
      p.latitude,
      p.longitude,
      p.juld,
      m.pres_adjusted,
      m.temp_adjusted,
      m.psal_adjusted,
      m.pres_qc,
      m.temp_qc,
      m.psal_qc
    FROM profiles p
    JOIN measurements m ON p.id = m.profile_id
    WHERE p.platform_number = $1 AND p.cycle_number = $2
  `,

  // Get floats with recent activity
  GET_ACTIVE_FLOATS: `
    SELECT DISTINCT
      f.platform_number,
      f.project_name,
      f.platform_type,
      MAX(p.juld) as last_activity,
      COUNT(p.cycle_number) as total_cycles
    FROM floats f
    JOIN profiles p ON f.platform_number = p.platform_number
    WHERE p.juld > NOW() - INTERVAL '90 days'
    GROUP BY f.platform_number, f.project_name, f.platform_type
    ORDER BY last_activity DESC
  `,
};
