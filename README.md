# P2P Map (client-only)

Upload **geotagged JPEG photos**, extract GPS EXIF, render them as editable labeled pins on a **satellite map**, then **crop + export** the map to `map-export.jpg` — all client-side.

## Setup

You need **Node.js 18+** installed.

```bash
npm install
npm run dev
```

## Notes

- **EXIF**: only photos with GPS EXIF tags will create pins. Check DevTools Console for `"[EXIF] extracted …"` logs.
- **Basemap**: uses Esri World Imagery. Export uses `html2canvas` with `useCORS: true`; some tile providers can block canvas export via CORS.

