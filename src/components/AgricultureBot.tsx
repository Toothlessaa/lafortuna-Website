import { useEffect, useRef, useState } from 'react';
import { findBestAnswer } from '../lib/agricultureBotData';

type Message = { role: 'user' | 'bot'; text: string };

const suggestions = ['Planting tips', 'Organic fertilizer', 'Chicken raising', 'Government programs'];

export default function AgricultureBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: 'Hello! I am the La Fortuna Agriculture Assistant. Ask me about farming, livestock, or programs!' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  function handleSend(text: string) {
    const q = text.trim();
    if (!q) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setLoading(true);
    setTimeout(() => {
      setMessages((prev) => [...prev, { role: 'bot', text: findBestAnswer(q) }]);
      setLoading(false);
    }, 600);
    setInput('');
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {open ? (
        <div className="flex h-[480px] w-[360px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-gradient-to-r from-emerald-700 to-green-600 px-4 py-3 text-white">
            <div>
              <p className="text-sm font-black">Agriculture Assistant</p>
              <p className="text-[10px] opacity-80">Ask me anything about farming</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full p-1 hover:bg-white/20">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {messages.map((m, i) => (
              <div key={i} className={`mb-3 flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-6 ${m.role === 'user' ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-800'}`}>
                  {m.text}
                </div>
              </div>
            ))}
            {loading ? (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-slate-100 px-4 py-2.5 text-sm text-slate-500">Typing...</div>
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>
          {messages.length === 1 ? (
            <div className="flex flex-wrap gap-1.5 px-3 pb-2">
              {suggestions.map((s) => (
                <button key={s} type="button" onClick={() => handleSend(s)} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100">{s}</button>
              ))}
            </div>
          ) : null}
          <form onSubmit={(e) => { e.preventDefault(); handleSend(input); }} className="flex items-center gap-2 border-t border-slate-200 p-3">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a question..." className="input flex-1 py-2 text-sm" />
            <button type="submit" disabled={!input.trim()} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-black text-white hover:bg-emerald-800 disabled:bg-slate-300">Send</button>
          </form>
        </div>
      ) : null}
      <button type="button" onClick={() => setOpen(!open)} className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-lg transition-transform duration-200 hover:scale-105">
        {open ? (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
        ) : (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
        )}
      </button>
    </div>
  );
}
