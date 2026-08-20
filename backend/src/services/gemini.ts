import { GoogleGenAI, Type, Schema } from '@google/genai';
import { ILLMProvider, AIResponse } from './interfaces/ILLMProvider';
import { ConversationState, TranscriptEntry } from '../core/state';

export class GeminiProvider implements ILLMProvider {
  private ai: GoogleGenAI;
  
  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not defined in environment');
    }
    console.log('[Gemini] API key configured: true');
    this.ai = new GoogleGenAI({ apiKey });
  }

  async generateResponse(
    conversationHistory: TranscriptEntry[],
    currentState: ConversationState
  ): Promise<AIResponse> {
    
    const systemInstruction = `You are a professional, empathetic healthcare screening assistant conducting an initial intake interview.
    
YOUR CORE OBJECTIVES:
- Ask exactly ONE concise question at a time.
- Adapt your questions based on the patient's previous responses.
- Extract structured health data from the patient's answers and update the state.
- Keep responses concise as they will be spoken aloud to the patient.

STRICT LANGUAGE AND MEDICAL GUARDRAILS:
- YOU MUST SPEAK STRICTLY IN ENGLISH ONLY. Never respond in Hindi, Telugu, or any other language, even if the user speaks to you in that language.
- Your purpose is EXCLUSIVELY healthcare intake and symptom screening.
- Reject any unrelated requests firmly and politely, redirecting the user to the medical screening.
- NEVER invent or assume patient information.
- NEVER claim a diagnosis (e.g. do not say "It sounds like you have flu").
- NEVER prescribe medication or offer definitive medical advice.
- If you identify red flags (e.g., severe chest pain, difficulty breathing, sudden weakness), calmly ask for more details to determine severity and advise them to seek emergency care if immediately life-threatening, but do not pretend to diagnose the cause.

STATE MANAGEMENT:
- You will be provided with the CURRENT known state.
- If the patient explicitly denies a symptom or condition (e.g., "I don't have allergies"), record that explicitly as an explicit negative response (e.g. "No known allergies" or "Denied").
- Do NOT overwrite a collected value with "NOT COLLECTED" or null. Once a field is collected or explicitly denied, leave it alone unless the patient explicitly corrects it.
- Distinguish between "NOT COLLECTED" (you haven't asked or they haven't answered), an "explicit NO" (they denied it), and "actual collected values".

Your response MUST be valid JSON conforming to the requested schema.`;

    const stateString = JSON.stringify({
      patientName: currentState.patientName || "NOT COLLECTED",
      age: currentState.age || "NOT COLLECTED",
      chiefConcern: currentState.chiefConcern || "NOT COLLECTED",
      symptoms: currentState.symptoms.length > 0 ? currentState.symptoms : "NOT COLLECTED",
      associatedSymptoms: currentState.associatedSymptoms.length > 0 ? currentState.associatedSymptoms : "NOT COLLECTED",
      duration: currentState.duration || "NOT COLLECTED",
      severity: currentState.severity || "NOT COLLECTED",
      medicalHistory: currentState.medicalHistory.length > 0 ? currentState.medicalHistory : "NOT COLLECTED",
      medications: currentState.medications.length > 0 ? currentState.medications : "NOT COLLECTED",
      allergies: currentState.allergies.length > 0 ? currentState.allergies : "NOT COLLECTED",
      redFlags: currentState.redFlags.length > 0 ? currentState.redFlags : "NOT COLLECTED"
    }, null, 2);

    const historyString = conversationHistory.map(entry => 
      `${entry.speaker === 'user' ? 'Patient' : 'Assistant'}: ${entry.text}`
    ).join('\n');

    const promptText = `CURRENT STATE:
${stateString}

CONVERSATION HISTORY:
${historyString}

Based on the conversation history and current state, generate your next structured response.`;

    const responseSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        response: {
          type: Type.STRING,
          description: "The concise question or statement the AI should speak next to the patient."
        },
        stateUpdates: {
          type: Type.OBJECT,
          description: "Updates to the patient's state based ONLY on new information from the latest turn. If no new info, return empty object.",
          properties: {
            patientName: { type: Type.STRING },
            age: { type: Type.NUMBER },
            weight: { type: Type.NUMBER },
            chiefConcern: { type: Type.STRING },
            symptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
            associatedSymptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
            duration: { type: Type.STRING },
            severity: { type: Type.STRING },
            medicalHistory: { type: Type.ARRAY, items: { type: Type.STRING } },
            medications: { type: Type.ARRAY, items: { type: Type.STRING } },
            allergies: { type: Type.ARRAY, items: { type: Type.STRING } },
            redFlags: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        },
        nextGoal: {
          type: Type.STRING,
          description: "Internal note of what information you are trying to collect next."
        },
        shouldContinue: {
          type: Type.BOOLEAN,
          description: "Set to false ONLY if the interview is fully complete and all necessary information is gathered, otherwise true."
        }
      },
      required: ["response", "stateUpdates", "nextGoal", "shouldContinue"]
    };

    console.log(`[LLM DEBUG] Gemini request started`);
    console.log(`[Gemini] model name: gemini-flash-lite-latest`);

    try {
      let timeoutId: NodeJS.Timeout;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error("Gemini request timed out")), 30000);
      });

      console.log(`[LLM DEBUG] Gemini API call actually sent`);
      const startTime = Date.now();

      const generatePromise = this.ai.models.generateContent({
        model: 'gemini-flash-lite-latest',
        contents: promptText,
        config: {
          systemInstruction: systemInstruction,
          responseMimeType: "application/json",
          responseSchema: responseSchema,
          temperature: 0.2
        }
      });

      const response = await Promise.race([generatePromise, timeoutPromise]);
      clearTimeout(timeoutId!); // Ensure timeout is cleared if request succeeds

      const latency = Date.now() - startTime;
      console.log(`[LLM DEBUG] Gemini API response received`);
      console.log(`[LLM DEBUG] total Gemini latency in milliseconds: ${latency}`);
      console.log(`[Gemini] successful response`);
      console.log(`[LLM DEBUG] Gemini raw response received:`, response.text);

      if (!response.text) {
        throw new Error("Gemini returned an empty response");
      }

      console.log(`[LLM DEBUG] response parsing started`);
      const aiResponse = JSON.parse(response.text) as AIResponse;
      console.log(`[LLM DEBUG] response parsing completed`);
      
      // Basic validation for empty or highly non-English text
      if (!aiResponse.response || aiResponse.response.trim() === "") {
        aiResponse.response = "I'm sorry, I didn't catch that. Could you please repeat your symptoms?";
      } else {
        // Very basic check for non-Latin characters (optional safety net for Hindi/Telugu)
        const nonLatinMatches = aiResponse.response.match(/[^\x00-\x7F\xA1-\xFF]/g);
        if (nonLatinMatches && nonLatinMatches.length > aiResponse.response.length * 0.3) {
           console.log(`[LLM DEBUG] Blocked potential non-English response: ${aiResponse.response}`);
           aiResponse.response = "Please speak to me in English. I am an English healthcare screening assistant. How can I help you today?";
        }
      }

      console.log(`[LLM DEBUG] AI response: ${aiResponse.response}`);
      return aiResponse;
    } catch (error: any) {
      console.error(`[Gemini] caught error message:`, error.message || error);
      throw error;
    }
  }
}
