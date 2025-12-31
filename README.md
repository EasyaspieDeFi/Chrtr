# Chrtr - Ethereum Virtual Machine Token Charts

A React application that displays token trading charts using TradingView Pro API for Ethereum Virtual Machine blockchains.

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn

## Setup

1. Install frontend dependencies:
```bash
npm install
```

2. Install backend dependencies:
```bash
cd backend
npm install
cd ..
```

3. Copy charting_library to public folder (if not already done):
```bash
# On Windows (Git Bash)
cp -r charting_library/charting_library/charting_library public/charting_library

# On Linux/Mac
cp -r charting_library/charting_library/charting_library public/charting_library
```

## Running Locally

1. Start the backend server (in one terminal):
```bash
cd backend
npm start
```
The backend will run on `http://localhost:3001`

2. Start the React development server (in another terminal):
```bash
npm start
```
The frontend will run on `http://localhost:3000` and automatically open in your browser.

## Project Structure

- `src/` - React application source code
- `public/` - Static files including TradingView charting library
- `backend/` - Express.js backend server
  - `routes/tv.js` - TradingView UDF API endpoints
  - `server.js` - Main server file
- `charting_library/` - TradingView Pro library files

## Features

- TradingView Pro chart integration
- Support for Ethereum Virtual Machine tokens
- Real-time candle data from Dexscreener and CoinGecko APIs
- Dark theme UI

## API Endpoints

The backend provides TradingView UDF-compatible endpoints:

- `GET /api/tv/config` - Chart configuration
- `GET /api/tv/time` - Server time
- `GET /api/tv/symbols` - Symbol information
- `GET /api/tv/history` - Historical candle data
- `GET /api/tv/search` - Symbol search

## Building for Production

```bash
npm run build
```

The built files will be in the `build/` directory.

