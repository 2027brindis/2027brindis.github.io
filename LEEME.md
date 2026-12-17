# Brindis

Web de Año Nuevo: cada persona arma su buzón de brindis, comparte el link y sus amigos eligen una copa, le dejan un deseo (con link o foto si quieren) y la copa se suma a una mesa. Los mensajes se leen todos juntos a la medianoche del 1° de enero de 2027 (hora de Argentina).

## Archivos

- `index.html`, `estilos.css`, `app.js`: la página. No hace falta tocarlos.
- `config.js`: lo único que se edita (dirección y clave pública de Supabase, y el alias de colaboración).
- `supabase.sql`: se pega una sola vez en el SQL Editor de Supabase. Crea las tablas y el candado.

## Probar sin base de datos

Abrí `index.html?demo=cerrado` o `index.html?demo=abierto` para ver cómo queda un buzón antes y después de la medianoche, con copas de ejemplo.

## Cómo funciona el candado

Los visitantes no pueden leer las tablas directamente. Solo pueden usar cinco funciones de la base de datos, y la que devuelve los mensajes, links y fotos no devuelve nada hasta la fecha de apertura del buzón, según el reloj del servidor.
