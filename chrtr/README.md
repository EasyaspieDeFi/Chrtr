# Start
npm run start

# Build
npm run build

# Upload to server
Copy paste the `build` folder to the root of the website and make sure server.js is active

# Add pairs/chart
In the `build` folder edit the `tokenlist.json` and add the pair 

# Files
`assets`

# Misc
Make sure to change the analytics code in `public/index.html`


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


--

# Cloudflare firewall blocklist
There are a few IP addresses I recommend blocking in CloudFlare since it seems like they have done some heavy scraping in the past. We don't like scrapers!

- 195.167.134.18
- 122.181.210.57
- 76.190.215.29
- 87.222.216.197
- 71.39.80.150
- 91.65.173.49
- 194.94.198.23
- 47.242.23.88
- 24.130.101.20
- 70.170.82.224
- 72.78.234.36
- 102.89.2.57 2600:8801:2083:4d00:ede2:4601:7a50:d971     
- 2a00:23c4:2811:6501:8460:6722:d4a8:31c6

## Other important things:
Have port `3001` open on the server this is the port where `express.js` runs on. Can be changed in `backend/server.js` L35. Opens up `api/v1/...` for the API calls. See `backend/server.js`

```
/api/v1/candles
/api/v1/market
/api/v1/token_info
/api/v1/toppairs
/api/v1/stats
```

 - **Assets** 
	- **CSS**
	Styling of the entire application
		- App.css
		- Flexboxgrid.css (http://flexboxgrid.com/)
	- **Images** 
		- ...
	
 - ****Components****
Functional components powering the application.
	- **Preload**
	Contains the visuals of the application while it's in loading state.
		- Preload.js
	- **Search**
	Contains the files for the searchbar. Searchbar is powered by `tokenList.json`. Tokenlist is passed in PriceFetcher.js `<Searchbar  searchList={tokenList}/>`
		- Search.js
	- **TradingView**
	Files for TradingView Lightweight chart (https://github.com/tradingview/lightweight-charts). Charts.jsx is powered by `tokenList.json`. Tokens which are not listed in are still accessible by entering the trade pair in the searchbar (`?symbol=0x`) but no chart will show until it's listed in `tokenList.json`.
		- Chart.jsx
		- TimeFrame.jsx

	**Main entry point for the application, contains all components.**
	- PriceFetcher.js
	
 - **Config**
Default `baseurl` is `https://chrtr.io` in development switch to `http://localhost:3001` so calls are made through the local backend express.js server and otherwise you'll get `CORS` errors. Deploy with `baseurl` always as `chrtr.io` obviously.
	- baseurl.js
	
 - **Utils**
	- **Controllers**
		- request.js
			- Contains: `getMarketPairData`, `getTokenInfo`, `getPairStats`, `getTokenList`, `getJoeTokenList`
	- **Helpers**
		- formatmoney.js
			- Money formatter.
		- helpers.js
			- Contains: `currencyFormatter`, `currencyFormattervolume`, `decimalFormatter`, `refreshList`, `displayList`
			- `refreshList` and `displayList` are config settings for the config menu
		- localstorage.js
			- Contains: `loadStorageState`, `setStorageState`, `removeStorageState` used to set bookmarks, custom address labels and settings in localStorage.
	- **Static**
		- reversedPairs.js
			- Pairs are reversed on Chrtr, subgraphs ouputs e.g. **MIM/SB** but we're interested in **SB/MIM** for some pairs since it's a more common base/quote pair. 

