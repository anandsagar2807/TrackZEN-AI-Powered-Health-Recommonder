import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Proxy to external ML model (Render) or local backend
  app.post("/api/predict", async (req, res) => {
    // Use local backend for development, or fallback to Render
    const backendUrl = process.env.BACKEND_URL || "http://localhost:8000/predict";
    try {
      const { assessment, data } = req.body || {};
      
      // Send in the format the Python backend expects
      const payload = { assessment, data };

      console.log(`[Proxy] Forwarding ${assessment} prediction to ${backendUrl}`);
      
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 30000);
      
      const upstream = await fetch(backendUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(t);

      const text = await upstream.text();
      console.log(`[Proxy] Response: ${text.substring(0, 200)}...`);
      
      let json: any;
      try {
        json = JSON.parse(text);
      } catch {
        json = { raw: text };
      }

      if (!upstream.ok) {
        console.error(`[Proxy] Upstream error: ${upstream.status}`);
        return res
          .status(upstream.status)
          .json({
            error: "Upstream error",
            status: upstream.status,
            data: json,
          });
      }

      return res.json(json);
    } catch (e: any) {
      console.error(`[Proxy] Failed: ${e?.message}`);
      return res
        .status(500)
        .json({ error: "Proxy failed", message: e?.message || String(e) });
    }
  });

  return app;
}
