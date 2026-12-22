import express, { Request, Response, NextFunction } from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import routes from "./routes/index.js";

export const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN.split(","), methods: ["GET", "POST"] }));
app.use(express.json({ limit: "10kb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 120 }), routes);
app.get("/health", (_q, s) => void s.json({ ok: true }));
app.use((_q, s) => void s.status(404).json({ error: "Not found" }));
app.use((err: Error, _q: Request, s: Response, _n: NextFunction) => {
  console.error(err);
  s.status(500).json({ error: "Something went wrong on the server." });
});
