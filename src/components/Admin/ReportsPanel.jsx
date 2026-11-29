import { useCallback, useEffect, useState } from 'react';
import { useLang } from '../../context/LanguageContext';
import { adminReports, adminSetReport, adminFlags } from '../../services/ratingService';

const STATUSES = ['new', 'reviewing', 'resolved'];

function Card({ r, onSave }) {
  const { t, lang } = useLang();
  const [note, setNote] = useState(r.admin_note || '');
  const date = new Date(r.created_at).toLocaleString(lang === 'tl' ? 'fil-PH' : 'en-PH', { dateStyle: 'medium', timeStyle: 'short' });
  const isMail = r.contact && r.contact.includes('@');
  return (
    <article className="card space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-extrabold">🛺 {r.plate}</p>
          <p className="text-sm font-semibold text-accent">{t(`rep.k.${r.kind}`)}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          {r.count30 >= 3 && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-full">⚠ {t('rep.count30').replace('{n}', r.count30)}</span>}
          {!r.registered && <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-600">{t('rep.unreg')}</span>}
        </div>
      </div>
      <p className="rounded-xl bg-gray-50 p-3 text-sm">{r.details}</p>
      <p className="text-xs text-gray-500">
        {date} · {r.reporter ? `👤 ${r.reporter}` : t('rep.anon')}
        {r.contact && <> · <a className="underline" href={isMail ? `mailto:${r.contact}` : `tel:${r.contact}`}>{r.contact}</a></>}
      </p>
      <input className="input" placeholder={t('rep.note')} value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="grid grid-cols-3 gap-2">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => onSave(r.id, s, note)}
            className={'rounded-xl px-2 py-2 text-xs font-bold ' + (r.status === s ? 'bg-ink text-white' : 'bg-gray-100 text-gray-700')}>
            {t(`rep.status.${s}`)}
          </button>
        ))}
      </div>
    </article>
  );
}

export default function ReportsPanel() {
  const { t } = useLang();
  const [list, setList] = useState([]);
  const [flags, setFlags] = useState([]);
  const [filter, setFilter] = useState('new');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    adminReports().then((r) => setList(r ?? [])).catch((e) => setError(e.message));
    adminFlags().then((f) => setFlags(f ?? [])).catch(() => {});
  }, []);
  useEffect(() => { load(); const id = setInterval(load, 15000); return () => clearInterval(id); }, [load]);

  async function save(id, status, note) {
    try { await adminSetReport(id, status, note); load(); } catch (e) { setError(e.message); }
  }

  const shown = list.filter((r) => r.status === filter);
  const count = (s) => list.filter((r) => r.status === s).length;

  return (
    <div className="space-y-4">
      {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-full">{error}</p>}

      {flags.length > 0 && (
        <div className="space-y-1 rounded-2xl border-2 border-rose-200 bg-rose-50 p-3">
          <p className="text-sm font-extrabold text-full">⚠ {t('rep.flagTitle')}</p>
          {flags.map((f) => (
            <p key={f.plate} className="text-sm">
              🛺 <b>{f.plate}</b>
              {f.reports >= 3 && ` · ${t('rep.flag.reports').replace('{n}', f.reports)}`}
              {f.ratings >= 5 && f.avg < 3 && ` · ${t('rep.flag.rating').replace('{a}', f.avg).replace('{n}', f.ratings)}`}
            </p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => setFilter(s)}
            className={'rounded-2xl border-2 px-2 py-3 text-center ' + (filter === s ? 'border-brand-dark bg-white shadow-sm' : 'border-transparent bg-white/60')}>
            <span className="block text-2xl font-extrabold leading-none">{count(s)}</span>
            <span className="mt-1 block text-xs font-semibold text-gray-600">{t(`rep.status.${s}`)}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-gray-500">{t('rep.empty')}</p>
      ) : (
        <div className="space-y-3">{shown.map((r) => <Card key={r.id + r.status} r={r} onSave={save} />)}</div>
      )}
    </div>
  );
}