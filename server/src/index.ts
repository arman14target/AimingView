import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import stockRoutes from './routes/stock.js';
import { warmWeeklyRankingCache } from './services/weeklyRankingService.js';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/stock', stockRoutes);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`AimingView API running on port ${PORT}`);
  warmWeeklyRankingCache();
});
