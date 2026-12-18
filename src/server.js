require('dotenv').config({ quiet: true });
const createApp = require('./app');
const { logger } = require('./utils/logger');

const port = Number(process.env.PORT) || 3000;
createApp().then((app) => app.listen(port, () => logger.info({ port }, 'crs-api listening')))
  .catch((err) => { logger.fatal({ err }, 'failed to start'); process.exit(1); });
