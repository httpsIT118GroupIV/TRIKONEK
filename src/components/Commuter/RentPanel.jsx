import { useCallback, useEffect, useState } from 'react';
import { useLang } from '../../context/LanguageContext';
import useProfile from '../../hooks/useProfile';
import QrModal from '../common/QrModal';
import { isInsideArea } from '../../services/mapService';
import {
  createRental, myRentals, cancelRental, rentRate, rentQuote, rentErrorKey,
} from '../../services/rentService';
import { RateDriver } from '../common/Rating';
import { ReportLink } from '../common/Report';

const peso = (n) => `₱${Number(n).toLocaleString('en-PH')}`;
const pad = (n) => String(n).padStart(2, '0');
const toLocalInput = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

function DateTile({ iso, lang }) {
  const d = new Date(iso);
  return (
    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-soft">
      <span className="text-[10px] font-bold uppercase leading-none text-full">
        {d.toLocaleDateString(lang === 'tl' ? 'fil-PH' : 'en-PH', { month: 'short' })}
      </span>
      <span className="text-2xl font-extrabold leading-none">{d.getDate()}</span>
    </div>
  );
}

export default function RentPanel({
  mode, setMode, picked, setPicked, pickedDest, setPickedDest, sheds, onChat, unread,
}) {
  const { t, lang } = useLang();
  const { profile } = useProfile();

  const [mine, setMine] = useState([]);
  const [rate, setRate] = useState(null);
  const [when, setWhen] = useState('');
  const [tripType, setTripType] = useState('one_way');
  const [returnAt, setReturnAt] = useState('');
  const [count, setCount] = useState(2);
  const [note, setNote] = useState('');
  const [dest, setDest] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [qr, setQr] = useState(null);

  const load = useCallback(() => { myRentals().then(setMine).catch(() => {}); }, []);

  useEffect(() => {
    load();
    rentRate().then((r) => setRate(Number(r))).catch(() => {});
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    if (profile?.phone) setPhone((p) => p || profile.phone);
  }, [profile?.phone]);

  useEffect(() => {
    if (picked && pickedDest) {
      rentQuote(picked[0], picked[1], pickedDest[0], pickedDest[1])
        .then((r) => setRate(Number(r))).catch(() => {});
    }
  }, [picked, pickedDest]);

  const loc = lang === 'tl' ? 'fil-PH' : 'en-PH';
  const fmtTime = (iso) => new Date(iso).toLocaleString(loc, { weekday: 'long', hour: 'numeric', minute: '2-digit' });

  function confirmPin() {
    const pt = mode === 'pickDest' ? pickedDest : picked;
    if (!pt) return;
    if (!isInsideArea(pt[0], pt[1], sheds)) return setError(t('wait.outside'));
    setError('');
    setMode('form');
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!picked) return setError(t('rent.needPin'));
    if (!pickedDest) return setError(t('rent.needDestPin'));
    setBusy(true);
    try {
      await createRental({
        eventAt: new Date(when).toISOString(),
        lat: picked[0], lng: picked[1],
        destLat: pickedDest[0], destLng: pickedDest[1],
        pickupNote: note.trim(), dest: dest.trim(), count, phone: phone.trim(),
        tripType,
        returnAt: tripType === 'round_trip' && returnAt ? new Date(returnAt).toISOString() : null,
      });
      setWhen(''); setNote(''); setDest(''); setPicked(null); setPickedDest(null);
      setTripType('one_way'); setReturnAt('');
      setMode('list');
      load();
    } catch (err) {
      const k = rentErrorKey(err.message);
      setError(k ? t(k) : err.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancel(id) {
    if (!window.confirm(t('rent.confirmCancel'))) return;
    try { await cancelRental(id); load(); } catch { /* ignore */ }
  }

  async function finish(id) {
    if (!window.confirm(t('trip.confirmDone'))) return;
    try { await finishRental(id); load(); } catch { /* ignore */ }
  }

  /* ---------- Pagpili ng pin ---------- */
  if (mode === 'pick' || mode === 'pickDest') {
    const isDest = mode === 'pickDest';
    const pt = isDest ? pickedDest : picked;
    return (
      <div className="space-y-3 rounded-3xl bg-white p-4 shadow-2xl">
        <p className="font-bold">{isDest ? '🏁' : '📍'} {t(isDest ? 'rent.pickDestHint' : 'rent.pickHint')}</p>
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-full">{error}</p>}
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-ghost" onClick={() => { setError(''); setMode('form'); }}>{t('wait.cancel')}</button>
          <button className="btn-primary" disabled={!pt} onClick={confirmPin}>{t('rent.pickDone')}</button>
        </div>
      </div>
    );
  }

  /* ---------- Form ---------- */
  if (mode === 'form') {
    const mult = tripType === 'round_trip' ? 2 : 1;
    const total = rate != null ? rate * mult * count : null;
    return (
      <form onSubmit={submit} className="mx-auto max-w-md px-4 pt-2">
        <div className="flex items-center gap-2 pb-1">
          <button type="button" onClick={() => { setMode('list'); setError(''); }}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-lg shadow-sm">←</button>
          <h1 className="text-2xl font-extrabold tracking-tight">{t('rent.title')}</h1>
        </div>

        <p className="ios-head">{t('rent.when')}</p>
        <div className="ios-group">
          <label className="ios-row">
            <span className="shrink-0">📅</span>
            <input type="datetime-local" required className="ios-input" value={when}
              min={toLocalInput(new Date(Date.now() + 24 * 3600 * 1000))}
              onChange={(e) => setWhen(e.target.value)} />
          </label>
          <div className="ios-row">
            <span>🛺 {t('rent.count')}</span>
            <span className="flex items-center gap-3">
              <button type="button" className="h-9 w-9 rounded-full bg-gray-100 text-xl font-bold"
                onClick={() => setCount((c) => Math.max(1, c - 1))}>−</button>
              <span className="w-6 text-center text-lg font-extrabold">{count}</span>
              <button type="button" className="h-9 w-9 rounded-full bg-gray-100 text-xl font-bold"
                onClick={() => setCount((c) => Math.min(20, c + 1))}>+</button>
            </span>
          </div>
        </div>

        <p className="ios-head">{t('trip.type')}</p>
        <div className="grid grid-cols-2 gap-2">
          {[['one_way', 'trip.one', 'trip.oneDesc'], ['round_trip', 'trip.round', 'trip.roundDesc']].map(([v, a, b]) => (
            <button key={v} type="button" onClick={() => setTripType(v)}
              className={'rounded-2xl border-2 p-3 text-left transition ' + (tripType === v ? 'border-brand-dark bg-white' : 'border-transparent bg-white/60')}>
              <p className="font-bold">{t(a)}</p>
              <p className="text-xs text-gray-500">{t(b)}</p>
            </button>
          ))}
        </div>
        {tripType === 'round_trip' && (
          <div className="ios-group mt-2">
            <label className="ios-row">
              <span className="shrink-0">🔁 {t('trip.returnAt')}</span>
              <input type="datetime-local" required className="ios-input" value={returnAt}
                min={when || undefined} onChange={(e) => setReturnAt(e.target.value)} />
            </label>
          </div>
        )}

        <p className="ios-head">{t('rent.pickup')}</p>
        <div className="ios-group">
          <button type="button" className="ios-row w-full" onClick={() => setMode('pick')}>
            <span>📍 {picked ? t('rent.changePin') : t('rent.pickOnMap')}</span>
            <span className={picked ? 'font-bold text-available' : 'text-gray-400'}>{picked ? '✓' : '›'}</span>
          </button>
          <label className="ios-row">
            <input className="ios-input !text-left" maxLength={120} placeholder={t('rent.pickupNote')}
              value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </div>

        <p className="ios-head">{t('rent.dest')}</p>
        <div className="ios-group">
          <label className="ios-row">
            <input className="ios-input !text-left" required maxLength={120} placeholder={t('rent.dest')}
              value={dest} onChange={(e) => setDest(e.target.value)} />
          </label>
          <button type="button" className="ios-row w-full" onClick={() => setMode('pickDest')}>
            <span>🏁 {pickedDest ? t('rent.changeDest') : t('rent.pickDest')}</span>
            <span className={pickedDest ? 'font-bold text-available' : 'text-gray-400'}>{pickedDest ? '✓' : '›'}</span>
          </button>
        </div>

        <p className="ios-head">{t('rent.phone')}</p>
        <div className="ios-group">
          <label className="ios-row">
            <span>📞</span>
            <input className="ios-input" type="tel" inputMode="tel" required maxLength={20}
              placeholder="09xx xxx xxxx" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
        </div>
        <p className="ios-foot">{t('rent.rateNote')}</p>

        {error && <p className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-full">{error}</p>}

        <div className="sticky bottom-0 -mx-4 mt-4 border-t border-black/5 bg-brand-soft/95 px-4 pb-3 pt-3 backdrop-blur">
          {picked && pickedDest && rate != null ? (
            <div className="mb-2 flex items-end justify-between">
              <span className="text-sm text-gray-600">
                {t('rent.rate').replace('{n}', (rate * mult).toLocaleString('en-PH'))} × {count}
              </span>
              <span className="text-2xl font-extrabold">{peso(total)}</span>
            </div>
          ) : (
            <p className="mb-2 text-center text-sm text-gray-500">{t('rent.priceHint')}</p>
          )}
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? t('rent.sending') : t('rent.submit')}
          </button>
        </div>
      </form>
    );
  }

  /* ---------- Listahan ---------- */
  return (
    <div className="mx-auto max-w-md px-4 pb-6 pt-2">
      <h1 className="text-3xl font-extrabold tracking-tight">{t('tab.rent')}</h1>
      <p className="mt-1 text-sm text-gray-600">{t('rent.intro')}</p>
      <button className="btn-primary mt-4" onClick={() => { setError(''); setMode('form'); }}>
        ＋ {t('rent.cta')}
      </button>

      <p className="ios-head">{t('rent.mine')}</p>
      {mine.length === 0 ? (
        <div className="rounded-2xl bg-white px-4 py-6 text-center text-sm text-gray-500">{t('rent.none')}</div>
      ) : (
        <div className="space-y-3">
          {mine.map((r) => {
            const full = r.accepted >= r.trucks;
            return (
              <div key={r.id} className="overflow-hidden rounded-2xl bg-white">
                <div className="flex items-center gap-3 p-4">
                  <DateTile iso={r.event_at} lang={lang} />
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold leading-tight">{fmtTime(r.event_at)}</p>
                    <p className="truncate text-sm text-gray-500">🏁 {r.dest_note}</p>
                    <p className="text-sm text-gray-500">🛺 ×{r.trucks}</p>
                    <p className="text-xs font-semibold text-accent">
                      {r.trip_type === 'round_trip' && r.return_at
                        ? `🔁 ${t('trip.round')} · ${t('trip.returnLabel')}: ${fmtTime(r.return_at)}`
                        : t('trip.one')}
                    </p>
                  </div>
                  <p className="text-xl font-extrabold">{peso(r.total)}</p>
                </div>

                <div className="mx-4 mb-3 flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2">
                  <span className={'text-sm font-bold ' + (full ? 'text-available' : 'text-accent')}>
                    {t('rent.confirmed').replace('{a}', r.accepted).replace('{n}', r.trucks)}
                  </span>
                  {r.accepted === 0 && <span className="text-xs text-gray-500">{t('rent.waitingDrivers')}</span>}
                </div>

                {r.drivers?.length > 0 && (
                  <div className="mx-4 mb-3 space-y-2 text-sm">
                    {r.drivers.map((d, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 px-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate">🛺 <b>{d.plate}</b> · {d.first_name}</p>
                          <p className="text-xs text-gray-500">{peso(r.flat_fare)}</p>
                          <ReportLink plate={d.plate} />
                        </div>
                        {d.done ? (
                          <RateDriver rentalId={r.id} driverId={d.driver_id} plate={d.plate} rated={d.rated} onDone={load} />
                        ) : d.confirmed ? (
                          <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-available">✓ {t('pay.confirmed')}</span>
                        ) : d.declared ? (
                          <span className="shrink-0 text-xs font-semibold text-accent">{t('pay.declared')}</span>
                        ) : (
                          <div className="flex shrink-0 gap-1.5">
                            {d.qr && (
                              <button
                                className="rounded-full bg-white px-3 py-1.5 text-xs font-extrabold shadow-sm"
                                onClick={() => setQr({ url: d.qr, plate: d.plate })}
                              >
                                💳 {t('qrm.show')}
                              </button>
                            )}
                            <button
                              className="rounded-full bg-brand px-3 py-1.5 text-xs font-extrabold"
                              onClick={() => onChat({
                                rentalId: r.id,
                                title: `${t('chat.group')} · ${r.dest_note}`,
                                payFor: { driverId: d.driver_id, plate: d.plate },
                              })}
                            >
                              {t('pay.declare')}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                    {!full && <p className="text-xs text-accent">{t('rent.partialNote')}</p>}
                  </div>
                )}

                <div className="border-t border-black/5">
                  {r.drivers?.length > 0 && (
                    <button
                      className="relative flex w-full items-center justify-between px-4 py-3 text-[15px] font-semibold"
                      onClick={() => onChat({ rentalId: r.id, title: `${t('chat.group')} · ${r.dest_note}` })}
                    >
                      <span>💬 {t('chat.group')} ({r.drivers.length + 1})</span>
                      <span className="flex items-center gap-2">
                        {unread?.has(r.id) && <span className="h-2.5 w-2.5 rounded-full bg-full" />}
                        <span className="text-gray-400">›</span>
                      </span>
                    </button>
                  )}

                  <button className="w-full border-t border-black/5 py-3 text-sm font-semibold text-full" onClick={() => cancel(r.id)}>
                    {t('rent.cancel')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {qr && <QrModal {...qr} onClose={() => setQr(null)} />}
    </div>
  );
}