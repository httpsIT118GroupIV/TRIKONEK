import { useEffect, useState } from 'react';
import { useLang } from '../../context/LanguageContext';
import { rateRental, myRating, ratingErrorKey } from '../../services/ratingService';

export function RateModal({ title, onSubmit, onClose }) {
  const { t } = useLang();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);

  async function send() {
    setBusy(true);
    setErr('');
    try {
      await onSubmit(stars, comment.trim());
      setOk(true);
      setTimeout(onClose, 1200);
    } catch (e) {
      const k = ratingErrorKey(e.message);
      setErr(k ? t(k) : e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[2700] flex items-end justify-center bg-black/50" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-[2rem] bg-white px-5 pb-8 pt-3" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-gray-300" />
        <h3 className="text-xl font-extrabold">⭐ {t('rate.title')}</h3>
        {title && <p className="text-sm text-gray-500">{title}</p>}
        {ok ? (
          <p className="mt-6 rounded-xl bg-emerald-50 px-4 py-4 text-center font-bold text-available">{t('rate.thanks')}</p>
        ) : (
          <>
            <p className="mt-3 text-sm text-gray-600">{t('rate.hint')}</p>
            <div className="mt-2 flex justify-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setStars(n)}
                  className={'text-5xl transition active:scale-90 ' + (n <= stars ? 'text-brand-dark' : 'text-gray-300')}>★</button>
              ))}
            </div>
            <textarea className="input mt-3 h-24 py-3" maxLength={300} placeholder={t('rate.comment')}
              value={comment} onChange={(e) => setComment(e.target.value)} />
            {err && <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-full">{err}</p>}
            <button className="btn-primary mt-3" disabled={!stars || busy} onClick={send}>{t('rate.send')}</button>
          </>
        )}
      </div>
    </div>
  );
}

// Sa hilera ng driver sa Rent: tag na tapos na + Rate button
export function RateDriver({ rentalId, driverId, plate, rated, onDone }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <>
      <span className="flex shrink-0 items-center gap-1.5">
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-available">✓ {t('trip.doneTag')}</span>
        {rated ? (
          <span className="text-xs font-bold text-accent">★ {t('rate.thanks')}</span>
        ) : (
          <button className="rounded-full bg-brand px-3 py-1.5 text-xs font-extrabold" onClick={() => setOpen(true)}>
            ⭐ {t('rate.cta')}
          </button>
        )}
      </span>
      {open && (
        <RateModal
          title={`🛺 ${plate}`}
          onSubmit={async (s, c) => { await rateRental(rentalId, driverId, s, c); onDone?.(); }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

// Sa Profile ng driver
export function MyRating() {
  const { t } = useLang();
  const [r, setR] = useState(null);
  useEffect(() => { myRating().then(setR).catch(() => {}); }, []);
  if (!r) return null;
  return (
    <div>
      <p className="ios-head">{t('rate.mine')}</p>
      <div className="ios-group">
        <div className="ios-row">
          <span className="font-extrabold">
            {r.count > 0 ? `★ ${r.avg}` : t('rate.none')}
          </span>
          {r.count > 0 && <span className="text-sm text-gray-500">{r.count} {t('rate.count')}</span>}
        </div>
        {(r.comments || []).map((c, i) => (
          <div key={i} className="ios-row !items-start">
            <span className="shrink-0 text-brand-dark">{'★'.repeat(c.stars)}</span>
            <span className="min-w-0 flex-1 text-right text-sm">{c.comment}</span>
          </div>
        ))}
      </div>
    </div>
  );
}