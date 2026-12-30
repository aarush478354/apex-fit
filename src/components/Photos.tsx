import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Lock, Sparkles, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PERSISTENT, vault } from '@storage';
import { today, uid } from '../store/useStore';
import type { Photo, Pose } from '../types';
import { Pills, Sheet } from './ui';

const POSES: Pose[] = ['Front', 'Side', 'Back'];
const STEPS = ['Aligning frame…', 'Mapping posture…', 'Checking lighting…', 'Writing notes…'];

/** Framing guide drawn over the live camera. */
function Silhouette({ pose }: { pose: Pose }) {
  return (
    <svg viewBox="0 0 300 400" className="pointer-events-none absolute inset-0 h-full w-full" fill="rgba(139,92,246,0.14)" stroke="rgba(255,255,255,0.55)" strokeWidth="2" strokeDasharray="6 5" aria-hidden>
      {pose === 'Side' ? (
        <path d="M150 34c18 0 28 14 27 32-1 14-8 22-15 27l1 12c18 8 24 28 22 52l-8 60c6 22 5 40 0 62l-6 92h20v12h-48l-4-110-10-68c-8-30-8-72 6-92l8-10-2-10c-9-6-13-15-13-27 0-18 8-32 22-32z" />
      ) : (
        <path d="M150 32c17 0 26 13 26 30 0 14-6 24-14 29v12l44 16c12 6 16 18 18 34l12 88-18 4-22-84-10 46 10 40-10 134h16v10h-42l-8-124h-4l-8 124h-42v-10h16l-10-134 10-40-10-46-22 84-18-4 12-88c2-16 6-28 18-34l44-16V91c-8-5-14-15-14-29 0-17 9-30 26-30z" />
      )}
      {pose === 'Back' && <path d="M150 104v96" fill="none" />}
      <line x1="20" y1="391" x2="280" y2="391" />
    </svg>
  );
}

/** Center-crop to 3:4 so every check-in shares the same frame. */
function toFrame(img: CanvasImageSource, w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = 600; c.height = 800;
  const k = Math.max(600 / w, 800 / h);
  c.getContext('2d')!.drawImage(img, (600 - w * k) / 2, (800 - h * k) / 2, w * k, h * k);
  return c.toDataURL('image/jpeg', 0.85);
}

