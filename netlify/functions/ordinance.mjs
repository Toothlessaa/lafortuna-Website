import { createClient } from '@supabase/supabase-js';

export const config = {
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip'] },
};

export default async function ordinance(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const { GEMINI_API_KEY, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY } = process.env;
  if (!GEMINI_API_KEY || !VITE_SUPABASE_URL || !VITE_SUPABASE_ANON_KEY) return new Response(null, { status: 503 });
  if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null, { status: 415 });
  const body = await request.json().catch(() => null);
  const query = typeof body?.query === 'string' ? body.query.trim() : '';
  if (!query || query.length > 500) return new Response(null, { status: 400 });

  const db = createClient(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, {auth: {persistSession: false}});
  const { data, error } = await db.from('ordinances').select('title,content').order('title').limit(100);
  if (error) return new Response(null, { status: 503 });
  const terms = [...new Set(query.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [])];
  const records = data.map(row => {
    const text = `${row.title}\n${row.content}`;
    const lower = text.toLowerCase();
    return { text: text.slice(0, 1600), score: terms.filter(term => lower.includes(term)).length };
  }).filter(row => row.score).sort((a, b) => b.score - a.score).slice(0, 5).map(row => row.text);
  if (!records.length) return new Response(null, { status: 204 });

  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
    method: 'POST', signal: AbortSignal.timeout(10000),
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: 'Answer in Filipino or English using only the supplied La Fortuna ordinances. If the records do not answer the question, refer the resident to the barangay hall.' }] },
      contents: [{ parts: [{ text: JSON.stringify({ records, query }) }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 500 },
    }),
  });
  if (!response.ok) return new Response(null, { status: 502 });
  const result = await response.json();
  return Response.json({ answer: result.candidates?.[0]?.content?.parts?.[0]?.text }, { headers: { 'Cache-Control': 'no-store' } });
}
