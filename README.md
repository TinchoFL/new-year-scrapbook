# New Year’s Scrapbook

A static site with an animated cutout intro, a countdown to midnight, and 48 photo placeholders. Browse the album month by month or filter it by quarter.

Open `docs/index.html` in your browser or serve the `docs` folder with `python3 -m http.server 3000 --directory docs`.

For GitHub Pages, use **Settings → Pages → Deploy from a branch** and select `main` and `/docs`.

## Customize

- Set `anio` in `docs/recuerdos.js`. The countdown ends at midnight on January 1 in each visitor’s local time.
- Save your images in `docs/assets/fotos/` and add one entry per photo to the `fotos` array. Set `mes` to a month number from 1 to 12 and `archivo` to the image’s relative path. The `titulo`, `detalle`, and `alt` fields are optional.
- The album has room for at least 48 photos and expands if you add more. The first photo in chronological order appears on the cover.

The fonts and their licenses are in `docs/assets/fonts/`.
