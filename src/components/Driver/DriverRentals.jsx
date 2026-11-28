import { useLang } from '../../context/LanguageContext';
import { formatDistance } from '../../utils/geo';

const peso = (n) => `₱${Number(n).toLocaleString('en-PH')}`;

function DateTile({ iso, lang }) {
  const d = new Date(iso);
  const loc = lang === 'tl' ? 'fil-PH' : 'en-PH';
  return (
    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-soft">
      <span className="text-[10px] font-bold uppercase leading-none text-full">
        {d.toLocaleDateString(loc, { month: 'short' })}
      </span>
      <span className="text-2xl font-extrabold leading-none">{d.getDate()}</span>
    </div>
  );
}

function Act({ icon, label, onClick, href, dot, tone = 'bg-gray-100' }) {
  const body = (
    <>
      <span className={'relative flex h-12 w-12 items-center justify-center rounded-full text-xl ' + tone}>
        {icon}
        {dot && <span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-white bg-full" />}
      </span>
      <span className="mt-1 text-[11px] font-semibold text-gray-600">{label}</span>
    </>
  );
  const cls = 'flex flex-1 flex-col items-center active:scale-95 transition';
  return href ? (
    <a href={href} className={cls}>{body}</a>
  ) : (
    <button type="button" onClick={onClick} className={cls}>{body}</button>
  );
}

export default function DriverRentals({
  open, mine, waiting, online, busy, onAccept, onWithdraw, onShowRoute, onChat, unread, onConfirmPaid, onComplete,
}) {
  const { t, lang } = useLang();
  const loc = lang === 'tl' ? 'fil-PH' : 'en-PH';
  const time = (iso) => new Date(iso).toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit' });
  const day = (iso) => new Date(iso).toLocaleDateString(loc, { weekday: 'long' });

  const byShed = {};
  (waiting || []).forEach((w) => {
    if (w.kind !== 'terminal') return;
    byShed[w.shedId] = byShed[w.shedId] || { name: w.name, n: 0 };
    byShed[w.shedId].n += 1;
  });
  const waitList = Object.values(byShed);

  return (
    <div className="pb-4">
      <h1 className="px-1 pb-1 pt-1 text-3xl font-extrabold tracking-tight">{t('tab.requests')}</h1>

      {/* Bukas na rental */}
      <p className="ios-head !pt-3">{t('drv.rentTitle')}</p>
      {open.length === 0 ? (
        <div className="rounded-2xl bg-white px-4 py-5 text-center text-sm text-gray-500">{t('drv.rentNone')}</div>
      ) : (
        <div className="space-y-3">
          {open.map((r) => (
            <div key={r.id} className="space-y-3 rounded-2xl bg-white p-4">
              <div className="flex items-center gap-3">
                <DateTile iso={r.event_at} lang={lang} />
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold leading-tight">{day(r.event_at)}, {time(r.event_at)}</p>
                  <p className="truncate text-sm text-gray-500">🏁 {r.dest_note}</p>
                  <p className="truncate text-xs text-gray-400">
                    {t('drv.rentNear').replace('{d}', formatDistance(r.distance_m)).replace('{name}', r.origin_name || '')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-extrabold leading-none">{peso(r.flat_fare)}</p>
                  <p className="mt-1 text-[11px] text-gray-500">/ 🛺</p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full bg-amber-50 px-2.5 py-1 font-bold text-accent">
                  {t('drv.rentTaken').replace('{a}', r.accepted).replace('{n}', r.trucks)}
                </span>
              </div>
              <button className="btn-primary" disabled={busy} onClick={() => onAccept(r.id)}>
                {t('drv.rentAccept')}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Tinanggap */}
      <p className="ios-head">{t('drv.rentMine')}</p>
      {mine.length === 0 ? (
        <div className="rounded-2xl bg-white px-4 py-5 text-center text-sm text-gray-500">{t('drv.rentMineNone')}</div>
      ) : (
        <div className="space-y-3">
          {mine.map((r) => (
            <div key={r.id} className="overflow-hidden rounded-2xl bg-white">
              <div className="flex items-center gap-3 p-4">
                <DateTile iso={r.event_at} lang={lang} />
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold leading-tight">{day(r.event_at)}, {time(r.event_at)}</p>
                  <p className="truncate text-sm text-gray-500">👤 {r.customer}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-extrabold leading-none">{peso(r.flat_fare)}</p>
                  <p className="mt-1 text-[11px] text-gray-500">
                    {t('drv.rentTaken').replace('{a}', r.accepted).replace('{n}', r.trucks)}
                  </p>
                </div>
              </div>
              <p className="text-xs font-semibold text-accent">
                    {r.trip_type === 'round_trip' ? `🔁 ${t('trip.round')} · ${t('trip.returnLabel')}: ${new Date(r.return_at).toLocaleString(loc, { weekday: 'long', hour: 'numeric', minute: '2-digit' })}` : t('trip.one')}
                  </p>

              {/* Ruta: sundo -> destinasyon */}
              <div className="mx-4 rounded-xl bg-gray-50 px-3 py-2.5 text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500" />
                  <span className="truncate">{r.pickup_note || '—'}</span>
                </div>
                <div className="ml-[4px] h-3 border-l-2 border-dotted border-gray-300" />
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-violet-600" />
                  <span className="truncate font-semibold">{r.dest_note}</span>
                </div>
              </div>

              {/* Mga action */}
              <div className="flex gap-1 px-2 pb-3 pt-4">
                <Act icon="🗺️" label={t('drv.showRoute')} tone="bg-violet-100" onClick={() => onShowRoute(r.id)} />
                <Act icon="💬" label={t('chat.open')} tone="bg-brand-soft" dot={unread?.has(r.id)} onClick={() => onChat(r)} />
                <Act icon="📞" label={t('drv.rentCall')} tone="bg-emerald-100" href={`tel:${r.phone}`} />
              </div>
              <div className="mx-4 mb-3">
                {r.confirmed ? (
                  <p className="rounded-xl bg-emerald-50 px-3 py-2 text-center text-sm font-bold text-available">✓ {t('pay.confirmed')}</p>
                ) : r.declared ? (
                  <div className="space-y-2 rounded-xl bg-amber-50 p-3">
                    <p className="text-sm font-semibold text-accent">{t('pay.awaiting')}</p>
                    <button className="btn-primary" disabled={busy} onClick={() => onConfirmPaid(r.id)}>{t('pay.receive')}</button>
                  </div>
                ) : (
                  <p className="rounded-xl bg-gray-50 px-3 py-2 text-center text-sm text-gray-500">{t('pay.unpaid')}</p>
                )}
              </div>
              <div className="mx-4 mb-3">
                <button className="btn-dark" disabled={busy}
                  onClick={() => window.confirm(t('trip.confirmDone')) && onComplete(r.id)}>
                  ✓ {t('trip.done')}
                </button>
              </div>
              {r.can_withdraw && (
                <button
                  className="w-full border-t border-black/5 py-3 text-sm font-semibold text-full"
                  disabled={busy}
                  onClick={() => window.confirm(t('drv.confirmWithdraw')) && onWithdraw(r.id)}
                >
                  {t('drv.rentWithdraw')}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {mine.length > 0 && <p className="ios-foot">{t('drv.rentWithdrawNote')}</p>}

      {/* Naghihintay sa terminal */}
      <p className="ios-head">{t('drv.rentWaitTitle')}</p>
      <div className="ios-group">
        {!online || waitList.length === 0 ? (
          <div className="ios-row justify-center text-gray-500">
            {online ? t('drv.rentWaitNone') : t('drv.goOnlineMap')}
          </div>
        ) : (
          waitList.map((w) => (
            <div key={w.name} className="ios-row">
              <span className="font-semibold">🚏 {w.name}</span>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-accent">
                {t('drv.rentWaitAt').replace('{n}', w.n)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}