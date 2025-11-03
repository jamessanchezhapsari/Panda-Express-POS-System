import express from "express";

const router = express.Router();

// Proxy images from Panda Express CDN
router.get("/:filename", async (req, res) => {
  try {
    const filename = req.params.filename;
    const url = `https://nomnom-files.pandaexpress.com/global/assets/modifiers/${filename}`;

    const response = await fetch(url);

    if (!response.ok) {
      return res.status(404).json({ error: "Image not found" });
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Set appropriate content type
    const contentType = response.headers.get("content-type") || "image/png";
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=86400"); // Cache for 24 hours

    res.send(buffer);
  } catch (error) {
    console.error("Error proxying image:", error);
    res.status(500).json({ error: "Failed to fetch image" });
  }
});

export default router;
