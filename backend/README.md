# chrtr

`npm install`
`run server.js`
open port `3001` in nginx to access `chrtr.io/api/v1/...` the `express.js` server runs on port `3001` see `server.js`

# Start 4 worker processes
`$ pm2 start npm server.js -i 4 -- start`
# Auto-detect number of available CPUs and start that many worker processes
`$ pm2 start npm server.js -i max -- start`

Once running, the application can be scaled like so:

# Add 3 more workers
`$ pm2 scale server.js +3`
# Scale to a specific number of workers
`$ pm2 scale server.js 2`


`pm2 start npm server.js -i max -- start && pm2 monit`
`pm2 delete all`