import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import tvRoutes from "./routes/tv.js";
import marketPairsRoutes from "./routes/marketPairs.js";
import tokenStatisticsRoutes from "./routes/tokenStatistics.js";
import tokenDayDataRoutes from "./routes/tokenDayData.js";
import searchRoutes from "./routes/search.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Serve charting_library static files from root path (for TradingView iframe)
// TradingView's internal iframe resolves library_path relative to datafeed URL origin
const chartingLibraryPath = path.join(__dirname, "..", "public", "charting_library");
app.use("/charting_library", (req, res, next) => {
  // Set CORS headers for charting_library files
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  next();
}, express.static(chartingLibraryPath));

app.get("/", (req, res) => res.json({ ok: true, name: "chrtr-backend", version: "1.0.0" }));

// Serve tokenlist files from public folder
const publicPath = path.join(__dirname, "..", "public");
app.get("/tokenlist.json", (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.sendFile(path.join(publicPath, "tokenlist.json"), (err) => {
    if (err) {
      console.error('Error serving tokenlist.json:', err);
      res.status(404).json({ error: 'tokenlist.json not found' });
    }
  });
});
app.get("/joe.tokenlist.json", (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.sendFile(path.join(publicPath, "joe.tokenlist.json"), (err) => {
    if (err) {
      console.error('Error serving joe.tokenlist.json:', err);
      res.status(404).json({ error: 'joe.tokenlist.json not found' });
    }
  });
});

app.use("/api/tv", tvRoutes);

// Mount API v1 routes
app.use("/api/v1/market", marketPairsRoutes);
app.use("/api/v1/stats", tokenStatisticsRoutes);
app.use("/api/v1/token_info", tokenDayDataRoutes);
app.use("/api/v1/search", searchRoutes);

app.use((req, res) => res.status(404).json({ error: "Not found" }));
app.use((err, req, res, next) => { console.error("Unhandled error:", err); res.status(500).json({ error: "Internal server error" }); });

app.listen(PORT, "0.0.0.0", () => console.log(`chrtr backend listening on :${PORT}`));
