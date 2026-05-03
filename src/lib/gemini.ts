import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export interface IdentifiedPart {
  name: string;
  sku?: string;
  category: string;
  brand: string;
  compatibility: string;
  estimatedPrice?: number;
  description: string;
}

export async function identifyPartFromImage(base64Image: string): Promise<IdentifiedPart | null> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: "Identify this automotive part. Provide its name, likely brand, category, compatibility (which cars it fits), and a brief description. Return the result in JSON format." },
            { inlineData: { mimeType: "image/jpeg", data: base64Image } }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            sku: { type: Type.STRING },
            category: { type: Type.STRING },
            brand: { type: Type.STRING },
            compatibility: { type: Type.STRING },
            estimatedPrice: { type: Type.NUMBER },
            description: { type: Type.STRING }
          },
          required: ["name", "category", "brand", "compatibility", "description"]
        }
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as IdentifiedPart;
  } catch (error) {
    console.error("Error identifying part:", error);
    return null;
  }
}

export interface MarketComparison {
  bestPrice: number;
  averagePrice: number;
  options: {
    source: string;
    price: number;
    url: string;
    deliveryTime?: string;
  }[];
}

export async function searchMarketPrices(partName: string, brand: string): Promise<MarketComparison | null> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Search for the current market prices and availability of the automotive part: ${partName} by ${brand}. Find the best options from major online marketplaces and return the data in JSON format including best price, average price, and at least 3 source options with URLs and delivery estimates.`,
      config: {
        tools: [{ googleSearch: {} }],
        toolConfig: { includeServerSideToolInvocations: true },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bestPrice: { type: Type.NUMBER },
            averagePrice: { type: Type.NUMBER },
            options: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  source: { type: Type.STRING },
                  price: { type: Type.NUMBER },
                  url: { type: Type.STRING },
                  deliveryTime: { type: Type.STRING }
                },
                required: ["source", "price", "url"]
              }
            }
          },
          required: ["bestPrice", "averagePrice", "options"]
        }
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as MarketComparison;
  } catch (error) {
    console.error("Error searching market prices:", error);
    return null;
  }
}
