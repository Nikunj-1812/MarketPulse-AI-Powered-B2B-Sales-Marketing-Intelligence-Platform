import http from 'node:http';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './database/connect.js';
import { initializeSocketServer } from './sockets/socketServer.js';
import { scanUpcomingTasksForNotifications } from './modules/tasks/task.service.js';

async function bootstrap() {
  await connectDatabase();

  const app = createApp();
  const httpServer = http.createServer(app);
  const io = initializeSocketServer(httpServer);

  app.set('io', io);

  // Check approaching due-date tasks gently every 10 minutes
  const reminderTimer = setInterval(() => {
    scanUpcomingTasksForNotifications().catch((err) => {
      console.error('[Tasks] Upcoming task reminder check failed:', err.message);
    });
  }, 10 * 60 * 1000);
  reminderTimer.unref();

  httpServer.listen(env.PORT, () => {
    console.log(
      `[Server] MarketPulse API listening on http://localhost:${env.PORT}/api (and ${env.API_PREFIX}) [${env.NODE_ENV}]`
    );
  });

  const shutdown = async (signal) => {
    console.log(`[Server] Received ${signal}. Closing server gracefully...`);
    clearInterval(reminderTimer);
    io.close();
    httpServer.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[Server] Startup failed:', err);
  process.exit(1);
});
