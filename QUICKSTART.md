# Quick Start Guide

## Important: Both servers must be running!

TradingView loads resources from the backend server, so **both the frontend AND backend must be running**.

## Step-by-Step:

### 1. Start the Backend Server (Terminal 1)
```bash
cd backend
npm start
```
You should see: `chrtr backend listening on :3001`

### 2. Start the Frontend Server (Terminal 2)
```bash
npm start
```
The browser should open automatically at `http://localhost:3000`

### 3. Verify Both Are Running
- Backend: http://localhost:3001 (should show `{"ok":true,"name":"chrtr-backend","version":"1.0.0"}`)
- Frontend: http://localhost:3000 (should show the React app)

## Troubleshooting

### Error -102: Browser connection failed
- **Cause**: Backend server is not running
- **Fix**: Start the backend server (step 1 above)

### No console logs
- Check that both servers are running
- Check browser console for errors
- Verify files are loading in Network tab

### Chart not loading
- Make sure backend is serving files at `http://localhost:3001/charting_library/`
- Check browser console for specific error messages
- Verify the React dev server proxy is working (check Network tab for `/api/tv` requests)

