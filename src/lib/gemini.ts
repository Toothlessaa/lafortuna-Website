const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

export function isGeminiConfigured(): boolean {
  return Boolean(GEMINI_API_KEY);
}

function chunkContent(content: string, maxChars: number = 800): string[] {
  const chunks: string[] = [];
  const paragraphs = content.split('\n\n');
  let current = '';
  for (const p of paragraphs) {
    if ((current + '\n\n' + p).length > maxChars && current.length > 0) {
      chunks.push(current);
      current = p;
    } else {
      current = current ? current + '\n\n' + p : p;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export type OrdinanceContext = {
  title: string;
  category: string | null;
  chunk: string;
};

export function searchOrdinanceChunks(ordinances: { title: string; content: string; category: string | null }[], query: string): OrdinanceContext[] {
  const q = query.toLowerCase();
  const results: OrdinanceContext[] = [];

  for (const ord of ordinances) {
    const content = ord.content;
    if (content.toLowerCase().includes(q)) {
      const chunks = chunkContent(content);
      for (const chunk of chunks) {
        if (chunk.toLowerCase().includes(q)) {
          results.push({ title: ord.title, category: ord.category, chunk });
        }
      }
    }
  }

  return results.slice(0, 5);
}

export async function askOrdinanceAssistant(
  query: string,
  context: OrdinanceContext[]
): Promise<string> {
  if (!GEMINI_API_KEY) {
    return 'The AI assistant is not configured yet. Please set VITE_GEMINI_API_KEY in your environment.';
  }

  if (context.length === 0) {
    const response = await fetch(`${API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `You are a barangay ordinance assistant for Barangay La Fortuna. The user asked: "${query}"

No relevant barangay ordinances were found for this question. Politely let the user know that this information is not available in the current barangay records, and suggest they visit the barangay hall for assistance. Keep your response friendly and helpful.`
          }]
        }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 500 },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('Gemini API error:', err);
      return 'Sorry, I could not process your request. Please try again later.';
    }

    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? 'No response from the assistant.';
  }

  const ordContext = context.map((c, i) =>
    `[Source ${i + 1}: ${c.title} (${c.category ?? 'General'})]\n${c.chunk}`
  ).join('\n\n---\n\n');

  const prompt = `You are a barangay ordinance assistant for Barangay La Fortuna. Answer the resident's question based ONLY on the barangay ordinances provided below. If the answer is not found in the provided text, say "I cannot find this information in the uploaded barangay ordinances" and suggest they visit the barangay hall.

Barangay Ordinances:
${ordContext}

Resident Question: "${query}"

Answer clearly and concisely in Filipino or English (whichever the resident used).`;

  const response = await fetch(`${API_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: prompt }]
      }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 500 },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    console.error('Gemini API error:', err);
    return 'Sorry, I could not process your request. Please try again later.';
  }

  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? 'No response from the assistant.';
}
