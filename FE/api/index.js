const app = require('../backend/server');

module.exports = async (req, res) => {
  if (typeof app.ensureReady === 'function') {
    await app.ensureReady();
  }
  return app(req, res);
};
