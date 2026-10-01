import { createApp } from './app';
import { env } from './config/env';
import { logger } from './config/logger';

createApp().listen(env.PORT, () => logger.info({ port: env.PORT }, 'API listening'));