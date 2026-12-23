export default async (req) => {
  const { AIRTABLE_TOKEN, AIRTABLE_BASE_ID } = process.env;

  const res = await fetch(
    `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/tblh84yJZF1XCJ2yJ?fields[]=Name&fields[]=Grah%20Shanti&fields[]=Haldi&fields[]=Wedding&sort[0][field]=Name`,
    { headers: { Authorization: `Bearer ${AIRTABLE_TOKEN}` } }
  );

  if (!res.ok) {
    console.error(await res.text());
    return new Response("Could not fetch guests", { status: 502 });
  }

  const { records } = await res.json();
  const guests = records.map((r) => ({
    name: r.fields.Name,
    grah: !!r.fields["Grah Shanti"],
    haldi: !!r.fields.Haldi,
    wedding: !!r.fields.Wedding,
  }));

  return Response.json(guests);
};

export const config = { path: "/api/guests", method: "GET" };
