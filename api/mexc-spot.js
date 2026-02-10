export default async function handler(req, res) {
  try {
    const r = await fetch(
      "https://api.mexc.com/api/v3/ticker/price",
      {
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      }
    );

    if (!r.ok) {
      console.error(`MEXC API error ${r.status}: ${r.statusText}`);
      return res.status(r.status).json({ error: "MEXC API error" });
    }

    const data = await r.json();
    console.log(`MEXC loaded ${data.length} tickers`);
    
    res.setHeader("Cache-Control", "no-cache");
    res.status(200).json(data);

  } catch (e) {
    console.error('MEXC fetch error:', e.message);
    res.status(500).json({ error: e.message });
  }
}