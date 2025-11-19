import express from 'express';
import Translate from "@google-cloud/translate";

// Create Google Translate client
const translate = new Translate.v2.Translate({
  key: process.env.GOOGLE_API_KEY,  // API key stored in env
});

const router = express.Router();

router.post("/batch", async (req, res) => {
  try {
    const { texts, targetLang } = req.body;

    if (!texts || !Array.isArray(texts)) {
      return res.status(400).json({ error: "texts must be an array" });
    }

    if (texts.length === 0) {
      return res.json([]);
    }

    // Batch translate array of strings
    const [translations] = await translate.translate(texts, targetLang);

    // If Google returns a single string (happens when array length = 1)
    const fixed = Array.isArray(translations)
      ? translations
      : [translations];

    res.json(fixed);
  } catch (err) {
    console.error("Google Translate error:", err);
    res.status(500).json({ error: "translation failed" });
  }
});

export default router;