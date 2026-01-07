import { neon } from "@neondatabase/serverless";
import "dotenv/config";
import ApiError from "../utils/ApiError.js";
import pkg from "pg";
const { Pool } = pkg;

export const sql = neon(process.env.DB_URL);

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 20000,
});

export const initDB = async (req, res) => {
  try {
    const floats = await sql` CREATE TABLE if NOT EXISTS floats (
    platform_number VARCHAR(16) PRIMARY KEY,   -- WMO ID (unique float identifier)
    project_name VARCHAR(128),                 -- Program name
    pi_name VARCHAR(128),                      -- Principal investigator
    platform_type VARCHAR(64),                 -- Float hardware type (SOLO, NAVIS, etc.)
    float_serial_no VARCHAR(64),               -- Manufacturer serial number
    wmo_inst_type VARCHAR(16)                  -- Standardized Argo instrument code
    )`;

    const profiles = await sql`
    CREATE TABLE if NOT EXISTS profiles (
      id SERIAL PRIMARY KEY,
      platform_number VARCHAR(16) REFERENCES floats(platform_number),
      cycle_number INT,
      direction VARCHAR(8),
      config_mission_number INT,
      juld TIMESTAMP,
      latitude DOUBLE PRECISION,
      longitude DOUBLE PRECISION,
      position_qc VARCHAR(8),
      UNIQUE(platform_number, cycle_number)  -- Add this constraint
    );`;

    const measurements = await sql`
    CREATE TABLE if NOT EXISTS measurements (
      profile_id INT REFERENCES profiles(id),
      pres_adjusted FLOAT8[],
      temp_adjusted FLOAT8[],
      psal_adjusted FLOAT8[],
      pres_qc VARCHAR(8)[],
      temp_qc VARCHAR(8)[],
      psal_qc VARCHAR(8)[],
      PRIMARY KEY(profile_id)  -- This is already correct
    );`;

    console.log("Successfully connected to Database");
  } catch (err) {
    console.log("Error in initilaizing of table: ", err);
    throw new ApiError(500, "Error initializing the database");
  }
};
