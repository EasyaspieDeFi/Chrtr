# chrtr

gcloud app deploy


# Start 4 worker processes
$ pm2 start npm server.js -i 4 -- start
# Auto-detect number of available CPUs and start that many worker processes
$ pm2 start npm server.js -i max -- start

Once running, the application can be scaled like so:

# Add 3 more workers
$ pm2 scale server.js +3
# Scale to a specific number of workers
$ pm2 scale server.js 2


pm2 start npm server.js -i max -- start && pm2 monit
pm2 delete all