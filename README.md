# Álbum de Año Nuevo

Un sitio estático con una entrada de recortes animados, una cuenta regresiva y 48 espacios para fotos. El álbum se puede recorrer mes a mes o filtrar por trimestre.

Abre `public/index.html` en un navegador o sirve la carpeta `public` con `python3 -m http.server 3000 --directory public`.

## Personalizar

- Cambia `anio` en `public/recuerdos.js`. La cuenta regresiva usa la medianoche del 1 de enero en la hora local de quien abre el sitio.
- Guarda las imágenes en `public/assets/fotos/` y agrega una entrada por foto al arreglo `fotos`. Usa `mes` del 1 al 12 y `archivo` con la ruta relativa. Puedes incluir `titulo`, `detalle` y `alt`.
- El álbum muestra al menos 48 espacios. Si agregas más fotos, la galería se amplía y la primera foto por orden cronológico aparece en la portada.

Las fuentes y sus licencias están en `public/assets/fonts/`.
