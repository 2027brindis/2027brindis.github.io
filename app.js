// =====================================================================
//  BRINDIS · lógica de la página
//  No hace falta tocar este archivo. Lo que se configura está en config.js
// =====================================================================

(function () {
  "use strict";

  const cfg = window.BRINDIS_CONFIG || {};
  const URL_BASE = String(cfg.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const CLAVE = String(cfg.SUPABASE_KEY || "").trim();
  const params = new URLSearchParams(location.search);
  const SLUG = (params.get("b") || "").trim();
  const DEMO = params.get("demo"); // "cerrado" o "abierto": vista de prueba sin base de datos
  const CONFIGURADO = /^https?:\/\//.test(URL_BASE) && CLAVE.length > 20 && !/PEGAR_ACA/.test(URL_BASE + CLAVE);
  const APERTURA_DEFECTO = "2027-01-01T00:00:00-03:00";

  const $ = (id) => document.getElementById(id);

  // ---------------------------------------------------------------
  //  Opciones de la copa
  // ---------------------------------------------------------------
  const TIPOS = [
    { id: "flauta", nombre: "Flauta" },
    { id: "vino", nombre: "Copa de vino" },
    { id: "coctel", nombre: "Cóctel" },
    { id: "chopp", nombre: "Chopp" },
  ];
  const BEBIDAS = [
    { id: "champan", nombre: "Champán", color: "#f3d37a" },
    { id: "tinto", nombre: "Vino tinto", color: "#8a1838" },
    { id: "rosado", nombre: "Rosado", color: "#f4a6b8" },
    { id: "cerveza", nombre: "Cerveza", color: "#e9a531" },
    { id: "naranja", nombre: "Naranja", color: "#ff8a3d" },
    { id: "azul", nombre: "Azul", color: "#39b8e0" },
  ];
  const ADORNOS = [
    { id: "ninguno", nombre: "Ninguno" },
    { id: "frutilla", nombre: "Frutilla" },
    { id: "limon", nombre: "Limón" },
    { id: "sombrilla", nombre: "Sombrillita" },
    { id: "estrella", nombre: "Estrellita" },
    { id: "mono", nombre: "Moño" },
  ];
  const valido = (lista, id, def) => (lista.some((x) => x.id === id) ? id : def);

  // ---------------------------------------------------------------
  //  Dibujo de las copas (SVG propio)
  // ---------------------------------------------------------------
  const FORMAS = {
    // copa: contorno; pie; nivel de la bebida; borde (dónde va el adorno); mono (dónde va el moño)
    flauta: {
      copa: "M23 4 H37 L35.5 44 Q30 52 24.5 44 Z",
      pie: '<path d="M30 49 V80" class="v"/><ellipse cx="30" cy="82" rx="12" ry="3" class="v"/>',
      nivel: 13, borde: { x: 36, y: 4 }, mono: { x: 30, y: 64 },
    },
    vino: {
      copa: "M13 8 H47 Q50 38 30 46 Q10 38 13 8 Z",
      pie: '<path d="M30 46 V80" class="v"/><ellipse cx="30" cy="82" rx="13" ry="3" class="v"/>',
      nivel: 22, borde: { x: 46, y: 8 }, mono: { x: 30, y: 63 },
    },
    coctel: {
      copa: "M8 8 H52 L30 36 Z",
      pie: '<path d="M30 36 V80" class="v"/><ellipse cx="30" cy="82" rx="12" ry="3" class="v"/>',
      nivel: 13, borde: { x: 50, y: 8 }, mono: { x: 30, y: 58 },
    },
    chopp: {
      copa: "M13 22 H43 V80 Q43 84 39 84 H17 Q13 84 13 80 Z",
      pie: '<path d="M43 33 H49 Q54 33 54 38 V62 Q54 67 49 67 H43" class="v" fill="none" stroke-width="3"/>',
      nivel: 30, borde: { x: 42, y: 22 }, mono: { x: 28, y: 52 }, espuma: true,
    },
  };

  let idSvg = 0;
  function copaSVG(c) {
    const tipo = valido(TIPOS, c.tipo, "flauta");
    const beb = BEBIDAS.find((b) => b.id === c.bebida) || BEBIDAS[0];
    const adorno = valido(ADORNOS, c.adorno, "ninguno");
    const f = FORMAS[tipo];
    const id = "cl" + ++idSvg;
    const burbujeante = beb.id === "champan" || beb.id === "cerveza" || beb.id === "rosado";
    let burbujas = "";
    if (burbujeante) {
      const bx = tipo === "chopp" ? [20, 28, 35] : tipo === "flauta" ? [27, 30, 33] : [24, 30, 36];
      const by = tipo === "chopp" ? [70, 55, 64] : tipo === "vino" ? [38, 30, 35] : tipo === "coctel" ? [18, 22, 16] : [40, 28, 34];
      burbujas = bx.map((x, i) => `<circle cx="${x}" cy="${by[i]}" r="1.3" fill="rgba(255,255,255,.75)"/>`).join("");
    }
    const espuma = f.espuma
      ? `<path d="M12 31 Q12 21 18 23 Q21 17 27 21 Q32 16 37 21 Q44 19 44 27 Q45 31 43 32 H13 Z" fill="#fffaf0" stroke="rgba(255,255,255,.9)" stroke-width=".6"/>`
      : "";
    return (
      `<svg viewBox="0 -16 60 106" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
      `<defs><clipPath id="${id}"><path d="${f.copa}"/></clipPath></defs>` +
      `<style>.v{stroke:rgba(255,255,255,.8);stroke-width:1.4;fill:rgba(255,255,255,.08);stroke-linecap:round}</style>` +
      (adorno === "sombrilla" ? sombrilla(f.borde) : "") +
      `<g clip-path="url(#${id})">` +
      `<rect x="0" y="${f.nivel}" width="60" height="90" fill="${beb.color}"/>` +
      `<rect x="0" y="${f.nivel}" width="60" height="2.2" fill="rgba(255,255,255,.35)"/>` +
      burbujas +
      `</g>` +
      espuma +
      `<path d="${f.copa}" class="v"/>` +
      `<path d="${brillo(tipo)}" stroke="rgba(255,255,255,.55)" stroke-width="1.6" fill="none" stroke-linecap="round"/>` +
      f.pie +
      adornoSVG(adorno, f) +
      `</svg>`
    );
  }

  function brillo(tipo) {
    return { flauta: "M25.5 9 L24.8 30", vino: "M17 14 Q16.5 26 21 34", coctel: "M14 12 L20 20", chopp: "M17 38 V72" }[tipo];
  }

  function sombrilla(b) {
    const x = b.x - 12, y = b.y;
    return (
      `<g><path d="M${x - 2} ${y + 12} L${x + 8} ${y - 14}" stroke="#d8c7a0" stroke-width="1.4"/>` +
      `<path d="M${x - 4} ${y - 10} Q${x + 8} ${y - 26} ${x + 20} ${y - 12} Z" fill="#ff6fa1"/>` +
      `<path d="M${x + 8} ${y - 19} L${x + 3} ${y - 11} M${x + 8} ${y - 19} L${x + 13} ${y - 11}" stroke="#ffd3e2" stroke-width="1.2"/></g>`
    );
  }

  function adornoSVG(adorno, f) {
    const { x, y } = f.borde;
    switch (adorno) {
      case "frutilla":
        return (
          `<g transform="translate(${x - 1} ${y - 3})">` +
          `<path d="M0 0 C-7 -1 -7 8 0 13 C7 8 7 -1 0 0 Z" fill="#e8394d"/>` +
          `<path d="M-4 -1 L0 -5 L4 -1 L0 1 Z" fill="#3fa34d"/>` +
          `<circle cx="-2" cy="5" r=".6" fill="#ffd36b"/><circle cx="2" cy="7" r=".6" fill="#ffd36b"/><circle cx="0" cy="3" r=".6" fill="#ffd36b"/></g>`
        );
      case "limon":
        return (
          `<g transform="translate(${x} ${y})">` +
          `<circle r="6.5" fill="#f7e35b" stroke="#e0b800" stroke-width="1.2"/>` +
          `<path d="M0 -5 V5 M-5 0 H5 M-3.5 -3.5 L3.5 3.5 M3.5 -3.5 L-3.5 3.5" stroke="#fff6b0" stroke-width=".9"/></g>`
        );
      case "estrella":
        return (
          `<g transform="translate(${x + 5} ${y - 8})">` +
          `<path d="M0 -8 Q1 -1 8 0 Q1 1 0 8 Q-1 1 -8 0 Q-1 -1 0 -8 Z" fill="#fff3c4"/>` +
          `<circle cx="-9" cy="-6" r="1.2" fill="#fff3c4"/></g>`
        );
      case "mono": {
        const m = f.mono;
        return (
          `<g transform="translate(${m.x} ${m.y})">` +
          `<path d="M0 0 L-9 -5 L-9 5 Z M0 0 L9 -5 L9 5 Z" fill="#f6b7c6" stroke="#e48aa2" stroke-width=".8"/>` +
          `<path d="M-1 1 L-4 10 M1 1 L4 10" stroke="#f6b7c6" stroke-width="1.6" stroke-linecap="round"/>` +
          `<circle r="2.4" fill="#e48aa2"/></g>`
        );
      }
      default:
        return "";
    }
  }

  // ---------------------------------------------------------------
  //  Conexión con Supabase (API REST, sin librerías)
  // ---------------------------------------------------------------
  function encabezados() {
    const h = { apikey: CLAVE, "Content-Type": "application/json" };
    // Las claves "anon" viejas (empiezan con eyJ) también van en Authorization.
    if (CLAVE.startsWith("eyJ")) h.Authorization = "Bearer " + CLAVE;
    return h;
  }

  async function rpc(funcion, argumentos) {
    const res = await fetch(URL_BASE + "/rest/v1/rpc/" + funcion, {
      method: "POST",
      headers: encabezados(),
      body: JSON.stringify(argumentos || {}),
    });
    const texto = await res.text();
    if (!res.ok) {
      let detalle = "";
      try { detalle = JSON.parse(texto).message || ""; } catch (_) {}
      const err = new Error("Error " + res.status + (detalle ? ": " + detalle : ""));
      err.status = res.status;
      throw err;
    }
    return texto ? JSON.parse(texto) : null;
  }

  const api = {
    crearBuzon: (titular) => rpc("crear_buzon", { p_titular: titular }),
    verBuzon: (slug) => rpc("ver_buzon", { p_slug: slug }).then((f) => (f && f[0]) || null),
    verCopas: (slug) => rpc("ver_copas", { p_slug: slug }).then((f) => f || []),
    leer: (slug) => rpc("leer_brindis", { p_slug: slug }).then((f) => f || []),
    dejar: (slug, b) =>
      rpc("dejar_brindis", {
        p_slug: slug,
        p_nombre: b.nombre,
        p_mensaje: b.mensaje,
        p_tipo: b.tipo,
        p_bebida: b.bebida,
        p_adorno: b.adorno,
        p_link: b.link || null,
        p_foto: b.foto || null,
      }),
  };

  // Datos de ejemplo para ?demo=cerrado y ?demo=abierto (no se guardan en ningún lado)
  const demoLista = [
    { nombre: "Mamá", mensaje: "Que el 2027 nos encuentre juntos, sanos y riéndonos de todo. Los quiero.", tipo: "flauta", bebida: "champan", adorno: "estrella" },
    { nombre: "Caro", mensaje: "Más viajes, más mates en la vereda y menos mails a las 11 de la noche.", tipo: "coctel", bebida: "naranja", adorno: "sombrilla", link: "https://www.youtube.com/" },
    { nombre: "Tío Rubén", mensaje: "Que haya asado todos los domingos y que la familia siga así de unida.", tipo: "chopp", bebida: "cerveza", adorno: "ninguno" },
    { nombre: "Alfon", mensaje: "Que todos los sueños que anotamos en la libreta se empiecen a cumplir.", tipo: "flauta", bebida: "rosado", adorno: "frutilla" },
    { nombre: "Lau", mensaje: "Paz, trabajo y vacaciones largas. ¡Feliz año!", tipo: "vino", bebida: "tinto", adorno: "mono" },
    { nombre: "Juli", mensaje: "¡Por un año lleno de playa!", tipo: "coctel", bebida: "azul", adorno: "limon" },
  ];
  const api_demo = {
    crearBuzon: () => Promise.resolve("demo"),
    verBuzon: () =>
      Promise.resolve({
        titular: "Ile",
        apertura: DEMO === "abierto" ? "2026-01-01T03:00:00Z" : APERTURA_DEFECTO,
        cantidad: demoLista.length,
        ahora: DEMO === "abierto" ? new Date().toISOString() : "2026-12-28T20:17:43-03:00",
      }),
    verCopas: () => Promise.resolve(demoLista.map(({ tipo, bebida, adorno }) => ({ tipo, bebida, adorno }))),
    leer: () => Promise.resolve(demoLista.slice()),
    dejar: (_s, b) => { demoLista.push(b); return Promise.resolve(null); },
  };
  const fuente = DEMO ? api_demo : api;

  // ---------------------------------------------------------------
  //  Utilidades
  // ---------------------------------------------------------------
  function avisar(texto) { $("estado").textContent = texto || ""; }

  function leerLocal(clave, def) {
    try { const v = JSON.parse(localStorage.getItem(clave)); return v == null ? def : v; } catch (_) { return def; }
  }
  function guardarLocal(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (_) {}
  }

  function linkDeBuzon(slug) {
    return location.origin + location.pathname + "?b=" + encodeURIComponent(slug);
  }

  async function compartir(link, texto) {
    try {
      if (navigator.share) { await navigator.share({ title: "Brindis", text: texto, url: link }); return; }
      await navigator.clipboard.writeText(link);
      avisar("Link copiado. ¡Pegalo donde quieras!");
    } catch (e) {
      if (e && e.name === "AbortError") return;
      avisar("Copiá este link: " + link);
    }
  }

  function abrirVentana(v) {
    if (typeof v.showModal === "function") v.showModal(); else v.setAttribute("open", "");
  }
  function cerrarVentana(v) {
    if (typeof v.close === "function") v.close(); else v.removeAttribute("open");
  }

  // Solo se aceptan links http/https. Se muestran con la dirección a la vista.
  function normalizarLink(texto) {
    let t = String(texto || "").trim();
    if (!t) return "";
    if (!/^https?:\/\//i.test(t)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(t) && !/^[^:]+\.[^:]+:\d/.test(t)) return null; // otros esquemas (javascript:, mailto:…)
      t = "https://" + t;
    }
    if (/\s/.test(t) || t.length > 300) return null;
    try {
      const u = new URL(t);
      if (u.protocol !== "http:" && u.protocol !== "https:") return null;
      if (!u.hostname.includes(".")) return null;
      return t;
    } catch (_) {
      return null;
    }
  }

  function nodoLink(link) {
    const seguro = normalizarLink(link);
    if (!seguro) return null;
    const p = document.createElement("p");
    p.className = "link-brindis";
    const a = document.createElement("a");
    a.href = seguro;
    a.target = "_blank";
    a.rel = "noopener noreferrer nofollow ugc";
    a.textContent = seguro;
    const nota = document.createElement("small");
    nota.textContent = "Link que dejó esta persona. Se abre en otra pestaña solo si lo tocás.";
    p.append(a, nota);
    return p;
  }

  function nodoFoto(foto) {
    if (typeof foto !== "string" || !foto.startsWith("data:image/jpeg;base64,")) return null;
    const img = document.createElement("img");
    img.className = "foto-brindis";
    img.alt = "Foto que dejaron con este brindis";
    img.loading = "lazy";
    img.src = foto;
    return img;
  }

  // Achica la foto en el celular antes de subirla (JPEG, lado mayor 1280 px o menos)
  async function prepararFoto(archivo) {
    if (!archivo) return null;
    if (archivo.size > 25 * 1024 * 1024) throw new Error("La foto es muy pesada. Probá con otra.");
    const url = URL.createObjectURL(archivo);
    try {
      const img = await new Promise((ok, mal) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = () => mal(new Error("No pude leer esa foto. Probá con otra (JPG o PNG)."));
        i.src = url;
      });
      const intentos = [[1280, 0.8], [1024, 0.72], [800, 0.65], [640, 0.6]];
      for (const [lado, calidad] of intentos) {
        const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * escala));
        c.height = Math.max(1, Math.round(img.naturalHeight * escala));
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const datos = c.toDataURL("image/jpeg", calidad);
        if (datos.startsWith("data:image/jpeg;base64,") && datos.length <= 390000) return datos;
      }
      throw new Error("No pude achicar la foto lo suficiente. Probá con otra.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // ---------------------------------------------------------------
  //  Página de inicio: crear un buzón
  // ---------------------------------------------------------------
  function mostrarInicio() {
    $("vista-inicio").hidden = false;
    const mios = leerLocal("brindis-buzones", []);
    if (mios.length) {
      const ul = $("lista-mis-buzones");
      ul.textContent = "";
      mios.forEach((m) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = "?b=" + encodeURIComponent(m.slug);
        a.textContent = "Los brindis de " + m.titular;
        li.appendChild(a);
        ul.appendChild(li);
      });
      $("mis-buzones").hidden = false;
    }

    $("form-crear").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const titular = $("titular").value.trim();
      if (!titular) { $("error-crear").textContent = "Escribí un nombre para tu mesa de brindis."; $("titular").focus(); return; }
      const boton = $("crear");
      boton.disabled = true;
      boton.textContent = "Creando…";
      $("error-crear").textContent = "";
      try {
        const slug = await fuente.crearBuzon(titular.slice(0, 60));
        if (!slug || typeof slug !== "string") throw new Error("sin código");
        const link = linkDeBuzon(slug);
        const lista = leerLocal("brindis-buzones", []);
        lista.unshift({ slug, titular });
        guardarLocal("brindis-buzones", lista.slice(0, 20));
        $("form-crear").hidden = true;
        $("creado").hidden = false;
        $("link-nuevo").textContent = link;
        $("ir-nuevo").href = link;
        $("compartir-nuevo").onclick = () => compartir(link, "Dejame tu brindis para el 2027. Se abren todos juntos a la medianoche.");
      } catch (e) {
        console.error(e);
        $("error-crear").textContent = "No se pudo crear la mesa de brindis. Revisá la conexión y probá de nuevo.";
      } finally {
        boton.disabled = false;
        boton.textContent = "Crear mi mesa de brindis";
      }
    });
  }

  // ---------------------------------------------------------------
  //  Página de un buzón
  // ---------------------------------------------------------------
  let buzon = null;        // { titular, apertura, cantidad, ahora }
  let desfase = 0;         // diferencia entre el reloj del servidor y el del celular
  let abierto = false;
  let reloj = null;
  let refresco = null;
  let ultimaCantidad = -1;

  const ahora = () => Date.now() + desfase;
  const apertura = () => new Date(buzon.apertura || APERTURA_DEFECTO).getTime();
  const dos = (n) => String(n).padStart(2, "0");

  async function mostrarBuzon() {
    try {
      buzon = await fuente.verBuzon(SLUG);
    } catch (e) {
      console.error(e);
      avisar("No pude conectarme. Probá recargar en un ratito.");
      return;
    }
    if (!buzon) { $("vista-no-existe").hidden = false; return; }

    if (buzon.ahora) desfase = new Date(buzon.ahora).getTime() - Date.now();
    document.title = "Los brindis de " + buzon.titular + " · Brindis";
    $("de").textContent = "Los brindis de " + buzon.titular;
    $("acciones-buzon").hidden = false;
    $("mesa-caja").hidden = false;

    if (ahora() >= apertura()) {
      await abrir();
    } else {
      $("bajada").textContent = "Elegí tu copa, dejá tu deseo y sumate a la mesa. Los brindis se leen todos juntos a la medianoche del 1° de enero.";
      $("vista-cerrado").hidden = false;
      tic();
      reloj = setInterval(tic, 1000);
      await refrescarMesa();
      refresco = setInterval(refrescarMesa, 30000);
      mostrarMios();
    }
  }

  function tic() {
    const falta = Math.max(0, apertura() - ahora());
    if (falta === 0 && !abierto) {
      clearInterval(reloj);
      clearInterval(refresco);
      abrir();
      return;
    }
    const s = Math.floor(falta / 1000);
    $("r-dias").textContent = Math.floor(s / 86400);
    $("r-horas").textContent = dos(Math.floor((s % 86400) / 3600));
    $("r-min").textContent = dos(Math.floor((s % 3600) / 60));
    $("r-seg").textContent = dos(s % 60);
  }

  async function refrescarMesa() {
    try {
      const copas = await fuente.verCopas(SLUG);
      if (copas.length !== ultimaCantidad) dibujarMesa(copas, false);
      const n = copas.length;
      $("numero").textContent = n;
      $("numero-texto").textContent = n === 0 ? "Todavía no hay brindis. ¡Estrenalo vos!" : "brindis esperando la medianoche";
    } catch (e) {
      console.error(e);
      avisar("No pude conectarme con la base de datos. Probá recargar en un ratito.");
    }
  }

  function dibujarMesa(copas, conMensajes) {
    const mesa = $("mesa");
    const nuevas = ultimaCantidad >= 0 ? copas.length - ultimaCantidad : 0;
    mesa.textContent = "";
    const max = 120;
    if (copas.length === 0) {
      const p = document.createElement("p");
      p.className = "mesa-vacia";
      p.textContent = "La mesa está lista. Falta la primera copa.";
      mesa.appendChild(p);
    }
    copas.slice(0, max).forEach((c, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "copa";
      if (nuevas > 0 && i >= copas.length - nuevas) b.classList.add("nueva");
      const llegada = ultimaCantidad >= 0 ? 0 : Math.min(i * 60, 2000);
      b.style.animationDelay = `${llegada}ms, ${((i % 5) * 0.4).toFixed(1)}s, 0s`;
      b.setAttribute("aria-label", conMensajes ? "Brindis de " + c.nombre : "Brindis cerrado");
      b.innerHTML = copaSVG(c);
      b.addEventListener("click", () => verCopa(c, conMensajes));
      mesa.appendChild(b);
    });
    if (copas.length > max) {
      const mas = document.createElement("span");
      mas.className = "copa-mas";
      mas.textContent = "+" + (copas.length - max);
      mesa.appendChild(mas);
    }
    ultimaCantidad = copas.length;
    $("mesa-ayuda").textContent = copas.length === 0 ? "" :
      conMensajes ? "Tocá una copa para leer su brindis." : "Cada copa es un brindis. " + buzon.titular + " lo verá a la medianoche.";
  }

  function verCopa(c, conMensajes) {
    $("leer-copa").innerHTML = copaSVG(c);
    const caja = $("leer-contenido");
    caja.textContent = "";
    if (!conMensajes) {
      const h = document.createElement("h3");
      h.textContent = "Todavía cerrado";
      const p = document.createElement("p");
      p.textContent = "Este brindis se abre a la medianoche del 1° de enero.";
      caja.append(h, p);
    } else {
      caja.appendChild(tarjetaBrindis(c, "h3"));
    }
    abrirVentana($("ventana-leer"));
  }

  function tarjetaBrindis(b, etiqueta) {
    const f = document.createDocumentFragment();
    const foto = nodoFoto(b.foto);
    if (foto) f.appendChild(foto);
    const texto = document.createElement("p");
    texto.className = "texto";
    texto.textContent = b.mensaje;
    f.appendChild(texto);
    const link = nodoLink(b.link);
    if (link) f.appendChild(link);
    const firma = document.createElement(etiqueta || "p");
    firma.className = "firma";
    firma.textContent = b.nombre;
    f.appendChild(firma);
    return f;
  }

  let reintentos = 0;
  async function abrir() {
    abierto = true;
    $("vista-cerrado").hidden = true;
    $("vista-abierto").hidden = false;
    $("bajada").textContent = "Llegó la medianoche. Estos son los deseos que dejaron para el año que empieza.";
    $("abrir-form").textContent = "Sumar un brindis más";
    $("ayuda-form").textContent = "Armá tu copa y escribí tu deseo. Se suma a la mesa al instante.";
    try {
      const filas = await fuente.leer(SLUG);
      if (filas.length === 0) {
        // Puede pasar si el reloj del celular va un poco adelantado respecto del servidor
        const copas = await fuente.verCopas(SLUG).catch(() => []);
        if (copas.length > 0 && reintentos < 30) {
          reintentos++;
          $("abierto-texto").textContent = "Faltan unos segundos… se abren enseguida.";
          dibujarMesa(copas, false);
          setTimeout(abrir, 10000);
          return;
        }
        $("abierto-texto").textContent = "Este año no llegaron brindis. ¡Podés estrenar la mesa igual!";
        dibujarMesa([], true);
        return;
      }
      $("abierto-texto").textContent = filas.length === 1 ? "1 brindis para el 2027" : filas.length + " brindis para el 2027";
      dibujarMesa(filas, true);
      const lista = $("lista");
      lista.textContent = "";
      filas.forEach((b, i) => {
        const li = document.createElement("li");
        li.style.animationDelay = Math.min(i * 120, 3000) + "ms";
        const mini = document.createElement("div");
        mini.className = "mini";
        mini.innerHTML = copaSVG(b);
        const cuerpo = document.createElement("div");
        cuerpo.appendChild(tarjetaBrindis(b, "p"));
        li.append(mini, cuerpo);
        lista.appendChild(li);
      });
    } catch (e) {
      console.error(e);
      $("abierto-texto").textContent = "No pude traer los brindis. Probá recargar la página.";
    }
  }

  function mostrarMios() {
    const cuentas = leerLocal("brindis-mios", {});
    const m = DEMO ? 0 : Number(cuentas[SLUG]) || 0;
    const p = $("mio");
    p.hidden = m === 0;
    p.textContent = m === 1 ? "Desde este celular ya dejaste 1 brindis acá." : "Desde este celular ya dejaste " + m + " brindis acá.";
  }
  function sumarMio() {
    const cuentas = leerLocal("brindis-mios", {});
    cuentas[SLUG] = (Number(cuentas[SLUG]) || 0) + 1;
    guardarLocal("brindis-mios", cuentas);
  }

  // ---------------------------------------------------------------
  //  Formulario para dejar un brindis (con el taller de copas)
  // ---------------------------------------------------------------
  const eleccion = { tipo: "flauta", bebida: "champan", adorno: "ninguno" };
  let fotoLista = null;

  function armarBotonera(caja, lista, clave, esColor) {
    caja.textContent = "";
    lista.forEach((op) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opcion";
      b.dataset.valor = op.id;
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(eleccion[clave] === op.id));
      b.setAttribute("aria-label", op.nombre);
      b.title = op.nombre;
      if (esColor) b.style.background = op.color;
      else b.textContent = op.nombre;
      b.addEventListener("click", () => {
        eleccion[clave] = op.id;
        caja.querySelectorAll(".opcion").forEach((o) => o.setAttribute("aria-checked", String(o === b)));
        $("vista-previa").innerHTML = copaSVG(eleccion);
      });
      caja.appendChild(b);
    });
  }

  function prepararTaller() {
    armarBotonera($("op-tipo"), TIPOS, "tipo", false);
    armarBotonera($("op-bebida"), BEBIDAS, "bebida", true);
    armarBotonera($("op-adorno"), ADORNOS, "adorno", false);
    $("vista-previa").innerHTML = copaSVG(eleccion);
  }

  function quitarFoto() {
    fotoLista = null;
    $("foto").value = "";
    $("foto-previa").hidden = true;
    $("foto-img").removeAttribute("src");
  }

  function conectarFormulario() {
    prepararTaller();

    $("mensaje").addEventListener("input", () => {
      $("quedan").textContent = 500 - $("mensaje").value.length;
    });

    $("foto").addEventListener("change", async () => {
      const archivo = $("foto").files && $("foto").files[0];
      $("error-form").textContent = "";
      if (!archivo) { quitarFoto(); return; }
      $("enviar").disabled = true;
      try {
        fotoLista = await prepararFoto(archivo);
        $("foto-img").src = fotoLista;
        $("foto-previa").hidden = false;
      } catch (e) {
        quitarFoto();
        $("error-form").textContent = e.message || "No pude leer esa foto.";
      } finally {
        $("enviar").disabled = false;
      }
    });
    $("foto-quitar").addEventListener("click", quitarFoto);

    $("form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const nombre = $("nombre").value.trim();
      const mensaje = $("mensaje").value.trim();
      const linkCrudo = $("link").value.trim();
      const link = normalizarLink(linkCrudo);
      if (!nombre) { $("error-form").textContent = "Poné tu nombre así se sabe de quién es."; $("nombre").focus(); return; }
      if (!mensaje) { $("error-form").textContent = "Escribí tu deseo antes de brindar."; $("mensaje").focus(); return; }
      if (linkCrudo && !link) { $("error-form").textContent = "Ese link no parece válido. Revisalo o borralo."; $("link").focus(); return; }

      const boton = $("enviar");
      boton.disabled = true;
      boton.textContent = "Guardando…";
      $("error-form").textContent = "";
      try {
        await fuente.dejar(SLUG, {
          nombre: nombre.slice(0, 60),
          mensaje: mensaje.slice(0, 500),
          tipo: eleccion.tipo,
          bebida: eleccion.bebida,
          adorno: eleccion.adorno,
          link: link || null,
          foto: fotoLista,
        });
        if (!DEMO) sumarMio();
        $("form").reset();
        quitarFoto();
        $("quedan").textContent = "500";
        cerrarVentana($("ventana"));
        avisar(abierto ? "¡Chin chin! Tu copa ya está en la mesa." : "¡Chin chin! Tu copa ya está en la mesa. El mensaje queda cerrado hasta la medianoche.");
        if (abierto) await abrir(); else { await refrescarMesa(); mostrarMios(); }
      } catch (e) {
        console.error(e);
        $("error-form").textContent = "No se pudo guardar. Revisá la conexión y probá de nuevo.";
      } finally {
        boton.disabled = false;
        boton.textContent = "Confirmar mi brindis";
      }
    });

    $("abrir-form").addEventListener("click", () => {
      $("error-form").textContent = "";
      abrirVentana($("ventana"));
      setTimeout(() => $("nombre").focus(), 50);
    });
    $("cancelar").addEventListener("click", () => cerrarVentana($("ventana")));
    $("cerrar-leer").addEventListener("click", () => cerrarVentana($("ventana-leer")));
    $("compartir").addEventListener("click", () =>
      compartir(DEMO ? location.href : linkDeBuzon(SLUG), "Dejame tu brindis para el 2027. Se abren todos juntos a la medianoche.")
    );
  }

  // ---------------------------------------------------------------
  //  Colaboración (opcional, según config.js)
  // ---------------------------------------------------------------
  function mostrarColaboracion() {
    const alias = String(cfg.COLABORACION_ALIAS || "").trim();
    const link = normalizarLink(cfg.COLABORACION_LINK || "");
    if (!alias && !link) return;
    $("colabora").hidden = false;
    $("colabora-texto").textContent = cfg.COLABORACION_TEXTO || "¿Te gustó Brindis? Si querés, podés dejar una colaboración.";
    if (alias) {
      $("colabora-alias").textContent = alias;
      $("colabora-alias-linea").hidden = false;
      const b = $("copiar-alias");
      b.hidden = false;
      b.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(alias); b.textContent = "¡Alias copiado!"; }
        catch (_) { b.textContent = "Copialo a mano: " + alias; }
        setTimeout(() => (b.textContent = "Copiar alias"), 2500);
      });
    }
    if (link) {
      const a = $("colabora-link");
      a.href = link;
      a.rel = "noopener noreferrer";
      a.hidden = false;
    }
  }

  // ---------------------------------------------------------------
  //  Burbujas decorativas
  // ---------------------------------------------------------------
  (function burbujas() {
    const caja = document.querySelector(".burbujas");
    if (!caja || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    for (let i = 0; i < 16; i++) {
      const b = document.createElement("span");
      b.className = "burbuja";
      const t = 6 + Math.random() * 22;
      b.style.width = b.style.height = t + "px";
      b.style.left = Math.random() * 100 + "%";
      b.style.animationDuration = 14 + Math.random() * 16 + "s";
      b.style.animationDelay = -Math.random() * 20 + "s";
      b.style.setProperty("--deriva", (Math.random() * 60 - 30).toFixed(0) + "px");
      caja.appendChild(b);
    }
  })();

  // ---------------------------------------------------------------
  //  Arranque
  // ---------------------------------------------------------------
  mostrarColaboracion();

  // Barra de arriba: "Cómo funciona" y "Compartir"
  (function barra() {
    const como = $("ventana-como");
    $("como-funciona").addEventListener("click", () => abrirVentana(como));
    $("cerrar-como").addEventListener("click", () => cerrarVentana(como));
    como.addEventListener("click", (ev) => { if (ev.target === como) cerrarVentana(como); });
    $("compartir-barra").addEventListener("click", () => {
      if (SLUG && !DEMO) {
        compartir(linkDeBuzon(SLUG), "Dejame tu brindis para el 2027. Se abren todos juntos a la medianoche.");
      } else {
        compartir(location.origin + location.pathname, "Armá tu mesa de brindis para despedir el 2026 y que tus amigos te dejen sus deseos.");
      }
    });
  })();

  if (!DEMO && !CONFIGURADO) {
    $("aviso-config").hidden = false;
    return;
  }

  if (SLUG || DEMO) {
    conectarFormulario();
    mostrarBuzon();
  } else {
    mostrarInicio();
  }
})();
