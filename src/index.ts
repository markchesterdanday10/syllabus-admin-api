import 'reflect-metadata';
import express from 'express';
import logger from '@utils/logger.utils';
import rest from '@rest/index';

const PORT: number = 3000;

async function initializeServer(): Promise<void> {
  try {
    logger.info('Initializing server...');

    const app = express();

    rest(app);

    logger.info('Starting server on port %d', PORT);
    app.listen(PORT, () => {
      logger.info('SERVER SUCCESSFULLY STARTED ON PORT CHESTER %d', PORT);
      logger.warn('This is a test warning log');
      logger.debug('This is a test debug log');
      logger.error('This is a test error log');
    });
  } catch (error) {
    console.error('Failed to initialize server:', error);
    process.exit(1);
  }
}

initializeServer();
