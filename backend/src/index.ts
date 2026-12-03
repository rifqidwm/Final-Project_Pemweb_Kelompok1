import 'dotenv/config';
import { app } from './app.js';
import { sapuSesiKedaluwarsa } from './services/sesi.service.js';
import { sapuKodeKedaluwarsa } from './services/voucher.service.js';

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => console.log(`SetorIn API jalan di http://localhost:${PORT}`));

setInterval(() => {
  sapuSesiKedaluwarsa().catch((e) => console.error('sweeper sesi', e.message));
  sapuKodeKedaluwarsa().catch((e) => console.error('sweeper kode', e.message));
}, 15000);
