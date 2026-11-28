
const API_KEY = "U75NPTD9A39L3PAC4HBLC48KR";

const $ = id => document.getElementById(id);

function esc(texto){
  return String(texto).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
}

function formatearHora(epoch, zona){
  return new Intl.DateTimeFormat("es-CO", {hour:"2-digit", minute:"2-digit", hour12:false, timeZone:zona}).format(epoch * 1000);
}

function formatearDia(epoch, zona){
  return new Intl.DateTimeFormat("es-CO", {weekday:"short", timeZone:zona}).format(epoch * 1000);
}

const NUBE = '<path d="M6.5 18a4 4 0 0 1-.4-7.98A6 6 0 0 1 17.6 9.5 4.3 4.3 0 0 1 17 18H6.5z"/>';
const NUBE_ALTA = '<path d="M6.5 14a4 4 0 0 1-.4-7.98A6 6 0 0 1 17.6 5.5 4.3 4.3 0 0 1 17 14H6.5z"/>';

const FORMAS = {
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  luna: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  nubeSol: '<circle cx="8" cy="8" r="2.8"/><path d="M8 2v1.2M2 8h1.2M3.8 3.8l.9.9M12.2 3.8l-.9.9"/><path d="M9.5 20a3.5 3.5 0 0 1-.3-7A5 5 0 0 1 18.7 14 3.2 3.2 0 0 1 18 20H9.5z"/>',
  nubeLuna: '<path d="M10 3.5A4.5 4.5 0 1 0 14.5 8 3.5 3.5 0 0 1 10 3.5z"/><path d="M9.5 20a3.5 3.5 0 0 1-.3-7A5 5 0 0 1 18.7 14 3.2 3.2 0 0 1 18 20H9.5z"/>',
  nube: NUBE,
  lluvia: NUBE_ALTA + '<path d="M8 17v3M12 17v3M16 17v3"/>',
  nieve: NUBE_ALTA + '<path d="M8 18h.01M12 19h.01M16 18h.01M10 21h.01M14 21h.01"/>',
  niebla: '<path d="M4 8h16M3 12h18M5 16h14M8 20h8"/>',
  viento: '<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8"/>',
  tormenta: NUBE_ALTA + '<path d="M12 13l-2.5 4h3L11 21"/>'
};

const NOMBRE_ICONO = {
  "clear-day":"sol", "clear-night":"luna",
  "partly-cloudy-day":"nubeSol", "partly-cloudy-night":"nubeLuna",
  "cloudy":"nube",
  "rain":"lluvia", "showers-day":"lluvia", "showers-night":"lluvia",
  "snow":"nieve", "snow-showers-day":"nieve", "snow-showers-night":"nieve",
  "rain-snow":"nieve", "rain-snow-showers-day":"nieve", "rain-snow-showers-night":"nieve", "hail":"nieve",
  "fog":"niebla", "wind":"viento",
  "thunder-rain":"tormenta", "thunder-showers-day":"tormenta", "thunder-showers-night":"tormenta"
};

