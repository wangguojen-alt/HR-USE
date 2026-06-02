import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for Gemini content generation
  app.post("/api/gemini/generate", async (req, res) => {
    try {
      const { prompt, systemInstruction, userApiKey } = req.body;
      
      // Use client-provided API Key if present, otherwise fall back to server's env
      const resolvedApiKey = userApiKey || process.env.GEMINI_API_KEY;
      
      if (!resolvedApiKey || resolvedApiKey === "MY_GEMINI_API_KEY") {
        return res.status(400).json({ 
          error: "尚未偵測到有效的 API Key。請在 UI 右上角的「🔑 設定個人 API Key」處輸入您的個人 Gemini API Key 啟用此功能。" 
        });
      }

      // Initialize modern @google/genai SDK on server side with User-Agent
      const ai = new GoogleGenAI({
         apiKey: resolvedApiKey,
         httpOptions: {
           headers: {
             'User-Agent': 'aistudio-build',
           }
         }
      });

      // Query Gemini model
      const configObj: any = {
        temperature: 0.85,
      };
      if (systemInstruction) {
        configObj.systemInstruction = systemInstruction;
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: configObj
      });

      return res.json({ text: response.text });
    } catch (error: any) {
      console.error("Gemini API server proxy error:", error);
      return res.status(500).json({ 
        error: error?.message || "GenAI API 呼叫失敗。請確認您的 API 金鑰是否正確且擁有訪問權限。" 
      });
    }
  });

  // Vite development middleware vs production static hosting
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Serve SPA index.html for other unhandled routes
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
