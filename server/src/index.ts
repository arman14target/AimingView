import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import stockRoutes from './routes/stock.js';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/stock', stockRoutes);

app.listen(PORT, () => {
  console.log(`AimingView API running on http://localhost:${PORT}`);
});
