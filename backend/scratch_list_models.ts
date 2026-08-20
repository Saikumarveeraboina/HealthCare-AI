import { GoogleGenAI } from '@google/genai';

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY not found");
    return;
  }
  
  const ai = new GoogleGenAI({ apiKey });
  
  try {
    const response = await ai.models.list();
    for await (const model of response) {
      console.log(`Name: ${model.name}`);
      console.log(`Display Name: ${model.displayName}`);
      console.log(`Keys: ${Object.keys(model).join(', ')}`);
      console.log('---');
    }
  } catch (err) {
    console.error("Error fetching models:", err);
  }
}

listModels();
