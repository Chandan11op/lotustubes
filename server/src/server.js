import { ENV } from './config/env.js';
import { initStorage } from './db/store.js';
import { createApp } from './app.js';

async function bootstrap() {
  const status = await initStorage();
  const app = createApp();

  app.listen(ENV.port, () => {
    console.log(
      `Lotus Tubes API running on http://localhost:${ENV.port} (storage: ${status.storage}, dbConnected: ${status.dbConnected})`
    );
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Lotus Tubes API:', err);
  process.exit(1);
});
