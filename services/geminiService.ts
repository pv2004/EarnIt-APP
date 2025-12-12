import { GoogleGenAI, Type } from "@google/genai";
import { RiddleResponse, VerificationResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Model constants
const TEXT_MODEL = 'gemini-2.5-flash';
const VISION_MODEL = 'gemini-2.5-flash'; // 2.5 Flash supports multimodal

export const generateRiddle = async (): Promise<RiddleResponse> => {
  try {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: "Generate a witty, challenging but solvable riddle. The answer should be a single word.",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            answer: { type: Type.STRING },
            hint: { type: Type.STRING }
          },
          required: ["question", "answer", "hint"]
        },
        systemInstruction: "You are a clever gatekeeper designed to prevent doomscrolling. Be slightly sarcastic but encouraging."
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text) as RiddleResponse;
  } catch (error) {
    console.error("Failed to generate riddle:", error);
    // Fallback in case of API error
    return {
      question: "I speak without a mouth and hear without ears. I have no body, but I come alive with wind. What am I?",
      answer: "Echo",
      hint: "It comes back to you."
    };
  }
};

export const verifyImageTask = async (base64Image: string, taskDescription: string): Promise<VerificationResult> => {
  try {
    // Remove header if present (data:image/jpeg;base64,)
    const cleanBase64 = base64Image.split(',')[1] || base64Image;

    const response = await ai.models.generateContent({
      model: VISION_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: cleanBase64
            }
          },
          {
            text: `Analyze this image. The user claims they are doing this task: "${taskDescription}". 
            If the image clearly shows them doing the task or evidence of the task (e.g., gym shoes for squats, a book for reading), say yes.
            If it's totally unrelated or black/blurry, say no.
            Be lenient but don't let them cheat with a blank wall.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            success: { type: Type.BOOLEAN },
            message: { type: Type.STRING, description: "A short, witty comment on their effort." }
          },
          required: ["success", "message"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text) as VerificationResult;
  } catch (error) {
    console.error("Verification failed:", error);
    return {
      success: true, // Fail open if API errors so user isn't frustrated
      message: "I couldn't see that clearly, but I'll trust you this time. Don't lie to yourself!"
    };
  }
};