import { sql } from "../db/postgres.js";
import ApiError from "../utils/ApiError.js";

// CREATE Float
export const saveFloatData = async (req, res) => {
  const {
    platform_number,
    project_name,
    pi_name,
    platform_type,
    float_serial_no,
    wmo_inst_type,
  } = req.body;

  if (
    !platform_number ||
    !project_name ||
    !pi_name ||
    !platform_type ||
    !float_serial_no ||
    !wmo_inst_type
  ) {
    throw new ApiError(400, "All fields are required");
  }

  const result = await sql`
    INSERT INTO floats (platform_number, project_name, pi_name, platform_type, float_serial_no, wmo_inst_type)
    VALUES (${platform_number}, ${project_name}, ${pi_name}, ${platform_type}, ${float_serial_no}, ${wmo_inst_type})
    RETURNING *;`;

  return res.status(201).json({
    message: "Float data successfully inserted!",
    data: result[0],
  });
};

// READ All Floats
export const getAllFloats = async (req, res) => {
  const floats = await sql`SELECT * FROM floats`;

  res.status(200).json({
    success: true,
    count: floats.length,
    data: floats,
  });
};

// READ Float by ID
export const getFloatById = async (req, res) => {
  const { id } = req.params;

  const floats = await sql`SELECT * FROM floats WHERE platform_number = ${id}`;

  if (floats.length === 0) {
    throw new ApiError(404, `Float with id ${id} not found`);
  }

  res.status(200).json({
    success: true,
    data: floats[0],
  });
};

// UPDATE Float by ID
export const updateFloatById = async (req, res) => {
  const { id } = req.params;
  const {
    project_name,
    pi_name,
    platform_type,
    float_serial_no,
    wmo_inst_type,
  } = req.body;

  const result = await sql`
    UPDATE floats
    SET project_name = COALESCE(${project_name}, project_name),
        pi_name = COALESCE(${pi_name}, pi_name),
        platform_type = COALESCE(${platform_type}, platform_type),
        float_serial_no = COALESCE(${float_serial_no}, float_serial_no),
        wmo_inst_type = COALESCE(${wmo_inst_type}, wmo_inst_type)
    WHERE platform_number = ${id}
    RETURNING *;`;

  if (result.length === 0) {
    throw new ApiError(404, `Float with id ${id} not found`);
  }

  res.status(200).json({
    message: "Float updated successfully!",
    data: result[0],
  });
};

// DELETE Float by ID
export const deleteFloatById = async (req, res) => {
  const { id } = req.params;

  const result = await sql`
    DELETE FROM floats
    WHERE platform_number = ${id}
    RETURNING *;`;

  if (result.length === 0) {
    throw new ApiError(404, `Float with id ${id} not found`);
  }

  res.status(200).json({
    message: "Float deleted successfully!",
    data: result[0],
  });
};
