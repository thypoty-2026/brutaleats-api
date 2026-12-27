import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

import restaurantRouter from './routes/restaurantRoutes.ts';
import menuItemRouter from './routes/menuItemRoutes.ts';
import driverRouter from './routes/driverRoutes.ts';
import orderRouter from './routes/orderRoutes.ts';
import reviewRouter from './routes/reviewRoutes.ts';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
// TODO: add your logger middleware

// Routes
app.use('/api/restaurants', restaurantRouter);
app.use('/api/menu-items', menuItemRouter);
app.use('/api/orders', orderRouter);
app.use('/api', driverRouter);
app.use('/api', reviewRouter);

// Test route
app.get('/api/health', (req, res) => {
  res.json({ success: true, data: 'API is running' });
});

// TODO: import your routers from ./routes and use them here
// TODO: add the "Route not found" handler
// TODO: add your error handler (it must be last)

// Connect to MongoDB, then start the server
try {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is missing. Copy .env.example to .env first.');
  await mongoose.connect(uri);
  console.log('MongoDB connected');
  app.listen(PORT, () => console.log(`Server: http://localhost:${PORT}`));
} catch (error) {
  console.error('MongoDB connection failed:', (error as Error).message);
  process.exit(1);
}
