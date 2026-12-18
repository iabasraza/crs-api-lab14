// Stand-in for crs-web/src/app/api/health/route.ts (Lab 15): a plain function over web-standard Response.
const API = process.env.CRS_API_URL || 'http://localhost:3000';
async function GET() {
  try {
    const r = await fetch(`${API}/health`);
    if (!r.ok) throw new Error(`upstream ${r.status}`);
    return Response.json({ status: 'ok' });
  } catch {
    return Response.json({ status: 'down' }, { status: 503 });
  }
}
module.exports = { GET };
