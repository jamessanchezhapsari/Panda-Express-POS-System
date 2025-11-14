import express from 'express';
import pkg from '@vitalets/google-translate-api';
const { translate } = pkg;

const router = express.Router();

router.post('/batch', async (req, res) => {
  try {
    const { texts, target } = req.body;

    if (!Array.isArray(texts)) {
      return res.status(400).json({ error: 'texts must be an array' });
    }

    const translations = await Promise.all(
      texts.map(async (text) => {
        const result = await translate(text, { to: target || 'en' });
        return result.text;
      })
    );

    res.json({ translations });
  } catch (error) {
    console.error('[server] Translation error:', error);
    res.status(500).json({ error: 'Translation failed' });
  }
});

export default router;
