const { conversationManager } = require('./backend/src/core/ConversationManager');
const { ReportGenerator } = require('./backend/src/core/ReportGenerator');

async function test() {
  const sessionId = 'test-session';
  const state = conversationManager.createNewSession(sessionId);
  
  // Mock inputs
  const inputs = [
    "My name is Sai Kumar.",
    "I'm 22 years old.",
    "I weigh 68 kilograms.",
    "I have fever from 3 days.",
    "My temperature is around 102 degrees.",
    "I have body aches.",
    "No chest pain.",
    "No shortness of breath.",
    "I'm not taking any medications.",
    "I don't have allergies."
  ];

  for (const input of inputs) {
    console.log(`\n\n--- INPUT: ${input} ---`);
    await conversationManager.processUserMessage(sessionId, input);
  }

  const finalState = conversationManager.getSession(sessionId);
  console.log('\n\n--- FINAL STATE ---');
  console.log(JSON.stringify(finalState, null, 2));

  const report = ReportGenerator.generateReport(finalState);
  console.log('\n\n--- GENERATED REPORT ---');
  console.log(JSON.stringify(report, null, 2));
}

test().catch(console.error);
