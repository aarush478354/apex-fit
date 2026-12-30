# APEX FIT

    npm install
    npm run dev            # local development (data saved on this device)
    npm run build          # type-check + production build to dist/
    npm run build:preview  # in-memory storage, for sandboxed previews

## Layout
- src/components  screens and UI
- src/hooks       timers
- src/data        exercise and food databases
- src/types       shared TypeScript types
- src/store       Zustand state (persisted)
- src/lib         strength math, nutrition, audio, storage adapters

## Limits
- The AI physique evaluator is a mockup; it does not analyze photos.
- Water reminders only fire while the app is open.
- Camera access needs https or localhost.
- Data is per browser. Clearing site data deletes it; use Backup in My Lifts to save a copy. There is no sync.
- When editing the app, keep the storage key `apexfit-v1` and photo database `apexfit-vault`, and only add new fields, so saved data survives updates.
- Exercise thumbnails are placeholders; food values are approximate.
