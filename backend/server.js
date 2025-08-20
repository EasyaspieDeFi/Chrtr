import express from "express";
import cors from "cors";
import tvRoutes from "./routes/tv.js";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => res.json({ ok: true, name: "chrtr-backend", version: "1.0.0" }));

app.use("/api/tv", tvRoutes);

app.use((req, res) => res.status(404).json({ error: "Not found" }));
app.use((err, req, res, next) => { console.error("Unhandled error:", err); res.status(500).json({ error: "Internal server error" }); });

app.listen(PORT, "0.0.0.0", () => console.log(`chrtr backend listening on :${PORT}`));
