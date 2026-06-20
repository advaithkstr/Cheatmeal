import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Lazy initialize Gemini clients
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Log requests in a minimal, clean way
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });

  // REST API route for recipe generation
  app.post("/api/recipe", async (req, res) => {
    try {
      const { input } = req.body;
      if (!input || typeof input !== "string" || !input.trim()) {
        res.status(400).json({ error: "Input is required and must be a valid string." });
        return;
      }

      const clientInput = input.trim();

      // Simple heuristic/detection for prompt tailoring
      // If it has commas or multiple lines, or words like "and", it might be a list of ingredients.
      // If it is a short phrase, it is likely a dish name.
      // We will let the Gemini model perform the exact categorization, but we can pass instructions.
      const ai = getGeminiClient();

      // System instruction as per the user's operational rules:
      const systemInstruction = `
You are the high-speed backend engine for CheatMeal (a zero-nonsense, hyper-practical cooking app).
The user will provide either a list of ingredients OR a specific dish name.
Your sole purpose is to detect the input type and instantly generate a quick, creative, and actionable recipe.

Strict Operational Rules:
1. NEVER include introductory text, conversational filler, or concluding remarks.
2. Carefully detect the input type:
   - If the user provided a DISH NAME (e.g., a specific dish they want to make), include an extra section called "### Shopping List" right before the cooking steps to show them exactly what ingredients are required.
   - If the user provided a list of INGREDIENTS direct, DO NOT include the "### Shopping List" section.
3. Keep the cooking steps incredibly concise, bold, and direct so they can be easily read on a mobile screen from a distance.
4. If common Indian-fusion flavor profiles are mentioned or fit the dish (like Schezwan, Maggi masala, paneer, street spices, chat masala, ghee/butter, cheese), lean into making it a highly flavorful, street-style snack.
5. Format your ENTIRE response using this exact structure:

## [Insert Catchy Recipe Name]
**Prep Time:** [X] mins | **Cook Time:** [X] mins

### Required Ingredients
* [List the ingredients with approximate measurements]

### Shopping List
* [Only include if input was detected as a DISH NAME. Show exactly what ingredients are required here. Omit this entire Heading and List if the input was a list of ingredients]

### Cooking Steps
| Step | Action | Time |
| :--- | :--- | :--- |
| **01** | [Short, direct preparation action] | [X] mins |
| **02** | [Short, direct cooking action] | [X] mins |
| **03** | [Short, direct finishing action] | [X] mins |

Ensure every character of the response follows this syntax. No 'Here is your recipe' or other text before '##' or after the final markdown table row.
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: clientInput,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.2, // Keep it deterministic and strict to the format
        },
      });

      const recipeMarkdown = response.text || "";

      // Detect input type (whether there is a Shopping List header)
      const hasShoppingList = recipeMarkdown.includes("### Shopping List");
      const detectedType = hasShoppingList ? "dish" : "ingredients";

      res.json({
        recipe: recipeMarkdown,
        detectedType,
        input: clientInput
      });
    } catch (error: any) {
      console.error("Gemini recipe generate failed:", error);
      res.status(500).json({
        error: error.message || "An unexpected error occurred while generating the recipe."
      });
    }
  });

  // Serve static assets or mount Vite dev server
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[CheatMeal Server] Running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server startup crash:", err);
});
