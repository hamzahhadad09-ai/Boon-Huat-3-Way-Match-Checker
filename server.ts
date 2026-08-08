import express from "express";
import path from "path";
import multer from "multer";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const app = express();
const PORT = 3000;
const upload = multer({ storage: multer.memoryStorage() });

app.use(express.json({ limit: "50mb" }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const FLASH_MODELS = [
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite"
];

const modelRequestTimestamps: Record<string, number[]> = {
  "gemini-3.6-flash": [],
  "gemini-3.5-flash": [],
  "gemini-3.1-flash-lite": []
};

let extractionRequestIndex = 0;
let pacingQueue: Promise<void> = Promise.resolve();

async function acquireModelWithPacing(): Promise<{ primaryModel: string; candidateModels: string[]; pacingStats: any }> {
  return new Promise((resolve) => {
    pacingQueue = pacingQueue.then(async () => {
      const WINDOW_MS = 60000;
      const MAX_PER_WINDOW = 5;

      const now = Date.now();

      // Clean expired timestamps
      for (const m of FLASH_MODELS) {
        if (!modelRequestTimestamps[m]) modelRequestTimestamps[m] = [];
        modelRequestTimestamps[m] = modelRequestTimestamps[m].filter(ts => now - ts < WINDOW_MS);
      }

      const primaryIndex = extractionRequestIndex % FLASH_MODELS.length;
      extractionRequestIndex++;

      const orderedCandidates = [
        ...FLASH_MODELS.slice(primaryIndex),
        ...FLASH_MODELS.slice(0, primaryIndex)
      ];

      let chosenModel: string | null = null;
      let delayMs = 0;

      // Find first candidate model with < 5 requests in last 60s
      for (const model of orderedCandidates) {
        if (modelRequestTimestamps[model].length < MAX_PER_WINDOW) {
          chosenModel = model;
          delayMs = 0;
          break;
        }
      }

      // If all models are currently at 5 requests in last 60s, find which model frees up earliest
      if (!chosenModel) {
        let minWait = Infinity;
        let earliestModel = orderedCandidates[0];

        for (const model of orderedCandidates) {
          const oldestTs = modelRequestTimestamps[model][0];
          const timeToWait = (oldestTs + WINDOW_MS) - Date.now() + 250; // 250ms buffer
          if (timeToWait < minWait) {
            minWait = timeToWait;
            earliestModel = model;
          }
        }

        chosenModel = earliestModel;
        delayMs = Math.max(0, minWait);
      }

      const reservedTimestamp = Date.now() + delayMs;
      modelRequestTimestamps[chosenModel].push(reservedTimestamp);

      console.log(`[RateLimiter] Assigned model: ${chosenModel}. Delay: ${(delayMs / 1000).toFixed(1)}s. Window usage: ${modelRequestTimestamps[chosenModel].length}/5`);

      if (delayMs > 0) {
        console.log(`[RateLimiter] Waiting ${(delayMs / 1000).toFixed(1)}s for trailing 60s window slot on ${chosenModel}...`);
        await new Promise(r => setTimeout(r, delayMs));
      }

      // Re-clean timestamps after delay
      const postDelayNow = Date.now();
      for (const m of FLASH_MODELS) {
        modelRequestTimestamps[m] = modelRequestTimestamps[m].filter(ts => postDelayNow - ts < WINDOW_MS);
      }

      const stats = FLASH_MODELS.map(m => ({
        model: m,
        count: modelRequestTimestamps[m].length,
        max: MAX_PER_WINDOW
      }));

      resolve({
        primaryModel: chosenModel,
        candidateModels: [chosenModel, ...orderedCandidates.filter(m => m !== chosenModel)],
        pacingStats: stats
      });
    });
  });
}

app.get("/api/pacing-status", (req, res) => {
  const WINDOW_MS = 60000;
  const now = Date.now();

  const models = FLASH_MODELS.map(m => {
    const active = (modelRequestTimestamps[m] || []).filter(ts => now - ts < WINDOW_MS);
    modelRequestTimestamps[m] = active;

    const count = active.length;
    const oldest = active[0];
    const secondsUntilNextSlot = count >= 5 && oldest ? Math.max(0, Math.ceil((oldest + WINDOW_MS - now) / 1000)) : 0;

    return {
      model: m,
      count,
      max: 5,
      secondsUntilNextSlot
    };
  });

  res.json({ models, windowSeconds: 60 });
});

app.post("/api/extract", upload.single("file"), async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.error("[Extraction] GEMINI_API_KEY is missing in environment");
      return res.status(500).json({ error: "Gemini API key is not configured on the server." });
    }

    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const { primaryModel, candidateModels } = await acquireModelWithPacing();
    console.log(`[Extraction] Request #${extractionRequestIndex} using primary model: ${primaryModel}`);

    const { mimetype, buffer, originalname } = req.file;
    const base64EncodeString = buffer.toString("base64");

    let resolvedMimeType = mimetype;
    if (!resolvedMimeType || resolvedMimeType === "application/octet-stream") {
      const ext = path.extname(originalname || "").toLowerCase();
      if (ext === ".pdf") resolvedMimeType = "application/pdf";
      else if (ext === ".jpg" || ext === ".jpeg") resolvedMimeType = "image/jpeg";
      else if (ext === ".png") resolvedMimeType = "image/png";
      else if (ext === ".webp") resolvedMimeType = "image/webp";
      else resolvedMimeType = "application/pdf";
    }

    const imagePart = {
      inlineData: {
        mimeType: resolvedMimeType,
        data: base64EncodeString,
      },
    };

    const textPart = {
      text: `You are an invoice data extraction assistant for Boon Huat Hardware & Supplies Pte Ltd, a small hardware and safety equipment supplier in Singapore.
You process supplier invoices submitted as PDF, JPEG, or PNG files — some are clean typed documents, others are scanned or handwritten.

Extract only what is visibly present on the document. Do not infer, guess, or auto-correct values you are not confident about.

Extract the requested fields. Rules:
1. If a field is missing, illegible, or not applicable, return null for that field — never leave it blank or invent a plausible-looking value.
2. If the PO Reference field says "N/A", is blank, or is missing entirely, set poReference to null and add "No PO reference found — possible new or unmatched supplier" to flags.
3. If any field was hard to read due to scan quality, handwriting, or image clarity, add a specific note to flags naming which field was uncertain, and lower confidenceScore accordingly.
4. Numbers must be extracted as plain numbers, no currency symbols or commas.
5. Do not perform any calculations, validations, or matching against a purchase order or database — only extract what appears on this document.
6. Present results to the user in plain, non-technical language.`,
    };

    let parsedData: any = null;
    let lastError: any = null;
    let usedModel: string | null = null;

    for (const modelName of candidateModels) {
      try {
        console.log(`[Extraction] Attempting model: ${modelName}`);

        const callPromise = ai.models.generateContent({
          model: modelName,
          contents: { parts: [imagePart, textPart] },
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                supplierName: { type: Type.STRING, description: "Name of the supplier", nullable: true },
                invoiceNumber: { type: Type.STRING, description: "Invoice number", nullable: true },
                poReference: { type: Type.STRING, description: "Purchase Order reference", nullable: true },
                invoiceDate: { type: Type.STRING, description: "Invoice date in YYYY-MM-DD", nullable: true },
                dueDate: { type: Type.STRING, description: "Due date in YYYY-MM-DD", nullable: true },
                lineItems: {
                  type: Type.ARRAY,
                  description: "List of items on the invoice",
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      description: { type: Type.STRING, nullable: true },
                      poRef: { type: Type.STRING, nullable: true },
                      quantity: { type: Type.NUMBER, nullable: true },
                      unitPrice: { type: Type.NUMBER, nullable: true },
                      amount: { type: Type.NUMBER, nullable: true }
                    },
                  },
                },
                totalDue: { type: Type.NUMBER, description: "Total amount due", nullable: true },
                confidenceScore: {
                  type: Type.STRING,
                  description: "Confidence in the extracted data: 'high', 'medium', or 'low'",
                  nullable: true
                },
                confidenceReason: {
                  type: Type.STRING,
                  description: "Short plain-language explanation of specifically what made the overall confidence score low or medium.",
                  nullable: true
                },
                flags: {
                  type: Type.ARRAY,
                  description: "Short notes explaining any uncertainty or missing data",
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      message: { type: Type.STRING, description: "Short summary of the flag" },
                      reason: { type: Type.STRING, description: "Detailed explanation using the AI's own reasoning about specifically what made this field uncertain" }
                    }
                  },
                }
              }
            },
          },
        });

        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error(`Model ${modelName} timed out after 18 seconds`)), 18000)
        );

        const response: any = await Promise.race([callPromise, timeoutPromise]);

        if (response && response.text) {
          let cleanText = response.text.trim();
          cleanText = cleanText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();

          let parsed: any;
          try {
            parsed = JSON.parse(cleanText);
          } catch (jsonError: any) {
            console.warn(`[Extraction] JSON parsing failed for model ${modelName}:`, jsonError.message);
            throw new Error(`Model ${modelName} returned unparseable JSON response.`);
          }

          if (!parsed || typeof parsed !== 'object') {
            throw new Error(`Model ${modelName} response was not a valid JSON object.`);
          }

          parsedData = parsed;
          usedModel = modelName;
          console.log(`[Extraction] Successfully extracted with ${modelName}`);
          break;
        } else {
          throw new Error(`Model ${modelName} returned empty text response.`);
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`[Extraction] Model ${modelName} failed:`, err.message || err);
      }
    }

    if (parsedData) {
      return res.json({ ...parsedData, _extractedByModel: usedModel });
    }

    console.error("Extraction failed across all models:", lastError);
    const errMessage = lastError?.message || "Unknown error";
    const isQuotaOrRateLimit = lastError?.status === 429 ||
      lastError?.status === "RESOURCE_EXHAUSTED" ||
      /429|quota|resource_exhausted|rate limit/i.test(errMessage);

    if (isQuotaOrRateLimit) {
      return res.status(429).json({
        error: "All AI extraction models are temporarily busy or rate-limited. Please wait a few seconds and retry."
      });
    }

    return res.status(500).json({
      error: `Extraction failed: ${errMessage}`
    });
  } catch (error: any) {
    console.error("Extraction endpoint unexpected error:", error);
    return res.status(500).json({ error: "Internal server error during extraction.", details: error.message });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.error("[Chat] GEMINI_API_KEY is missing in environment");
      return res.status(500).json({ error: "Gemini API key is not configured on the server." });
    }

    const { message, grnsContext, historyContext } = req.body;
    if (!message) {
      return res.status(400).json({ error: "No message provided" });
    }

    const simplifiedHistory = (historyContext || []).map((h: any) => ({
      id: h.id,
      invoiceNumber: h.invoiceNumber,
      supplier: h.supplier,
      poReference: h.poReference,
      status: h.status,
      totalAmount: h.totalAmount,
      dueDate: h.invoiceData?.dueDate,
      invoiceDate: h.invoiceData?.invoiceDate,
      lineItems: h.invoiceData?.lineItems
    })).slice(0, 30);

    const systemPrompt = `You are a helpful assistant for Boon Huat Hardware & Supplies Pte Ltd's Accounts Payable division.
You assist users with Goods Received Notes (GRNs), 3-Way Matching, and editing/correcting invoice records in Session History.

Available Session Data:
1. Goods Received Notes (GRNs) in session:
${JSON.stringify(grnsContext || [], null, 2)}

2. Processed Invoices in Session History:
${JSON.stringify(simplifiedHistory, null, 2)}

SPECIAL INSTRUCTIONS FOR EDIT / UPDATE REQUESTS:
If the user asks to change, fix, correct, set, or update a field on an existing invoice (e.g. "fix the quantity on WSIS-2026-207 to 120", "the due date for AA-2026-208 should be 2026-09-15", "change supplier name on INV-100 to Acme Corp"):

1. Search the Processed Invoices array above for an item whose invoiceNumber matches the user's reference (case-insensitive, ignoring prefix symbols like '#').
2. IF NO MATCHING INVOICE IS FOUND in Processed Invoices:
   Your response MUST state clearly that the invoice number mentioned was not found in Session History. Do NOT guess or create a new entry.
   Example: "I searched Session History for invoice **#<mentioned_number>**, but could not find a matching record. Please check the invoice number or verify it has been processed."
3. IF A MATCHING INVOICE IS FOUND:
   Respond with a JSON object containing both a "reply" explanation AND a "pendingEdit" object detailing the proposed edit.
   Format:
   {
     "reply": "I found invoice **#<invoiceNumber>** (<supplier>) in your Session History. Please confirm the proposed update below:",
     "pendingEdit": {
       "invoiceId": "<id>",
       "invoiceNumber": "<invoiceNumber>",
       "supplierName": "<supplier>",
       "fieldKey": "<fieldKey>",
       "fieldLabel": "<Human Readable Label, e.g. 'Due Date' or 'Quantity (Line Item 1)'>",
       "currentValue": <current value>,
       "newValue": <proposed new value (number or string as appropriate)>,
       "valueType": "<'number' or 'string'>"
     }
   }
   where "fieldKey" can be: "supplierName", "invoiceNumber", "poReference", "invoiceDate", "dueDate", "totalDue", or "lineItems.<index>.<quantity|unitPrice|amount|description|poRef>".

For general questions (summaries, shortages, explanations), respond with plain text or JSON with {"reply": "..."}.`;

    const CHAT_CANDIDATE_MODELS = [
      "gemini-3.6-flash",
      "gemini-flash-latest",
      "gemini-3.1-flash-lite"
    ];

    let rawReply = "";
    let lastError: any = null;

    for (const modelName of CHAT_CANDIDATE_MODELS) {
      try {
        console.log(`[Chat] Attempting generation with model: ${modelName}`);
        const response = await ai.models.generateContent({
          model: modelName,
          contents: `${systemPrompt}\n\nUser Query: ${message}`
        });

        if (response.text) {
          rawReply = response.text;
          console.log(`[Chat] Successfully generated reply with ${modelName}`);
          break;
        }
      } catch (err: any) {
        console.warn(`[Chat] Model ${modelName} failed:`, err.message || err);
        lastError = err;
      }
    }

    if (rawReply) {
      // Try parsing rawReply as JSON for pendingEdit object
      let cleanText = rawReply.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
      try {
        const parsed = JSON.parse(cleanText);
        if (parsed && typeof parsed === 'object' && parsed.reply) {
          return res.json({
            reply: parsed.reply,
            pendingEdit: parsed.pendingEdit || null
          });
        }
      } catch (e) {
        // Not JSON or parse failed; return raw text as reply
      }

      return res.json({ reply: rawReply });
    }

    console.error("Chat failed across all models:", lastError);
    const errMessage = lastError?.message || "Unknown error";
    return res.status(500).json({ error: `Chat processing failed: ${errMessage}` });
  } catch (error: any) {
    console.error("Chat endpoint error:", error);
    return res.status(500).json({ error: error.message || "Internal server error during chat processing." });
  }
});

async function startServer() {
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
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
