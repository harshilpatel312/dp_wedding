const EVENT_MAP = {
  "Grah Shanti": "grah",
  "Haldi": "haldi",
  "Wedding": "wedding",
};

const TITLE_RE = /^(mr\.?|mrs\.?|ms\.?|dr\.?|shri\.?|smt\.?)\s+/i;
function firstName(full) {
  return (full.trim().replace(TITLE_RE, "").split(/[\s.]+/)[0] || "").toLowerCase();
}

export default async (req) => {
  const url = new URL(req.url, "http://localhost");
  const name = (url.searchParams.get("name") || "").trim();
  if (!name) return Response.json({ found: false }, { status: 400 });

  const { AIRTABLE_TOKEN, AIRTABLE_BASE_ID } = process.env;
  const search = firstName(name);
  const escaped = search.replace(/"/g, '\\"');
  const formula = `FIND("${escaped}",LOWER({Name}))`;
  const qs = new URLSearchParams({
    filterByFormula: formula,
    "fields[]": "Name",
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
  const inputFirst = firstName(name);
  const matches = records
    .filter((rec) => firstName(rec.fields.Name || "").includes(inputFirst))
    .map((rec) => ({
      name: rec.fields.Name,
      events: (rec.fields["Invited To"] || [])
        .map((v) => EVENT_MAP[v])
        .filter(Boolean),
    }));
  if (!matches.length) return Response.json({ found: false });

  return Response.json({ found: true, matches });
};

export const config = { path: "/api/lookup", method: "GET" };
