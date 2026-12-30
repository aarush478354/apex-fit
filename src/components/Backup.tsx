import { Download, Upload } from 'lucide-react';
import { useState } from 'react';
import { stateStorage, vault } from '@storage';
import { today, useStore } from '../store/useStore';
import type { Photo } from '../types';
import { Sheet } from './ui';

const KEY = 'apexfit-v1';
interface File_ { app: 'apexfit'; state: string; photos: Photo[] }

/** One file holding everything typed into the app, photos included. */
export function Backup() {
  const [pending, setPending] = useState<File_ | null>(null);
  const [note, setNote] = useState('');

  const save = async () => {
    try {
      const data: File_ = { app: 'apexfit', state: (await stateStorage.getItem(KEY)) ?? JSON.stringify({ state: useStore.getState(), version: 0 }), photos: await vault.all() };
      const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: `apex-fit-backup-${today()}.json` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNote('Backup downloaded.');
    } catch { setNote('Could not create the backup.'); }
  };
  const read = async (file?: File) => {
    if (!file) return;
    try {
      const d = JSON.parse(await file.text()) as File_;
      if (d.app !== 'apexfit' || !Array.isArray(d.photos) || !JSON.parse(d.state).state) throw new Error();
      setPending(d); setNote('');
    } catch { setNote('That is not an APEX FIT backup file.'); }
  };
  const restore = async () => {
    try {
      for (const p of pending!.photos) await vault.put(p);
      await stateStorage.setItem(KEY, pending!.state);
      await useStore.persist.rehydrate();
      setNote('Backup restored.');
    } catch { setNote('Could not restore the backup.'); }
    setPending(null);
  };

  return (
    <section className="glass space-y-2 p-4">
      <h2 className="font-semibold">Backup</h2>
      <p className="text-sm text-zinc-400">Save a copy of your lifts, food and photos, or load one on another device.</p>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-ghost" onClick={() => void save()}><Download size={16} />Save backup</button>
        <label className="btn-ghost cursor-pointer"><Upload size={16} />Restore
          <input type="file" accept=".json,application/json" className="sr-only" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
      </div>
      {note && <p role="status" className="text-sm text-emerald">{note}</p>}
      <Sheet open={!!pending} onClose={() => setPending(null)} title="Restore this backup?">
        <p className="mb-4 text-zinc-400">It replaces the lifts and food currently in the app.</p>
        <button className="btn-primary w-full" onClick={() => void restore()}>Restore</button>
      </Sheet>
    </section>
  );
}
