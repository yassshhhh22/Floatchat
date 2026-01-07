import fs from "fs";
import { sql } from "./db/postgres.js"; // your existing neon db connection

const seedFloats = async () => {
  try {
    // Read JSON file
    const rawData = fs.readFileSync("./data/floats.json");
    const jsonData = JSON.parse(rawData);

    if (!jsonData.floats || !Array.isArray(jsonData.floats)) {
      throw new Error("Invalid JSON format: 'floats' array missing");
    }

    const floats = jsonData.floats;

    // Insert in a transaction
    await sql.begin(async (tx) => {
      for (const f of floats) {
        await tx`
          INSERT INTO floats (
            platform_number,
            project_name,
            pi_name,
            platform_type,
            float_serial_no,
            wmo_inst_type
          )
          VALUES (
            ${f.platform_number},
            ${f.project_name || null},
            ${f.pi_name || null},
            ${f.platform_type || null},
            ${f.float_serial_no || null},
            ${f.wmo_inst_type || null}
          )
          ON CONFLICT (platform_number) DO NOTHING; -- skip if already exists
        `;
      }
    });

    console.log("✅ Successfully seeded floats table with", floats.length, "records");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seeding failed:", err.message);
    process.exit(1);
  }
};

seedFloats();
