import { useEffect, useRef, useState } from 'react';
import { useLang } from '../context/LanguageContext';
import { formatDistance } from '../utils/geo';
import useTricycleFilter from '../hooks/useTricycleFilter';
import MapView from '../components/Map/MapView';
import FlyToLayer from '../components/Map/FlyToLayer';
import RoadsideLayer from '../components/Map/RoadsideLayer';
import PaymentSelector from '../components/Commuter/PaymentSelector';
import ActiveTricycles from '../components/Commuter/ActiveTricycles';
import DriverCard from '../components/Commuter/DriverCard';
import Sheet from '../components/Commuter/Sheet';
import AppHeader from '../components/common/AppHeader';
import AppTabs from '../components/common/AppTabs';
import QrModal from '../components/common/QrModal';
import DriverMap from '../components/Driver/DriverMap';
import DriverRentals from '../components/Driver/DriverRentals';

const peso = (n) => `₱${Number(n).toLocaleString('en-PH')}`;
const findShed = (sheds, prefix) =>
  sheds.find((s) => s.shed_name.toLowerCase().startsWith(prefix)) ?? sheds[0];

/* ---------------- Group chat (sample) ---------------- */
function DemoChat({ sim, me, onClose }) {
  const { t } = useLang();
  const [text, setText] = useState('');
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [sim.chat.length]);

  const mineSide = me === 'passenger' ? 'passenger' : 'driver';
  const nameOf = (m) => (m.who === 'driver' ? '🛺 DEMO-DRV · Pedro' : '👤 Ana');

  return (
    <div className="absolute inset-0 z-[2500] flex flex-col bg-brand-soft">
      <header className="flex items-center gap-3 bg-brand px-4 py-3">
        <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white">←</button>
        <p className="min-w-0 flex-1 truncate text-lg font-extrabold">💬 {t('chat.group')}</p>
      </header>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {sim.chat.length === 0 && <p className="pt-10 text-center text-sm text-gray-500">{t('chat.empty')}</p>}
        {sim.chat.map((m) => {
          const mine = m.who === mineSide;
          return (
            <div key={m.id} className={'flex ' + (mine ? 'justify-end' : 'justify-start')}>
              <div className={'max-w-[80%] space-y-1 rounded-2xl px-3 py-2 text-sm shadow-sm ' + (mine ? 'rounded-br-md bg-brand' : 'rounded-bl-md bg-white')}>
                {!mine && <p className="text-xs font-extrabold text-accent">{nameOf(m)}</p>}
                {m.receipt && (
                  <>
                    <p className="rounded-lg bg-white/70 px-2 py-1 text-xs font-bold">💸 {t('chat.payFor').replace('{plate}', 'DEMO-DRV')}</p>
                    <div className="flex h-28 w-40 items-center justify-center rounded-xl bg-white text-xs font-bold text-gray-500">🧾 GCash</div>
                  </>
                )}
                {m.body && <p>{m.body}</p>}
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form
        onSubmit={(e) => { e.preventDefault(); if (text.trim()) { sim.sendChat(mineSide, text.trim()); setText(''); } }}
        className="flex gap-2 border-t border-black/5 bg-white p-3">
        <input className="input h-12 flex-1" placeholder={t('chat.placeholder')} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="h-12 rounded-full bg-brand px-5 font-extrabold">➤</button>
      </form>
    </div>
  );
}

/* ---------------- Rent panel (sample) ---------------- */
function DemoRentPanel({ sim, onChat }) {
  const { t, lang } = useLang();
  const [form, setForm] = useState(false);
  const [count, setCount] = useState(2);
  const [tripType, setTripType] = useState('round_trip');
  const [qr, setQr] = useState(false);
  const loc = lang === 'tl' ? 'fil-PH' : 'en-PH';
  const fmt = (iso) => new Date(iso).toLocaleString(loc, { weekday: 'long', hour: 'numeric', minute: '2-digit' });

  if (form && !sim.rental) {
    const per = (sim.flatFare + 80) * (tripType === 'round_trip' ? 2 : 1);
    return (
      <form className="space-y-3" onSubmit={(e) => {
        e.preventDefault(); sim.createRental(findShed(sim.sheds, 'libon').id, count, tripType); setForm(false);
      }}>
        <div className="grid grid-cols-2 gap-2">
          {[['one_way', 'trip.one'], ['round_trip', 'trip.round']].map(([v, k]) => (
            <button key={v} type="button" onClick={() => setTripType(v)}
              className={'rounded-2xl border-2 p-3 text-left font-bold ' + (tripType === v ? 'border-brand-dark bg-white' : 'border-transparent bg-gray-100')}>
              {t(k)}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <span className="font-semibold">🛺 {t('rent.count')}</span>
          <span className="flex items-center gap-3">
            <button type="button" className="h-9 w-9 rounded-full bg-gray-100 text-xl font-bold" onClick={() => setCount((c) => Math.max(1, c - 1))}>−</button>
            <span className="w-6 text-center text-lg font-extrabold">{count}</span>
            <button type="button" className="h-9 w-9 rounded-full bg-gray-100 text-xl font-bold" onClick={() => setCount((c) => Math.min(20, c + 1))}>+</button>
          </span>
        </div>
        <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm">📍 {t('dn.nearBonbon')} → 🏁 {findShed(sim.sheds, 'libon').shed_name}</p>
        <div className="flex items-end justify-between rounded-2xl bg-brand-soft p-3">
          <span className="text-sm">{t('rent.rate').replace('{n}', per)} × {count}</span>
          <span className="text-2xl font-extrabold">{peso(per * count)}</span>
        </div>
        <button type="submit" className="btn-primary">{t('rent.submit')}</button>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-600">{t('rent.intro')}</p>
      {!sim.rental && <button className="btn-primary" onClick={() => setForm(true)}>＋ {t('rent.cta')}</button>}
      {sim.myRentals.map((r) => {
        const d = r.drivers[0];
        return (
          <div key={r.id} className="space-y-2 rounded-2xl bg-white p-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-extrabold">{fmt(r.event_at)}</p>
                <p className="truncate text-sm text-gray-500">🏁 {r.dest_note} · 🛺 ×{r.trucks}</p>
                <p className="text-xs font-semibold text-accent">
                  {r.trip_type === 'round_trip' ? `🔁 ${t('trip.round')} · ${t('trip.returnLabel')}: ${fmt(r.return_at)}` : t('trip.one')}
                </p>
              </div>
              <p className="text-xl font-extrabold">{peso(r.total)}</p>
            </div>
            <p className={'rounded-xl bg-gray-50 px-3 py-2 text-sm font-bold ' + (r.accepted >= r.trucks ? 'text-available' : 'text-accent')}>
              {t('rent.confirmed').replace('{a}', r.accepted).replace('{n}', r.trucks)}
            </p>
            {d && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 px-3 py-2 text-sm">
                <p className="min-w-0 truncate">🛺 <b>{d.plate}</b> · {d.first_name}</p>
                {d.done ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-available">✓ {t('trip.doneTag')}</span>
                ) : d.confirmed ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-available">✓ {t('pay.confirmed')}</span>
                ) : d.declared ? (
                  <span className="text-xs font-semibold text-accent">{t('pay.declared')}</span>
                ) : (
                  <span className="flex gap-1.5">
                    <button className="rounded-full bg-white px-3 py-1.5 text-xs font-extrabold shadow-sm" onClick={() => setQr(true)}>💳 {t('qrm.show')}</button>
                    <button className="rounded-full bg-brand px-3 py-1.5 text-xs font-extrabold" onClick={sim.declarePaid}>{t('pay.declare')}</button>
                  </span>
                )}
              </div>
            )}
            {d && (
              <button className="flex w-full items-center justify-between rounded-xl bg-brand-soft px-3 py-2.5 text-sm font-semibold" onClick={onChat}>
                <span>💬 {t('chat.group')} (2)</span><span className="text-gray-400">›</span>
              </button>
            )}
            <button className="w-full py-1 text-sm font-semibold text-full" onClick={sim.cancelRental}>{t('rent.cancel')}</button>
          </div>
        );
      })}
      {qr && <QrModal url={sim.myRentals[0]?.drivers[0]?.qr} plate="DEMO-DRV" onClose={() => setQr(false)} />}
    </div>
  );
}

/* ---------------- Passenger ---------------- */
export function DemoPassenger({ sim, step, payId, setPayId }) {
  const { t } = useLang();
  const [tab, setTab] = useState('home');
  const [selectedId, setSelectedId] = useState(null);
  const [focus, setFocus] = useState(null);
  const [chat, setChat] = useState(false);
  const [waitMode, setWaitMode] = useState(false);
  const f = useTricycleFilter(sim.vehicles, sim.sheds);

  const bonbon = findShed(sim.sheds, 'bonbon');
  const polangui = findShed(sim.sheds, 'polangui');

  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    if (step === 0) { setTab('home'); setSelectedId(null); f.setMode('all'); }
    if (step === 1) { setTab('home'); setSelectedId(null); f.setMode('route'); f.changeOrigin(bonbon.id); f.setDestId(polangui.id); }
    if (step === 2) { setTab('home'); f.setMode('all'); }
    if (step === 3) setTab('rent');
    if (step === 6) { setTab('rent'); }
    if (step === 8) { setTab('rent'); setChat(false); }
  }, [step]);
  /* eslint-enable react-hooks/exhaustive-deps */

  const selected = sim.vehicles.find((v) => v.id === selectedId) ?? null;
  const selectedRow = f.rows.find((r) => r.driver.id === selectedId) ?? null;
  const payDriver = sim.vehicles.find((v) => v.id === payId);
  const dimming = tab === 'home' && f.mode === 'route' && f.ready;
  const highlightIds = dimming ? new Set(f.rows.map((r) => r.driver.id)) : null;

  function select(id) {
    const d = sim.vehicles.find((x) => x.id === id);
    setSelectedId(id);
    if (d) setFocus({ pos: [d.current_latitude, d.current_longitude], ts: Date.now() });
  }

  const pins = tab === 'home' && sim.roadside
    ? [{ id: 'rs', latitude: sim.roadside[0], longitude: sim.roadside[1] }] : [];

  const legend = [
    { color: 'bg-available', label: t('map.legend.available') },
    { color: 'bg-full', label: t('map.legend.full') },
    { color: 'bg-blue-600', label: t('map.legend.terminal') },
    { color: 'bg-amber-500', label: t('map.legend.signaled') },
  ];
  if (dimming) legend.push({ color: 'bg-gray-300', label: t('map.fadedNote') });

  const TABS = [
    { id: 'home', icon: '🛺', label: t('tab.home') },
    { id: 'rent', icon: '🎉', label: t('tab.rent') },
  ];

  return (
    <div className="relative flex h-full flex-col bg-brand-soft">
      <AppHeader badge={`● ${sim.vehicles.length} ${t('map.online')}`} />

      {tab === 'home' ? (
        <div className="relative isolate min-h-0 flex-1">
          <div className="absolute inset-0">
            <MapView
              sheds={sim.sheds} drivers={sim.vehicles} highlightIds={highlightIds}
              waitingByShed={sim.waitingByShed} busy={false}
              onSignal={sim.signal} onCancel={sim.unsignal} onSelect={select}
              extra={<><RoadsideLayer signals={pins} picked={null} picking={false} onPick={() => {}} dest={null} label={t('wait.me')} /><FlyToLayer focus={focus} /></>}
            />
          </div>
          <div className="pointer-events-none absolute left-3 right-14 top-3 z-[1100]">
            <div className="no-scrollbar pointer-events-auto flex gap-2 overflow-x-auto">
              {legend.map((l) => (
                <span key={l.label} className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold shadow">
                  <span className={`h-2.5 w-2.5 rounded-full ${l.color}`} />{l.label}
                </span>
              ))}
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1100]">
            {selected ? (
              <DriverCard driver={selected} row={selectedRow} onPay={setPayId} onClose={() => setSelectedId(null)} />
            ) : (
              <Sheet key="home" title={t('tab.tricycles')}>
                {sim.roadside ? (
                  <div className="mb-3 flex items-center justify-between rounded-2xl bg-amber-50 p-3">
                    <p className="font-bold">🧍 {t('wait.active')}</p>
                    <button className="rounded-full bg-white px-4 py-2 text-sm font-bold shadow" onClick={sim.stopRoadside}>{t('wait.stop')}</button>
                  </div>
                ) : (
                  <button className="btn-primary mb-3" onClick={sim.waitRoadside}>🧍 {t('wait.here')}</button>
                )}
                <ActiveTricycles f={f} sheds={sim.sheds} />
              </Sheet>
            )}
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <h1 className="pb-2 text-3xl font-extrabold tracking-tight">{t('tab.rent')}</h1>
          <DemoRentPanel sim={sim} onChat={() => setChat(true)} />
        </div>
      )}

      <AppTabs tabs={TABS} tab={tab} onChange={(x) => { setTab(x); setSelectedId(null); }} />
      {chat && <DemoChat sim={sim} me="passenger" onClose={() => setChat(false)} />}
      {payId && <PaymentSelector driver={payDriver} onClose={() => setPayId(null)} />}
    </div>
  );
}

/* ---------------- Driver ---------------- */
function DemoDriverSheet({ sim, rentRoute }) {
  const { t } = useLang();
  const [open, setOpen] = useState(true);
  const { me } = sim;
  const isAvail = me.status === 'available';

  useEffect(() => { if (rentRoute) setOpen(false); }, [rentRoute?.rental?.id]); // eslint-disable-line

  const routeCard = rentRoute && (() => {
    const r = rentRoute.rental;
    const info = rentRoute.info;
    const leg = (color, label, l) => (
      <div className="rounded-xl bg-white p-2">
        <p className="flex items-center gap-1.5 font-bold"><span className={'h-2.5 w-2.5 rounded-full ' + color} />{label}</p>
        <p className="text-gray-600">{l && l.distance != null ? `${formatDistance(l.distance)} · ${Math.max(1, Math.round(l.duration / 60))} min` : '…'}</p>
      </div>
    );
    return (
      <div className="space-y-2 rounded-2xl border-2 border-violet-200 bg-violet-50 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-violet-700">{t('drv.routeTitle')}</p>
            <p className="font-bold">👤 {r.customer}</p>
            <p className="truncate text-sm">🏁 {r.dest_note}</p>
          </div>
          <button onClick={rentRoute.onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm">✕</button>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {leg('bg-blue-600', t('drv.legPickup'), info?.toPickup)}
          {leg('bg-violet-600', t('drv.legDest'), info?.trip)}
        </div>
      </div>
    );
  })();

  return (
    <div className="max-h-[62%] overflow-y-auto rounded-t-[1.75rem] bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.18)]">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full justify-center pb-1 pt-2.5">
        <span className="h-1.5 w-10 rounded-full bg-gray-300" />
      </button>
      <div className="space-y-3 px-4 pb-4">
        {open ? routeCard : rentRoute && (
          <button type="button" onClick={() => setOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-violet-50 px-3 py-2 text-left text-sm font-bold text-violet-700">
            <span className="truncate">🎉 {t('drv.routeTitle')} · {rentRoute.rental.customer}</span><span>⌃</span>
          </button>
        )}

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-lg font-extrabold leading-tight">{me.online ? t('shift.online') : t('shift.offline')}</p>
            <p className="truncate text-xs text-gray-500">{me.online ? t('shift.onlineDesc') : t('shift.offlineDesc')}</p>
          </div>
          <button onClick={() => sim.setOnline(!me.online)}
            className={'h-11 shrink-0 rounded-full px-5 text-sm font-extrabold ' + (me.online ? 'bg-gray-100 text-ink' : 'bg-brand text-ink shadow')}>
            {me.online ? t('shift.goOffline') : t('shift.goOnline')}
          </button>
        </div>

        {open && (
          <>
            <button type="button" onClick={() => sim.setStatus(isAvail ? 'full' : 'available')}
              className={'w-full rounded-2xl p-3 text-left ' + (isAvail ? 'bg-green-50' : 'bg-rose-50')}>
              <p className="text-xs font-semibold text-gray-500">{t('seat.title')}</p>
              <p className={'mt-1 text-sm font-extrabold ' + (isAvail ? 'text-available' : 'text-full')}>
                {isAvail ? '🪑 ' + t('seat.available') : '🚫 ' + t('seat.full')}
              </p>
            </button>

            {me.online && (
              <div className="space-y-2 rounded-2xl bg-amber-50 p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-gray-500">🧍 {t('drv.wpTitle')}</p>
                {sim.roadside ? (
                  <p className="text-sm font-semibold">{t('drv.wpAway').replace('{d}', '150 m')}</p>
                ) : (
                  <p className="text-sm text-gray-500">{t('drv.wpNone')}</p>
                )}
              </div>
            )}

            <div className="flex items-center gap-3 rounded-2xl bg-brand-soft px-3 py-2.5">
              <span className="text-lg">🛣️</span>
              <p className="min-w-0 flex-1 text-xs font-bold leading-snug">{t('line.direct_polangui')}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function DemoDriver({ sim, step }) {
  const { t } = useLang();
  const [tab, setTab] = useState('home');
  const [routeInfo, setRouteInfo] = useState(null);
  const [chat, setChat] = useState(false);
  const { me } = sim;
  const mine = sim.driverMine[0] ?? null;
  const routing = !!(mine && sim.rental?.showRoute);

  useEffect(() => {
    if (step === 2) setTab('home');
    if (step === 4 || step === 5 || step === 6) setTab('requests');
    if (step === 7) setTab('home');
    if (step === 8) setTab('requests');
  }, [step]);

  useEffect(() => { if (!routing) setRouteInfo(null); }, [routing]);

  const routeProps = routing
    ? { me: me.pos, pickup: [mine.pickup_lat, mine.pickup_lng], dest: [mine.dest_lat, mine.dest_lng] }
    : null;

  const banner = routing ? (
    <div className="rounded-2xl bg-violet-600 px-4 py-3 text-white shadow-lg">
      <p className="text-lg font-extrabold leading-tight">🎉 {t('drv.routeTitle')}</p>
      <p className="truncate text-xs font-semibold text-white/90">🏁 {mine.dest_note}</p>
    </div>
  ) : (
    <div className="inline-block rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-gray-600 shadow">
      {me.online ? t('drv.rentWaitNone') : t('drv.goOnlineMap')}
    </div>
  );

  const TABS = [
    { id: 'home', icon: '🏠', label: t('tab.home') },
    { id: 'requests', icon: '🎉', label: t('tab.requests') },
  ];

  return (
    <div className="relative flex h-full flex-col bg-brand-soft">
      <AppHeader badge="DEMO-DRV" />

      {tab === 'home' ? (
        <div className="relative min-h-0 flex-1">
          <DriverMap
            fill sheds={sim.sheds}
            waiting={[...sim.terminalWaiting, ...sim.roadsideWaiting]}
            pickup={null} me={me.pos} banner={banner}
            recenterLabel={t('drv.center')} meLabel={t('drv.me')}
            route={routeProps} onRouteInfo={setRouteInfo}
          />
          <div className="absolute inset-x-0 bottom-0 z-10 max-h-full">
            <DemoDriverSheet
              sim={sim}
              rentRoute={routing ? { rental: mine, info: routeInfo, onClose: () => sim.showRoute(false) } : null}
            />
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <main className="px-4 py-4">
            <DriverRentals
              open={sim.driverOpenRentals} mine={sim.driverMine}
              waiting={sim.terminalWaiting} online={me.online} busy={false}
              unread={new Set()}
              onChat={() => setChat(true)}
              onAccept={() => sim.accept()}
              onWithdraw={() => sim.withdraw()}
              onConfirmPaid={() => sim.confirmPaid()}
              onComplete={() => sim.completeTrip()}
              onShowRoute={() => { setRouteInfo(null); sim.showRoute(true); setTab('home'); }}
            />
          </main>
        </div>
      )}

      <AppTabs tabs={TABS} tab={tab} onChange={setTab} />
      {chat && <DemoChat sim={sim} me="driver" onClose={() => setChat(false)} />}
    </div>
  );
}