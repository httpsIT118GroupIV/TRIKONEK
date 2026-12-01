import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLang } from '../../context/LanguageContext';
import { fileReport, REPORT_KINDS, ratingErrorKey } from '../../services/ratingService';

export function ReportModal({ plate: fixedPlate, onClose }) {
  const { t } = useLang();
  const { session } = useAuth();
  const [plate, setPlate] = useState(fixedPlate || '');
  const [kind, setKind] = useState('overcharge');
  const [details, setDetails] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);

  async function send(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await fileReport(plate, kind, details, contact);
      setOk(true);
    } catch (ex) {
      const k = ratingErrorKey(ex.message);
      setErr(k ? t(k) : ex.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[2700] flex items-end justify-center bg-black/50" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-[2rem] bg-white px-5 pb-8 pt-3" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-gray-300" />
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-extrabold">⚑ {t('rep.title')}</h3>
          <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100">✕</button>
        </div>

        {ok ? (
          <>
            <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-4 text-center font-bold text-available">{t('rep.thanks')}</p>
            <button className="btn-ghost mt-3" onClick={onClose}>{t('scan.close')}</button>
          </>
        ) : (
          <form onSubmit={send} className="mt-3 space-y-3">
            {!fixedPlate && (
              <div>
                <label className="label">{t('rep.plate')}</label>
                <input className="input" required value={plate} onChange={(e) => setPlate(e.target.value)} />
              </div>
            )}
            {fixedPlate && <p className="rounded-xl bg-gray-50 px-3 py-2 text-sm">🛺 <b>{fixedPlate}</b></p>}
            <div>
              <span className="label">{t('rep.kind')}</span>
              <div className="space-y-2">
                {REPORT_KINDS.map((k) => (
                  <button key={k} type="button" onClick={() => setKind(k)}
                    className={'w-full rounded-2xl border-2 px-4 py-3 text-left text-sm font-semibold ' +
                      (kind === k ? 'border-brand-dark bg-brand-soft' : 'border-gray-200')}>
                    {t(`rep.k.${k}`)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">{t('rep.details')}</label>
              <textarea className="input h-28 py-3" required minLength={5} maxLength={600}
                value={details} onChange={(e) => setDetails(e.target.value)} />
            </div>
            {!session && (
              <div>
                <label className="label">{t('rep.contact')}</label>
                <input
                  className="input"
                  required
                  minLength={7}
                  maxLength={80}
                  placeholder="Name + mobile no. (e.g. Juan, 09XX XXX XXXX)"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Only the admin sees this, to verify your report.
                </p>
              </div>
            )}
            {err && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-full">{err}</p>}
            <button type="submit" className="btn-primary" disabled={busy}>{t('rep.send')}</button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ReportLink({ plate }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="text-xs font-semibold text-gray-500 underline" onClick={() => setOpen(true)}>
        ⚑ {t('rep.cta')}
      </button>
      {open && <ReportModal plate={plate} onClose={() => setOpen(false)} />}
    </>
  );
}

// Hilera sa Profile
export function ReportRow() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="ios-row w-full font-semibold" onClick={() => setOpen(true)}>
        <span>⚑ {t('rep.cta')}</span><span className="text-gray-400">›</span>
      </button>
      {open && <ReportModal onClose={() => setOpen(false)} />}
    </>
  );
}