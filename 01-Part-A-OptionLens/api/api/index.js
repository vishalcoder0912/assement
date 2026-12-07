const {createApp} = require('../dist/app');

let appPromise;
function getApp() {
  if (!appPromise) appPromise = createApp();
  return appPromise;
}

module.exports = async function handler(req, res) {
  // Vercel serves this function under /api, while Nest routes are root-relative.
  if (req.url === '/api' || req.url.startsWith('/api?')) req.url = '/';
  else if (req.url.startsWith('/api/')) req.url = req.url.slice(4);
  try {
    const app = await getApp();
    app.getHttpAdapter().getInstance()(req, res);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json');
    }
    res.end(JSON.stringify({message: 'API initialization failed'}));
  }
};
