import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { evaluationsRouter } from './routes/evaluations.js';
import { healthRouter } from './routes/health.js';
import { tracesRouter } from './routes/traces.js';

const app = express();
const PORT = process.env.PORT ?? 3001;
const CLIENT_URL = process.env.CLIENT_URL ?? 'http://localhost:5173';

const allowedOrigins = [
  CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
];

app.use(
  cors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 200,
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/', (_req, res) => {
  res.json({
    service: 'calibrate-api',
    health: '/api/v1/health',
    evaluations: '/api/v1/evaluations',
  });
});

app.use('/api/v1', healthRouter);
app.use('/api/v1', evaluationsRouter);
app.use('/api/v1', tracesRouter);

app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Calibrate API listening on port ${PORT}`);
  console.log(`LLM: gemini-2.5-flash`);
  if (CLIENT_URL) {
    console.log(`CORS client origin: ${CLIENT_URL}`);
  }
});
