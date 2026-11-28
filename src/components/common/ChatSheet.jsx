import { useCallback, useEffect, useRef, useState } from 'react';
import { useLang } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  chatMessages, chatSend, seenKey, chatErrorKey, uploadChatImage, chatImageUrl,
} from '../../services/rentService';

function ChatImage({ path }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let stop = false;
    chatImageUrl(path).then((u) => { if (!stop) setUrl(u); }).catch(() => {});
    return () => { stop = true; };
  }, [path]);
  if (!url) return <div className="h-32 w-40 animate-pulse rounded-xl bg-gray-200" />;
  return (
    <a href={url} target="_blank" rel="noreferrer">
      <img src={url} alt="" className="max-h-64 rounded-xl" />
    </a>
  );
}

export default function ChatSheet({ rentalId, title, payFor, onClose }) {
  const { t } = useLang();
  const { session } = useAuth();
  const userId = session.user.id;

  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef(null);

  const load = useCallback(() => {
    chatMessages(rentalId)
      .then((m) => {
        setMsgs(m ?? []);
        const last = m?.[m.length - 1];
        if (last) { try { localStorage.setItem(seenKey(rentalId), last.at); } catch { /* ignore */ } }
      })
      .catch((e) => { const k = chatErrorKey(e.message); setError(k ? t(k) : e.message); });
  }, [rentalId, t]);

  useEffect(() => {
    load();
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs.length]);

  function pick(e) {
    const f = e.target.files[0];
    setError('');
    if (!f) return;
    if (!f.type.startsWith('image/')) return setError(t('qr.errType'));
    if (f.size > 5 * 1024 * 1024) return setError(t('chat.errSize'));
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function clearFile() { setFile(null); setPreview(''); }

  async function send(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body && !file) return;
    if (payFor && !file) return setError(t('chat.needReceipt'));
    setBusy(true);
    setError('');
    try {
      const path = file ? await uploadChatImage(userId, file) : null;
      await chatSend(rentalId, body, path, payFor?.driverId ?? null);
      setText('');
      clearFile();
      load();
      if (payFor) onClose();
    } catch (err) {
      const k = chatErrorKey(err.message);
      setError(k ? t(k) : err.message);
    } finally {
      setBusy(false);
    }
  }

  const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const who = (m) => (m.plate ? `🛺 ${m.plate} · ${m.name}` : `👤 ${m.name}`);

  return (
    <div className="fixed inset-0 z-[2500] flex flex-col bg-brand-soft">
      <header className="flex items-center gap-3 bg-brand px-4 py-3 shadow-sm">
        <button onClick={onClose} aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white">←</button>
        <p className="min-w-0 flex-1 truncate text-lg font-extrabold">💬 {title}</p>
      </header>

      {payFor && (
        <div className="bg-amber-50 px-4 py-3 text-sm">
          <p className="font-bold text-accent">💸 {t('chat.payFor').replace('{plate}', payFor.plate)}</p>
          <p className="text-gray-600">{t('chat.payHint')}</p>
        </div>
      )}

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {msgs.length === 0 && <p className="pt-10 text-center text-sm text-gray-500">{t('chat.empty')}</p>}
        {msgs.map((m) => (
          <div key={m.id} className={'flex ' + (m.mine ? 'justify-end' : 'justify-start')}>
            <div className={'max-w-[80%] space-y-1 rounded-2xl px-3 py-2 text-sm shadow-sm ' + (m.mine ? 'rounded-br-md bg-brand text-ink' : 'rounded-bl-md bg-white')}>
              {!m.mine && <p className="text-xs font-extrabold text-accent">{who(m)}</p>}
              {m.pay_plate && (
                <p className="rounded-lg bg-white/70 px-2 py-1 text-xs font-bold">
                  💸 {t('chat.payFor').replace('{plate}', m.pay_plate)}
                </p>
              )}
              {m.image && <ChatImage path={m.image} />}
              {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
              <p className="text-right text-[10px] text-gray-500">{time(m.at)}</p>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>

      {error && <p className="mx-4 mb-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-full">{error}</p>}

      {preview && (
        <div className="flex items-center gap-3 border-t border-black/5 bg-white px-3 pt-3">
          <img src={preview} alt="" className="h-16 w-16 rounded-xl object-cover" />
          <button type="button" onClick={clearFile} className="text-sm font-bold text-full">✕ {t('chat.removeImg')}</button>
        </div>
      )}

      <form onSubmit={send} className="flex items-center gap-2 border-t border-black/5 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <label className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-xl">
          📎
          <input type="file" accept="image/*" className="hidden" onChange={pick} />
        </label>
        <input className="input h-12 flex-1" maxLength={500} placeholder={t('chat.placeholder')}
          value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" disabled={busy || (!text.trim() && !file)}
          className="h-12 shrink-0 rounded-full bg-brand px-5 font-extrabold disabled:opacity-50">
          {busy ? '…' : '➤'}
        </button>
      </form>
    </div>
  );
}