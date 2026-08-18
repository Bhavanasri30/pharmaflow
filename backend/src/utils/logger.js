const logger = {
  info: (msg, meta = '') => {
    console.log(`\x1b[36m[INFO]\x1b[0m ${new Date().toISOString()} - ${msg}`, meta ? meta : '');
  },
  warn: (msg, meta = '') => {
    console.log(`\x1b[33m[WARN]\x1b[0m ${new Date().toISOString()} - ${msg}`, meta ? meta : '');
  },
  error: (msg, meta = '') => {
    console.error(`\x1b[31m[ERROR]\x1b[0m ${new Date().toISOString()} - ${msg}`, meta ? meta : '');
  },
  decision: (what, why, impact) => {
    console.log(`\x1b[35m[🧠 PHARMAFLOW DECISION]\x1b[0m ${what} | Why: ${why} | Impact: ${impact}`);
  },
  event: (eventType, payload) => {
    console.log(`\x1b[32m[⚡ WAREHOUSE EVENT]\x1b[0m ${eventType}`, payload || '');
  }
};

module.exports = logger;
