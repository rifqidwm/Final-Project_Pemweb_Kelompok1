import 'dotenv/config';

const [, , mesin = 'MSN-DTI-01', jenisKode = 'BOTOL', beratGram = '25', confidence = '0.93', jumlah = '1'] = process.argv;
const KEY = process.env.MESIN_API_KEY || `sk_demo_${mesin.split('-').slice(1).join('').toLowerCase()}`;
const BASE = process.env.API_URL || `http://localhost:${process.env.PORT || 4000}`;

for (let i = 0; i < Number(jumlah); i += 1) {
  const res = await fetch(`${BASE}/api/mesin/${mesin}/item`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': KEY },
    body: JSON.stringify({ jenisKode, beratGram: Number(beratGram), confidence: Number(confidence) }),
  });
  console.log(res.status, JSON.stringify(await res.json()));
  if (!res.ok) break;
}
