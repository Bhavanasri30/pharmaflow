const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { initSocket } = require('./socket/socket');
const config = require('./config/env');
const logger = require('./utils/logger');

const startServer = async () => {
  try {
    // 1. Connect to Database
    await connectDB();

    // 2. Create HTTP Server & initialize Socket.IO
    const server = http.createServer(app);
    initSocket(server, config.clientUrl);

    // 3. Listen on Port
    server.listen(config.port, () => {
      logger.info(`=======================================================`);
      logger.info(`🚀 PharmaFlow Operations Backend running on port ${config.port}`);
      logger.info(`📡 Socket.IO Real-Time Engine Active`);
      logger.info(`🏥 API Entrypoint: http://localhost:${config.port}/api/dashboard`);
      logger.info(`=======================================================`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      logger.info('SIGTERM signal received: closing HTTP server');
      server.close(() => {
        logger.info('HTTP server closed');
      });
    });
  } catch (error) {
    logger.error(`Fatal Startup Error: ${error.message}`);
    process.exit(1);
  }
};

startServer();
