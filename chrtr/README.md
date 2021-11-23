# Start
npm run start

# Build
npm run build

# Upload to server
Copy paste the `build` folder to the root of the website and make sure server.js is active

# Add pairs/chart
In the `build` folder edit the `tokenlist.json` and add the pair 


```        
{
    "name": "PAIR/PAIR",
    "address": "0x00000",
    "exchange": "trader joe",
    "pair": [
        "0x00000",
        "0x00000"
    ],
    "icons": [
        "",
        ""
    ]
}
```

# e.g.

    Name = Name of the coin (e.g. JOE/WAVAX)
    Address = the pair address (e.g. 0x454e67025631c065d3cfad6d71e6892f74487a15) `https://chrtr.io/?symbol=0x454e67025631c065d3cfad6d71e6892f74487a15`
    exchange = exchange its listed at  (optional)
    pair = base/quote address (e.g for JOE/WAVAX) -> `0x6e84a6216ea6dacc71ee8e6b0a5b7322eebc0fdd` - `0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7`
    icons = base/quote pair icons