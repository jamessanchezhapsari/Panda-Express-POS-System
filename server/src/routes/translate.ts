import express from 'express';

const router = express.Router();

router.post('/batch', async (req, res) => {
  try {
    const { texts, targetLang } = req.body; // texts is an array
    
    const response = await fetch("https://libretranslate.com/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: texts,
        source: "auto",
        target: targetLang
      }),
    });

    const data = await response.json() as any;
    res.json(data.translatedText);

  } catch (error) {
    console.error("Translation error:", error);
    res.status(500).json({ error: "Translation failed" });
  }
});

export default router;