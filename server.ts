import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import * as cheerio from "cheerio";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Proxy for Scraper
  app.post("/api/scrape", async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "URL is required" });

    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36"
        }
      });
      
      if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.statusText}`);
      
      const html = await response.text();
      const $ = cheerio.load(html);
      
      // Remove scripts and styles
      $("script, style, nav, footer, noscript").remove();
      
      // Extract meaningful text
      const title = $("title").text();
      const metaDescription = $('meta[name="description"]').attr("content") || "";
      const h1s = $("h1").map((_, el) => $(el).text()).get().join("\n");
      const h2s = $("h2").map((_, el) => $(el).text()).get().join("\n");
      const paragraphs = $("p").map((_, el) => $(el).text()).get().slice(0, 10).join("\n");
      
      const content = `
        Title: ${title}
        Description: ${metaDescription}
        Main Headings: ${h1s}
        Sub Headings: ${h2s}
        Sample Content: ${paragraphs}
      `.trim();

      res.json({ content, title, url });
    } catch (error) {
      console.error("Scrape error:", error);
      res.status(500).json({ error: "Failed to analyze website. Please check the URL or enter details manually." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
