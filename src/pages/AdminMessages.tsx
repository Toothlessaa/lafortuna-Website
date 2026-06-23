import { useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { ContactMessage } from '../types';

export default function AdminMessages() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [messageToDelete, setMessageToDelete] = useState<ContactMessage | null>(null);
  const [selectedMessageIds, setSelectedMessageIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  useEffect(() => {
    void loadMessages();
  }, []);

  useRealtime('contact_messages', useCallback(() => { void loadMessages(); }, []));

  async function loadMessages() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(50);
    if (fetchError) setError(fetchError.message);
    setMessages((data ?? []) as ContactMessage[]);
    setSelectedMessageIds((ids) => ids.filter((id) => (data ?? []).some((message) => message.id === id)));
    setLoading(false);
  }

  async function deleteMessage() {
    if (!supabase || !messageToDelete) return;
    const id = messageToDelete.id;
    const { error: deleteError } = await supabase.from('contact_messages').delete().eq('id', id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setMessages((items) => items.filter((item) => item.id !== id));
    setSelectedMessageIds((ids) => ids.filter((selectedId) => selectedId !== id));
    setMessageToDelete(null);
    setNotice('Contact message deleted successfully.');
  }

  async function deleteSelectedMessages() {
    if (!supabase || selectedMessageIds.length === 0) return;
    const { error: deleteError } = await supabase.from('contact_messages').delete().in('id', selectedMessageIds);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setMessages((items) => items.filter((item) => !selectedMessageIds.includes(item.id)));
    setSelectedMessageIds([]);
    setConfirmBulkDelete(false);
    setNotice('Selected contact messages deleted successfully.');
  }

  function toggleMessageSelection(id: string) {
    setSelectedMessageIds((ids) => (ids.includes(id) ? ids.filter((selectedId) => selectedId !== id) : [...ids, id]));
  }

  function toggleAllMessages() {
    setSelectedMessageIds((ids) => (ids.length === messages.length ? [] : messages.map((message) => message.id)));
  }

  return (
    <AdminPageShell title="Contact Messages">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}
      <section className="card">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <label className="flex items-center gap-3 text-xl font-black"><input type="checkbox" checked={messages.length > 0 && selectedMessageIds.length === messages.length} onChange={toggleAllMessages} /> Resident Messages</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            {selectedMessageIds.length ? <button type="button" onClick={() => setConfirmBulkDelete(true)} className="rounded-lg bg-red-700 px-4 py-3 text-sm font-bold text-white hover:bg-red-800">Delete Selected ({selectedMessageIds.length})</button> : null}
            <button type="button" onClick={loadMessages} className="btn-secondary">Refresh</button>
          </div>
        </div>
        {loading ? <LoadingSpinner label="Loading messages" /> : <div className="mt-4 grid gap-3">{messages.map((message) => <article key={message.id} className="rounded-lg border p-4"><div className="flex items-start gap-3"><input className="mt-1" type="checkbox" checked={selectedMessageIds.includes(message.id)} onChange={() => toggleMessageSelection(message.id)} aria-label={`Select message from ${message.name}`} /><div className="flex-1"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><p className="font-bold">{message.name}</p><p className="text-sm text-slate-500">{message.email || 'No email'} • {message.contact_number || 'No contact'}</p></div><button type="button" onClick={() => setMessageToDelete(message)} className="rounded-lg bg-red-50 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-100">Delete</button></div><p className="mt-2 text-slate-700">{message.message}</p><p className="mt-3 text-xs font-bold uppercase tracking-wide text-slate-400">{new Date(message.created_at).toLocaleString()}</p></div></div></article>)}</div>}
      </section>
      <ConfirmDialog
        open={Boolean(messageToDelete)}
        title="Delete Message?"
        message={`This will permanently delete the message from ${messageToDelete?.name ?? 'this resident'}. This action cannot be undone.`}
        confirmLabel="Delete Message"
        onCancel={() => setMessageToDelete(null)}
        onConfirm={deleteMessage}
      />
      <ConfirmDialog
        open={confirmBulkDelete}
        title="Delete Selected Messages?"
        message={`This will permanently delete ${selectedMessageIds.length} selected message(s). This action cannot be undone.`}
        confirmLabel="Delete Selected"
        onCancel={() => setConfirmBulkDelete(false)}
        onConfirm={deleteSelectedMessages}
      />
    </AdminPageShell>
  );
}
