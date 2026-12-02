import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

app.listen(env.port, '0.0.0.0', () => {
  console.log(
    `[CareerPilot AI] API server listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`,
  );
});
