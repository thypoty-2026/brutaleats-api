import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

import restaurantRouter from './routes/restaurantRoutes.js';
import menuItemRouter from './routes/menuItemRoutes.js';
import orderRouter from './routes/orderRoutes.js';
import reviewRouter from './routes/reviewRoutes.js';
import driverRouter from './routes/driverRoutes.js';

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
app.use('/api', reviewRouter);
app.use('/api', driverRouter);

// Test route
app.get('/api/health', (req, res) => {
  res.json({ success: true, data: 'API is running' });
});

// TODO: import your routers from ./routes and use them here
// TODO: add the "Route not found" handler
// TODO: add your error handler (it must be last)

// Connect to MongoDB, then start the server
try {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected');
  app.listen(PORT, () => console.log(`Server: http://localhost:${PORT}`));
} catch (error) {
  console.error('MongoDB connection failed:', error.message);
  process.exit(1);
}
