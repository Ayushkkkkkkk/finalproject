import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { prismaService } from './prisma/prisma.service';

// Import routes
import authRoutes from './auth/auth.controller';
import usersRoutes from './users/users.controller';
import resourcesRoutes from './resources/resources.controller';
import bookingsRoutes from './bookings/bookings.controller';
import analyticsRoutes from './analytics/analytics.controller';
import {
  autoCompleteExpiredBookings,
  autoExpireStalePendingBookings
} from './bookings/bookings.service';

// Load environment variables
dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3001;
let bookingStatusScheduler: ReturnType<typeof setInterval> | null = null;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', message: 'Smart Campus API is running' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/resources', resourcesRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/analytics', analyticsRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handler
app.use((err: any, req: Request, res: Response, next: any) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Start server
async function startServer() {
  try {
    // Connect to database
    await prismaService.onModuleInit();
    console.log('✓ Database connected');

    // Auto-complete approved bookings once their endTime has passed.
    bookingStatusScheduler = setInterval(async () => {
      try {
        const updatedCount = await autoCompleteExpiredBookings();
        const expiredPendingCount = await autoExpireStalePendingBookings();
        if (updatedCount > 0) {
          console.log(`✓ Auto-completed ${updatedCount} expired booking(s)`);
        }
        if (expiredPendingCount > 0) {
          console.log(`✓ Auto-expired ${expiredPendingCount} stale pending booking(s)`);
        }
      } catch (error) {
        console.error('Booking auto-completion failed:', error);
      }
    }, 60 * 1000);

    // Start HTTP server
    app.listen(PORT, () => {
      console.log(`✓ Server running on http://localhost:${PORT}`);
      console.log(`✓ API endpoints available at http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down gracefully...');
  if (bookingStatusScheduler) {
    clearInterval(bookingStatusScheduler);
  }
  await prismaService.onModuleDestroy();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\nShutting down gracefully...');
  if (bookingStatusScheduler) {
    clearInterval(bookingStatusScheduler);
  }
  await prismaService.onModuleDestroy();
  process.exit(0);
});

// Start the server
startServer();
