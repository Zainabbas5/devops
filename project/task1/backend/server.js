const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
const morgan = require('morgan');

dotenv.config();

// Fail fast with a clear message instead of a confusing crash further down.
const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET', 'PORT'];
const missingEnv = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missingEnv.length) {
  console.error(`Missing required .env key(s): ${missingEnv.join(', ')}`);
  console.error('Add them to backend/.env before starting the server.');
  process.exit(1);
}

const app = express();

/* ── Security & logging ──────────────────────────────────────────── */
app.use(helmet());
app.use(morgan('dev'));

/* ── Core middleware ─────────────────────────────────────────────── */
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map(s => s.trim());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '5mb' })); // allow canvas thumbnail payloads

/* ── Routes ──────────────────────────────────────────────────────── */
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/projects',  require('./routes/projects'));
app.use('/api/plants',    require('./routes/plants'));
app.use('/api/estimates', require('./routes/estimates'));
app.use('/api/ai',         require('./routes/ai'));
app.use('/api/maintenance', require('./routes/maintenance'));
app.use('/api/climate',     require('./routes/climate'));

app.get('/api/health', (_req, res) =>
  res.json({ status: 'OK', timestamp: new Date().toISOString() })
);

/* ── 404 catch-all ───────────────────────────────────────────────── */
app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));

/* ── Global error handler ────────────────────────────────────────── */
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal server error' });
});

/* ── Database + start ────────────────────────────────────────────── */
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(process.env.PORT, () =>
      console.log(`Server running on port ${process.env.PORT}`)
    );
  })
  .catch((err) => {
    console.error(`MongoDB connection failed: ${err.message}`);
    console.error(`Check that MongoDB is running and MONGO_URI in backend/.env is correct.`);
    process.exit(1);
  });
