import { useLang } from '../../context/LanguageContext';

export default function QrModal({ url, plate, onClose }) {
  const { t } = useLang();

  async function download() {
    try {
      const blob = await (await fetch(url)).blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `qr-${plate || 'driver'}.png`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      window.open(url, '_blank');
    }
  }

  return (
    <div className="fixed inset-0 z-[2600] flex items-end justify-center bg-black/50" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-[2rem] bg-white px-5 pb-8 pt-3" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-gray-300" />
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-extrabold">💳 {t('qrm.title')}</h3>
          <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100">✕</button>
        </div>
        {plate && <p className="mt-1 text-sm text-gray-500">🛺 {plate}</p>}
        <img src={url} alt="QR" className="mx-auto mt-4 w-full max-w-[260px] rounded-2xl border border-gray-200 p-3" />
        <p className="mt-3 text-center text-sm text-gray-600">{t('qrm.hint')}</p>
        <button className="btn-primary mt-4" onClick={download}>⬇️ {t('qrm.download')}</button>
      </div>
    </div>
  );
}