import express from "express";
import Translate from "@google-cloud/translate";

// Create Google Translate client (will throw if key is missing when used)
const translate = new Translate.v2.Translate({
  key: process.env.GOOGLE_API_KEY || undefined, // API key stored in env
});

const router = express.Router();

router.post("/batch", async (req, res) => {
  const start = Date.now();
  // Minimal request debug info (avoid logging PII/content in production)
  const debug =
    req.query.debug === "true" || process.env.NODE_ENV !== "production";

  try {
    const { texts, targetLang } = req.body ?? {};

    if (!process.env.GOOGLE_API_KEY) {
      const msg = "Missing GOOGLE_API_KEY on server";
      console.error("[translate] ENV ERROR:", msg);
      return res.status(500).json({ error: msg });
    }

    if (!texts || !Array.isArray(texts)) {
      return res.status(400).json({ error: "texts must be an array" });
    }

    if (texts.length === 0) {
      return res.json([]);
    }

    if (!targetLang || typeof targetLang !== "string") {
      return res
        .status(400)
        .json({ error: "targetLang must be a language code string" });
    }

    if (debug)
      console.debug("[translate] Request received", {
        count: texts.length,
        targetLang,
      });

    // Batch translate array of strings
    const [translations] = await translate.translate(texts, targetLang);

    // If Google returns a single string (happens when array length = 1)
    const fixed = Array.isArray(translations) ? translations : [translations];

    if (debug)
      console.debug("[translate] Translated", {
        durationMs: Date.now() - start,
      });

    // Always respond with JSON
    return res.json({ translations: fixed });
  } catch (err: any) {
    // Provide richer logging and error responses. Never leak sensitive data in production.
    console.error("[translate] Error:", err && err.message ? err.message : err);

    const safeResponse: any = { error: "translation failed" };
    if (process.env.NODE_ENV !== "production") {
      safeResponse.details = err && err.message ? err.message : String(err);
      if (err && err.stack) safeResponse.stack = err.stack;
    }

    // Ensure JSON response even on unexpected failures
    return res.status(500).json(safeResponse);
  }
});

export default router;
