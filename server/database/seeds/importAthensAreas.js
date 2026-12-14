
const endpoint =
  "https://api.gis.cityofathens.gr/pygeoapi/collections/geitonies/items";

function nameKey(name) {
  return name.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();
}

async function loadNeighborhoods() {
  const names = new Map();
  const seenIds = new Set();
  let total;

  do {
    const url = new URL(endpoint);
    url.search = new URLSearchParams({
      f: "json",
      limit: "50",
      offset: String(seenIds.size),
      skipGeometry: "true",
      properties: "geitonia",
    });

    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) {
      throw new Error(`Το δημοτικό API επέστρεψε HTTP ${response.status}.`);
    }

    const page = await response.json();
    if (
      !Array.isArray(page.features) ||
      page.features.length === 0 ||
      !Number.isInteger(page.numberMatched) ||
      (total !== undefined && total !== page.numberMatched)
    ) {
      throw new Error("Ο κατάλογος γειτονιών επέστρεψε ελλιπή δεδομένα.");
    }

    total = page.numberMatched;

    for (const feature of page.features) {
      if (feature.id == null || seenIds.has(feature.id)) {
        throw new Error("Λείπει ή επαναλαμβάνεται ID γεωγραφικής εγγραφής.");
      }
      seenIds.add(feature.id);

      const rawName = feature.properties?.geitonia;
      if (typeof rawName !== "string" || !/\p{L}/u.test(rawName)) continue;

      const name = rawName.trim().replace(/\s+/gu, " ").normalize("NFC");
      names.set(nameKey(name), name);
    }
  } while (seenIds.size < total);

  if (seenIds.size !== total || names.size === 0) {
    throw new Error("Η λήψη του καταλόγου δεν ολοκληρώθηκε.");
  }

  return [...names.values()].sort((a, b) => a.localeCompare(b, "el"));
}

const names = await loadNeighborhoods();

console.log(`Βρέθηκαν ${names.length} μοναδικά ονόματα γειτονιών.`);
console.log(`Δείγμα: ${names.slice(0, 8).join(", ")}`);

if (process.argv.includes("--apply")) {
  const { pool } = await import("../../src/db/pool.js");

  try {
    const { rows } = await pool.query(
      "SELECT id, name, municipality_id FROM areas ORDER BY id",
    );

    const athensKey = nameKey("Αθήνα");
    const athens = rows.find(
      ({ name, municipality_id }) =>
        municipality_id === null && nameKey(name) === athensKey,
    );

    const existing = new Set(
      rows
        .filter(({ municipality_id }) => municipality_id === athens?.id)
        .map(({ name }) => nameKey(name)),
    );

    existing.add(athensKey);

    const neighborhoods = names.filter(
      (name) => !existing.has(nameKey(name)),
    );

    await pool.query(
      `WITH municipality AS (
         INSERT INTO areas (name) VALUES ($1)
         ON CONFLICT (name, municipality_id)
         DO UPDATE SET name = EXCLUDED.name
         RETURNING id
       )
       INSERT INTO areas (name, municipality_id)
       SELECT neighborhood.name, municipality.id
       FROM unnest($2::text[]) AS neighborhood(name)
       CROSS JOIN municipality
       ON CONFLICT (name, municipality_id) DO NOTHING`,
      [athens?.name ?? "Αθήνα", neighborhoods],
    );

    console.log("Ολοκληρώθηκε η εισαγωγή των γειτονιών της Αθήνας.");
  } finally {
    await pool.end();
  }
}