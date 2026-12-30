import { findOrdinanceAnswer } from './ordinanceBotData';

export function isGeminiConfigured(): boolean {
  return import.meta.env.VITE_ORDINANCE_AI_ENABLED === 'true';
}

export async function askOrdinanceAssistant(query: string): Promise<string> {
  if (isGeminiConfigured()) {
    try {
      const response = await fetch('/.netlify/functions/ordinance', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }), signal: AbortSignal.timeout(15000),
      });
      if (response.status === 200) {
        const { answer } = await response.json();
        if (typeof answer === 'string' && answer.trim()) return answer;
      }
    } catch { /* Local answers also work offline. */ }
  }
  return findOrdinanceAnswer(query);
}
