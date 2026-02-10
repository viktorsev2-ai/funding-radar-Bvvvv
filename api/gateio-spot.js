export default async function handler(req, res) {
  try {
    const r = await fetch(
      "https://api.gateio.ws/api/v4/spot/tickers"
    );

    if (!r.ok) {
      return res.status(r.status).json({ error: "Gate.io spot error" });
    }

    const data = await r.json();
    res.setHeader("Cache-Control", "no-cache");
    res.status(200).json(data);

  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
