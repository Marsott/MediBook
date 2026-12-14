const releases =
  "https://github.com/AchillesKal/greek-ota/releases/download/v1.0.0";

const localNames = new Map([
  ["4501", "Αθήνα"],
  ["4503", "Γαλάτσι"],
  ["5101", "Πειραιάς"],
]);

function nameKey(name) {
  return name.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();
}

async function loadAtticaRows(file) {
  const response = await fetch(`${releases}/${file}`, {
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Η λήψη του ${file} απέτυχε (HTTP ${response.status}).`);
  }

  const rows = await response.json();

  return rows.filter(({ nutsCode }) => nutsCode?.startsWith("EL30"));
}

const [municipalities, settlements] = await Promise.all([
  loadAtticaRows("municipalities.json"),
  loadAtticaRows("settlements.json"),
]);

if (municipalities.length !== 66 || settlements.length !== 515) {
  throw new Error("Η έκδοση v1.0.0 πρέπει να δώσει 66 δήμους και 515 οικισμούς.");
}

const catalog = new Map(
  municipalities.map(({ elstatCode, name }) => [
    elstatCode,
    { name: localNames.get(elstatCode) ?? name, areas: new Map() },
  ]),
);

for (const { elstatCode, name, qualifier } of settlements) {
  const municipality = catalog.get(elstatCode.slice(0, 4));

  if (!municipality) {
    throw new Error(`Δεν βρέθηκε δήμος για τον οικισμό ${name} (${elstatCode}).`);
  }

  const label = qualifier ? `${name} (${qualifier})` : name;

  const areaName = municipality.areas.has(nameKey(label))
    ? `${label} (${elstatCode})`
    : label;

  municipality.areas.set(nameKey(areaName), areaName);
}

console.log(`${catalog.size} δήμοι, ${settlements.length} οικισμοί`);

console.table(
  Array.from(catalog.values(), ({ name, areas }) => ({
    δήμος: name,
    οικισμοί: areas.size,
    δείγμα: [...areas.values()].slice(0, 3).join(", "),
  })),
);

if (process.argv.includes("--apply")) {
  const { pool } = await import("../../src/db/pool.js");

  try {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const { rows } = await client.query(
        "SELECT name, municipality_id FROM areas ORDER BY id",
      );

      const existingNames = new Map(
        rows.map(({ name, municipality_id }) => [
          `${municipality_id}:${nameKey(name)}`,
          name,
        ]),
      );

      for (const { name, areas } of catalog.values()) {
        const municipalityName =
          existingNames.get(`null:${nameKey(name)}`) ?? name;

        const {
          rows: [municipality],
        } = await client.query(
          `INSERT INTO areas (name) VALUES ($1)
           ON CONFLICT (name, municipality_id)
           DO UPDATE SET name = EXCLUDED.name
           RETURNING id`,
          [municipalityName],
        );

        const areaNames = Array.from(
          areas,
          ([key, areaName]) =>
            existingNames.get(`${municipality.id}:${key}`) ?? areaName,
        );

        await client.query(
          `INSERT INTO areas (name, municipality_id)
           SELECT area.name, $1 FROM unnest($2::text[]) AS area(name)
           ON CONFLICT (name, municipality_id) DO NOTHING`,
          [municipality.id, areaNames],
        );
      }

      await client.query("COMMIT");
      console.log("Ολοκληρώθηκε η εισαγωγή της Αττικής.");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}