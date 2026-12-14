import { pool } from "../db/pool.js";

const specialtiesQuery = "SELECT id, name FROM specialties ORDER BY name";

const areasQuery = `
  SELECT area.id, area.name, municipality.name AS "municipalityName"
  FROM areas AS area
  LEFT JOIN areas AS municipality ON municipality.id = area.municipality_id
  ORDER BY area.name
`;

function catalogError(response, error) {
  console.error("Catalog query failed:", error.code ?? error.name);
  return response.status(500).json({
    error: "Δεν ήταν δυνατή η φόρτωση της λίστας.",
  });
}

async function sendCatalog(response, query) {
  try {
    const { rows } = await pool.query(query);
    return response.json(rows);
  } catch (error) {
    return catalogError(response, error);
  }
}

export function listSpecialties(_request, response) {
  return sendCatalog(response, specialtiesQuery);
}

export function listAreas(_request, response) {
  return sendCatalog(response, areasQuery);
}

export async function doctorRegistrationCatalogs(_request, response) {
  try {
    const [specialties, areas] = await Promise.all([
      pool.query(specialtiesQuery),
      pool.query(areasQuery),
    ]);

    return response.json({ specialties: specialties.rows, areas: areas.rows });
  } catch (error) {
    return catalogError(response, error);
  }
}