const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  console.log('🔧 Setting up proxy middleware...');
  
  // Proxy all /api requests to backend
  const proxyMiddleware = createProxyMiddleware({
    target: 'http://localhost:3001',
    changeOrigin: true,
    secure: false,
    logLevel: 'debug',
    onProxyReq: (proxyReq, req, res) => {
      console.log(`[PROXY] ${req.method} ${req.url} -> http://localhost:3001${req.url}`);
    },
    onProxyRes: (proxyRes, req, res) => {
      console.log(`[PROXY RESPONSE] ${req.url} -> ${proxyRes.statusCode}`);
    },
    onError: (err, req, res) => {
      console.error('[PROXY ERROR]', err.message);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Proxy error', message: err.message });
      }
    }
  });
  
  app.use('/api', proxyMiddleware);
  
  console.log('✅ Proxy middleware configured for /api -> http://localhost:3001');
};

