const EVENT_MAP = {
  "Grah Shanti": "grah",
  "Haldi": "haldi",
  "Wedding": "wedding",
};

export default async (req) => {
  const url = new URL(req.url, "http://localhost");
  const name = (url.searchParams.get("name") || "").trim();
  if (!name) return Response.json({ found: false }, { status: 400 });

  const { AIRTABLE_TOKEN, AIRTABLE_BASE_ID } = process.env;
  const formula = `LOWER({Name})=LOWER("${name.replace(/"/g, '\\"')}")`;
  const qs = new URLSearchParams({
    filterByFormula: formula,
    "fields[]": "Name",
    maxRecords: "1",
  });
  qs.append("fields[]", "Invited To");

  const res = await fetch(
    `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/tblh84yJZF1XCJ2yJ?${qs}`,
    { headers: { Authorization: `Bearer ${AIRTABLE_TOKEN}` } }
  );

  if (!res.ok) {
    console.error(await res.text());
    return new Response("Airtable error", { status: 502 });
  }

  const { records } = await res.json();
  if (!records.length) return Response.json({ found: false });

  const r = records[0].fields;
  const events = (r["Invited To"] || [])
    .map((v) => EVENT_MAP[v])
    .filter(Boolean);

  return Response.json({ found: true, name: r.Name, events });
};

export const config = { path: "/api/lookup", method: "GET" };