export function Photos() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [pose, setPose] = useState<Pose>('Front');
  const [date, setDate] = useState(today());
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState('');
  const [ids, setIds] = useState<[string, string]>(['', '']);
  const [mode, setMode] = useState<'Slider' | 'Side by side'>('Slider');
  const [split, setSplit] = useState(50);
  const [step, setStep] = useState(-1);
  const [remove, setRemove] = useState<Photo | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const pending = useRef(false);
  const alive = useRef(true);

  const refresh = () => vault.all()
    .then((p) => setPhotos(p.sort((a, b) => a.takenAt.localeCompare(b.takenAt))))
    .catch(() => setError('Could not open the photo vault.'));
  useEffect(() => { alive.current = true; void refresh(); return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, [stream]);

  const set = photos.filter((p) => p.pose === pose);
  const a = set.find((p) => p.id === ids[0]) ?? set[0];
  const b = set.find((p) => p.id === ids[1]) ?? set[set.length - 1];
  const week = (p: Photo) => Math.floor((Date.parse(p.takenAt) - Date.parse(set[0].takenAt)) / 604_800_000) + 1;
  const label = (p: Photo) => `Week ${week(p)} · ${p.takenAt}`;

  useEffect(() => { setStep(-1); }, [pose, b?.id]);
  useEffect(() => {
    if (step < 0 || step >= STEPS.length) return;
    const t = setTimeout(() => setStep(step + 1), 900);
    return () => clearTimeout(t);
  }, [step]);
  const scanning = step >= 0 && step < STEPS.length;

  const save = async (src: string) => {
    try { await vault.put({ id: uid(), pose, takenAt: date || today(), src }); setError(''); setIds(['', '']); await refresh(); }
    catch { setError('Could not save the photo. Device storage may be full.'); }
  };
  const openCamera = async () => {
    if (pending.current) return;
    pending.current = true;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (alive.current) { setStream(s); setError(''); } else s.getTracks().forEach((t) => t.stop());
    } catch { setError('Camera unavailable or permission denied. Upload a photo instead.'); }
    pending.current = false;
  };
  const upload = (file?: File) => {
    if (!file) return;
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { void save(toFrame(img, img.width, img.height)); URL.revokeObjectURL(url); };
    img.onerror = () => { setError('That file is not a readable image.'); URL.revokeObjectURL(url); };
    img.src = url;
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Progress Photos</h1>
        <p className="mt-1 flex gap-2 text-sm text-zinc-400"><Lock size={16} className="shrink-0 text-emerald" />
          {PERSISTENT ? 'Stored only in this browser. Nothing is uploaded.' : 'Preview: photos stay in this tab and are cleared on reload. Nothing is uploaded.'}</p>
      </div>
      <Pills items={POSES} value={pose} onChange={setPose} />

      <div className="relative mx-auto aspect-[3/4] w-full max-w-xs overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-zinc-900 to-black">
        {stream && <video ref={video} autoPlay playsInline muted className="h-full w-full object-cover" />}
        <Silhouette pose={pose} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {stream ? (
          <>
            <button className="btn-primary" onClick={() => { const v = video.current!; if (v.videoWidth) { void save(toFrame(v, v.videoWidth, v.videoHeight)); setStream(null); } }}>Capture</button>
            <button className="btn-ghost" onClick={() => setStream(null)}>Close camera</button>
          </>
        ) : (
          <>
            <button className="btn-ghost" onClick={openCamera}><Camera size={16} />Open camera</button>
            <label className="btn-ghost cursor-pointer"><Upload size={16} />Upload
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
          </>
        )}
      </div>
      <label className="flex items-center justify-between gap-3 text-sm text-zinc-400">Date stamp
        <input type="date" className="field !w-auto" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
      </label>
      {error && <p role="alert" className="text-sm text-rose-400">{error}</p>}

      {!set.length && <p className="glass p-5 text-center text-zinc-500">No {pose.toLowerCase()} photos yet. Add two to compare.</p>}
      {set.length > 0 && (
        <section className="glass space-y-3 p-3">
          <Pills items={['Slider', 'Side by side'] as const} value={mode} onChange={setMode} />
          <div className="grid grid-cols-2 gap-2">
            {[a, b].map((p, i) => (
              <select key={i} aria-label={i ? 'After photo' : 'Before photo'} className="field !px-1 !text-xs" value={p.id}
                onChange={(e) => setIds(i ? [a.id, e.target.value] : [e.target.value, b.id])}>
                {set.map((o) => <option key={o.id} value={o.id}>{label(o)}</option>)}
              </select>
            ))}
          </div>
          {mode === 'Slider' ? (
            <div className="relative mx-auto aspect-[3/4] max-w-xs overflow-hidden rounded-2xl">
              <img src={b.src} alt={`After, ${label(b)}`} className="absolute inset-0 h-full w-full object-cover" />
              <img src={a.src} alt={`Before, ${label(a)}`} className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
              <div className="absolute inset-y-0 w-0.5 bg-white" style={{ left: `${split}%` }} />
              <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(+e.target.value)} aria-label="Reveal slider" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {[a, b].map((p, i) => <figure key={i}><img src={p.src} alt={label(p)} className="rounded-2xl" /><figcaption className="mt-1 text-center text-xs text-zinc-500">{label(p)}</figcaption></figure>)}
            </div>
          )}
          <button className="btn-ghost w-full !text-rose-400" onClick={() => setRemove(b)}><Trash2 size={16} />Delete "after" photo</button>
        </section>
      )}

      {b && (
        <section className="glass !border-violet/30 p-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles size={18} className="text-violet" />AI Physique Evaluator</h2>
          <p className="mt-1 text-sm text-zinc-500">Demo only: no model looks at your photo. The notes are a fixed sample.</p>
          <div className="relative mx-auto my-3 aspect-[3/4] max-w-[12rem] overflow-hidden rounded-2xl">
            <img src={b.src} alt="Photo selected for evaluation" className="h-full w-full object-cover" />
            {scanning && (
              <motion.div className="absolute inset-x-0 h-1 bg-violet shadow-[0_0_24px_6px_#8B5CF6]" initial={{ top: '0%' }} animate={{ top: '99%' }} transition={{ duration: 1.2, repeat: Infinity, repeatType: 'reverse', ease: 'linear' }} />
            )}
          </div>
          <AnimatePresence>
            {step >= STEPS.length && (
              <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-3 rounded-2xl bg-violet/10 p-3 text-sm">
                <strong>Sample output:</strong> "Visual assessment indicates enhanced shoulder-to-waist tapering and improved upper lat definition. Lighting consistency: Good. Recommended next check-in: 7 days."
              </motion.p>
            )}
          </AnimatePresence>
          <button className="btn w-full bg-violet text-white" disabled={scanning} onClick={() => setStep(0)}>{scanning ? STEPS[step] : 'Run demo evaluation'}</button>
        </section>
      )}

      <Sheet open={!!remove} onClose={() => setRemove(null)} title="Delete this photo?">
        <p className="mb-4 text-zinc-400">{remove?.pose}, {remove?.takenAt}. This cannot be undone.</p>
        <button className="btn w-full bg-rose-500 text-white" onClick={async () => { await vault.remove(remove!.id); setRemove(null); await refresh(); }}>Delete photo</button>
      </Sheet>
    </div>
  );
}
