export default async (req) => {
  let data;
  try { data = await req.json(); }
  catch { return new Response("Bad request", { status: 400 }); }

  if (data.website) return Response.json({ ok: true });

  const name = String(data.name || "").trim().slice(0, 100);
  if (!name) return new Response("Missing name", { status: 400 });

  const fields = { Name: name, "RSVP Received": true };
  for (const k of ["grah", "haldi", "wedding"]) {
    if (k in data) fields[{ grah: "Grah Shanti", haldi: "Haldi", wedding: "Wedding" }[k]] = !!data[k];
  }

  const { AIRTABLE_TOKEN, AIRTABLE_BASE_ID } = process.env;
  const res = await fetch(
    `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/tblh84yJZF1XCJ2yJ`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${AIRTABLE_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        performUpsert: { fieldsToMergeOn: ["Name"] },
        records: [{ fields }],
      }),
    }
  );

  if (!res.ok) {
    console.error(await res.text());
    return new Response("Could not save", { status: 502 });
  }
  return Response.json({ ok: true });
};

export const config = { path: "/api/rsvp", method: "POST" };
