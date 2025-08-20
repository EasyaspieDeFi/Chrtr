import { Router } from "express";
const router = Router();

router.get("/config", (req, res) => {
  res.json({
    supported_resolutions: ["1","5","15","60","240","1D"],
    supports_group_request: false,
    supports_marks: false,
    supports_timescale_marks: false,
    supports_time: true,
  });
});

router.get("/time", (req, res) => {
  res.send(String(Math.floor(Date.now() / 1000)));
});

router.get("/symbols", (req, res) => {
  const { symbol = "ETHUSD:coingecko" } = req.query;
  res.json({
    name: symbol, ticker: symbol, description: symbol,
    type: "crypto", session: "24x7",
    exchange: "chrtr", listed_exchange: "chrtr",
    timezone: "Etc/UTC", minmov: 1, pricescale: 100,
    has_intraday: true, supported_resolutions: ["1","5","15","60","240","1D"],
    volume_precision: 2, data_status: "streaming",
  });
});

router.get("/search", (req, res) => {
  const { query = "" } = req.query;
  res.json([{ symbol: query, full_name: query, description: query, ticker: query, type: "crypto", exchange: "chrtr" }]);
});

router.get("/history", (req, res) => {
  res.json({ s: "no_data", nextTime: 0 });
});

export default router;