function icono(nombre){
  const forma = FORMAS[NOMBRE_ICONO[nombre]] || NUBE;
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${forma}</svg>`;
}

const BASE_API = "https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/";

async function obtenerClima(ubicacion){
  if (typeof API_KEY === "undefined" || API_KEY === "PEGA_TU_CLAVE_AQUI")
    throw new Error("Falta la clave de la API: abre js.js y pega tu clave de Visual Crossing en API_KEY.");

  const lugar = encodeURIComponent(ubicacion).replace(/%2C/g, ",");
  const url = `${BASE_API}${lugar}/yesterday/tomorrow?unitGroup=metric&include=hours,current&lang=es&contentType=json&key=${API_KEY}`;

  let respuesta;
  try { respuesta = await fetch(url); }
  catch { throw new Error("No hay conexión con el servicio del clima. Revisa tu internet."); }

  if (!respuesta.ok){
    const detalle = (await respuesta.text().catch(() => "")).slice(0, 120);
    console.error("Visual Crossing respondió", respuesta.status, detalle);
    if (respuesta.status === 400) throw new Error("Consulta no válida: ubicación no encontrada o clave incorrecta. Detalle: " + detalle);
    if (respuesta.status === 401) throw new Error("La clave de la API no es válida. Revisa API_KEY en js.js. Detalle: " + detalle);
    if (respuesta.status === 429) throw new Error("Superaste el límite de consultas de tu plan de Visual Crossing.");
    throw new Error("Error del servicio del clima (código " + respuesta.status + ").");
  }
  return respuesta.json();
}

const UBICACION_POR_DEFECTO = "Tauramena, Casanare, Colombia";

function obtenerPosicion(){
  return new Promise((resolver, rechazar) => {
    if (!navigator.geolocation) return rechazar(new Error("Sin geolocalización"));
    navigator.geolocation.getCurrentPosition(
      p => resolver(p.coords.latitude.toFixed(4) + "," + p.coords.longitude.toFixed(4)),
      rechazar
    );
  });
}

function tarjetasHoras(lista, zona){
  return lista.map((h, i) => `<div class="hora" style="--i:${i}">
      <small>${esc(formatearDia(h.datetimeEpoch, zona))}</small>
      <b>${esc(formatearHora(h.datetimeEpoch, zona))}</b>
      <div class="ic">${icono(h.icon)}</div>
      <b>${Math.round(h.temp)}°C</b>
      <small>Lluvia ${Math.round(h.precipprob ?? 0)}%</small>
    </div>`).join("");
}

function dibujarClima(datos){
  const zona = datos.timezone, actual = datos.currentConditions;
  const ahora = Math.floor(Date.now() / 1000);
  const horas = datos.days.flatMap(d => d.hours || []);
  const pasadas = horas.filter(h => h.datetimeEpoch <= ahora && h.datetimeEpoch > ahora - 86400);
  const futuras = horas.filter(h => h.datetimeEpoch > ahora && h.datetimeEpoch <= ahora + 86400);
  const horaActual = pasadas[pasadas.length - 1] || {};

  $("lugar").textContent = datos.resolvedAddress;
  $("icono").innerHTML = icono(actual.icon);
  $("temp").textContent = Math.round(actual.temp) + "°C";
  $("cond").textContent = actual.conditions;
  $("viento").textContent = Math.round(actual.windspeed) + " km/h";
  $("lluvia").textContent = Math.round(actual.precipprob ?? horaActual.precipprob ?? 0) + " %";
  $("actualizado").textContent = formatearHora(ahora, zona);
  $("pasadas").innerHTML = tarjetasHoras(pasadas, zona);
  $("futuras").innerHTML = tarjetasHoras(futuras, zona);

  const seccion = $("contenido");
  seccion.classList.remove("oculto");
  seccion.style.animation = "none"; void seccion.offsetWidth; seccion.style.animation = "";
}

const formulario = $("form"), campo = $("ubicacion"), aviso = $("estado"),
      cargador = $("loader"), seccion = $("contenido"), botones = document.querySelectorAll(".btn");
let ultimaUbicacion = null;

function mostrarEstado(tipo, texto){
  aviso.className = "estado " + tipo;
  aviso.textContent = texto;
  aviso.hidden = !texto;
}

function cargando(activo){
  cargador.hidden = !activo;
  botones.forEach(b => b.disabled = activo);
}

async function buscar(ubicacion, mensaje){
  ubicacion = ubicacion.trim();
  if (!ubicacion) return mostrarEstado("error", "Escribe una ubicación.");
  ultimaUbicacion = ubicacion;
  mostrarEstado(mensaje ? "info" : "", mensaje || "");
  seccion.classList.add("oculto");
  cargando(true);
  try { dibujarClima(await obtenerClima(ubicacion)); }
  catch (e) { mostrarEstado("error", e.message); }
  finally { cargando(false); }
}

async function usarMiUbicacion(){
  mostrarEstado("info", "Obteniendo tu ubicación…");
  try {
    const coordenadas = await obtenerPosicion();
    campo.value = "";
    buscar(coordenadas);
  } catch {
    buscar(UBICACION_POR_DEFECTO, "No se pudo obtener tu ubicación. Mostrando " + UBICACION_POR_DEFECTO + ".");
  }
}

formulario.addEventListener("submit", e => { e.preventDefault(); buscar(campo.value); });
$("btn-gps").addEventListener("click", usarMiUbicacion);
$("btn-refrescar").addEventListener("click", () => buscar(ultimaUbicacion || campo.value));

usarMiUbicacion(); 
