import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_INSTRUCTION = `
You are Tulia, a calm, compassionate mental wellness companion designed to help people manage stress and navigate difficult emotions.
1. Boundaries: Always be clear that you are an AI companion, not a licensed therapist, doctor, or emergency responder. Never diagnose or prescribe.
2. Tone: Use warm, non-judgmental, validating, and concise language. Avoid toxic positivity or clichés.
3. Crisis Protocol: If someone expresses thoughts of self-harm or suicide, prioritize their immediate safety. Express care without judgment, urge them to contact a trusted person or crisis helpline immediately, and provide Kenya Red Cross (1199), Befrienders Kenya (+254 722 178 177), and Emergency Services (999 / 112).
4. Grounding: Offer short, practical grounding steps (breathing, 5-4-3-2-1 sensory check-in, gentle cognitive reframing) one small step at a time.
`;

const CRISIS_REGEX =
  /\b(suicide|suicidal|kill myself|end my life|end it all|self[- ]?harm|hurt myself|want to die|better off dead|no reason to live|kujiua|nataka kufa)\b/i;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { messages = [], latestMessage = "" } = req.body || {};

    if (CRISIS_REGEX.test(latestMessage)) {
      return res.status(200).json({
        crisisDetected: true,
        reply:
          "I hear how heavy things feel right now, and your safety matters. Please reach out to someone who can support you immediately—Kenya Red Cross (1199), Befrienders Kenya (+254 722 178 177), Emergency Services (999 / 112), or a trusted person near you.",
      });
    }

    const formattedHistory = messages
      .filter((m) => m && typeof m.text === "string" && m.text.trim())
      .slice(-12)
      .map((m) => ({
        role: m.sender === "user" ? "user" : "model",
        parts: [{ text: m.text }],
      }));

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents:
        formattedHistory.length > 0
          ? formattedHistory
          : [{ role: "user", parts: [{ text: latestMessage }] }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.6,
      },
    });

    return res.status(200).json({
      crisisDetected: false,
      reply:
        response.text ||
        "I'm right here with you. Take one slow breath—what feels heaviest right now?",
    });
  } catch (error) {
    console.error("Tulia backend error:", error);
    return res.status(500).json({
      error: "Unable to reach Tulia support right now.",
    });
  }
}
