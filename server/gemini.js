// Talks to Google's Gemini AI to turn a mood check-in into supportive written feedback

const { GoogleGenAI } = require('@google/genai');

// Client used to send requests to the Gemini API (needs an API key from .env)
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Which Gemini model to use (falls back to a default if not set in .env)
const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';

// Builds a prompt from the user's check-in and asks Gemini for wellness feedback
async function getWellnessFeedback({ mood, feeling, stressCause, recentMoods }) {
  // Adds a line about past mood scores, if there are any, so the AI has context
  const historyLine = recentMoods && recentMoods.length
    ? `Their mood scores for the last few days were: ${recentMoods.join(', ')}.`
    : 'This is one of their first entries.';

  // The instructions + the user's data, written out as one big text prompt for the AI
  const prompt = `You are a supportive mental wellness assistant inside a mood-tracking app.
You are NOT a therapist and should not give medical advice. Keep a warm, encouraging tone.

Today the user reported:
- Mood (1-10 scale): ${mood}
- How they're feeling: "${feeling}"
- What's causing them stress: "${stressCause || 'not specified'}"
${historyLine}

Respond with exactly these four sections, each as a short paragraph or 2-3 bullet points,
using these exact markdown headers so the app can display them:

### Encouraging Feedback
### Coping Strategies
### Positive Affirmation
### Suggestion For Tomorrow

Keep the whole response under 200 words. Be specific to what the user shared, not generic.`;

  // Sends the prompt to Gemini and waits for its written response
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt
  });

  // response.text is just the AI's reply as a plain string
  return response.text;
}

module.exports = { getWellnessFeedback };
