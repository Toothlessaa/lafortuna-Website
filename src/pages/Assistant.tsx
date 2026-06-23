import { useCallback, useEffect, useRef, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import { fallbackOrdinances } from '../data';
import { fetchOrdinances, isSupabaseConfigured } from '../lib/supabaseClient';
import { askOrdinanceAssistant, isGeminiConfigured, searchOrdinanceChunks } from '../lib/gemini';
import { findOrdinanceAnswer } from '../lib/ordinanceBotData';
import type { Ordinance } from '../types';

type Message = {
  role: 'user' | 'assistant';
  text: string;
};

const suggestedQuestions = [
  'Can I hold a videoke until midnight?',
  'What are the requirements for a barangay clearance?',
  'What time is curfew for minors?',
  'How do I get a Certificate of Residency?',
];

export default function Assistant() {
  const [ordinances, setOrdinances] = useState<Ordinance[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [geminiReady, setGeminiReady] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setGeminiReady(isGeminiConfigured());
    let active = true;
    void (async () => {
      const data = await fetchOrdinances();
      if (!active) return;
      if (data.length > 0) {
        setOrdinances(data);
      } else if (!isSupabaseConfigured) {
        setOrdinances(fallbackOrdinances);
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: Message = { role: 'user', text: text.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      if (geminiReady) {
        const relevant = searchOrdinanceChunks(ordinances, text.trim());
        const answer = await askOrdinanceAssistant(text.trim(), relevant);
        setMessages((prev) => [...prev, { role: 'assistant', text: answer }]);
      } else {
        // Static fallback — simulate response delay
        await new Promise((r) => setTimeout(r, 600));
        setMessages((prev) => [...prev, { role: 'assistant', text: findOrdinanceAnswer(text.trim()) }]);
      }
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Sorry, something went wrong. Please try again.' }]);
    }
    setLoading(false);
  }, [loading, ordinances, geminiReady]);

  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader
        eyebrow="Ordinance Assistant"
        title="Ask About Barangay Rules"
        description="Ask questions about barangay ordinances, document requirements, and community policies. Powered by AI."
      />

      {!geminiReady ? (
        <div className="card mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          <p className="font-bold">Using basic mode</p>
          <p className="mt-1">The AI-powered assistant needs a Gemini API key to enable smarter answers. A basic version is active with common questions and answers.</p>
        </div>
      ) : (
        <div className="card mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
          AI assistant is active and ready.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
        <div className="card order-2 lg:order-1">
          <h3 className="text-sm font-black uppercase tracking-[0.16em] text-[var(--civic-blue)]">Suggestions</h3>
          <p className="mt-1 text-xs text-slate-600">Tap a question or type your own.</p>
          <div className="mt-4 grid gap-2">
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="min-h-11 rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] px-3 py-2 text-left text-xs font-bold text-slate-700 transition-colors duration-200 hover:border-[var(--civic-blue)] hover:text-[var(--civic-blue)] disabled:opacity-60"
              >
                {q}
              </button>
            ))}
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-500">
            The assistant answers based on uploaded barangay ordinances. If the information is not in the records, it will suggest visiting the barangay hall.
          </p>
        </div>

        <div className="card order-1 flex flex-col lg:order-2">
          <div ref={listRef} className="flex h-[400px] flex-col gap-4 overflow-y-auto rounded-2xl border border-[var(--border-line)] bg-white p-4 sm:h-[480px]">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                <p className="text-sm font-black text-slate-950">Ask about barangay rules</p>
                <p className="text-xs text-slate-600">Try one of the suggested questions or type your own.</p>
              </div>
            ) : (
              messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                    msg.role === 'user'
                      ? 'bg-[var(--civic-blue)] text-white'
                      : 'border border-[var(--border-line)] bg-[var(--surface-subtle)] text-slate-800'
                  }`}>
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                </div>
              ))
            )}
            {loading ? (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-line)] bg-[var(--surface-subtle)] px-4 py-3 text-sm text-slate-500">
                  <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[var(--civic-blue)] motion-reduce:animate-none" />
                  <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[var(--civic-blue)] motion-reduce:animate-none" style={{ animationDelay: '0.2s' }} />
                  <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[var(--civic-blue)] motion-reduce:animate-none" style={{ animationDelay: '0.4s' }} />
                  <span className="ml-1">Thinking...</span>
                </div>
              </div>
            ) : null}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); sendMessage(input); }}
            className="mt-4 flex gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your question..."
              disabled={loading}
              className="input min-h-12 flex-1 py-2"
            />
            <button type="submit" disabled={loading || !input.trim()} className="btn-primary shrink-0">
              Send
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
