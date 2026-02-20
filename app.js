// =============================================
//  GeoLocator - app.js
//  APIs utilizadas: Geolocation API + LocalStorage API
// =============================================

const STORAGE_KEY = 'geolocator_last_position';

// --- Referencias al DOM ---
const statusDot   = document.getElementById('status-dot');
const resultBox   = document.getElementById('result');
const sourceBadge = document.getElementById('source-badge');
const messageEl   = document.getElementById('message');
const latEl       = document.getElementById('lat');
const lonEl       = document.getElementById('lon');
const accEl       = document.getElementById('acc');
const tsEl        = document.getElementById('ts');
const logEl       = document.getElementById('log');
const card        = document.getElementById('location-card');

// =============================================
//  GEOLOCATION API
// =============================================

/**
 * Solicita la ubicación actual al navegador usando la Geolocation API.
 * Si tiene éxito, guarda los datos en LocalStorage.
 */
function getLocation() {
  // Verificar soporte del navegador
  if (!navigator.geolocation) {
    setError('Tu navegador no soporta la API de Geolocalización.');
    return;
  }

  setLoading();
  addLog('Solicitando ubicación al GPS...', 'info');

  const options = {
    enableHighAccuracy: true,   // Usar GPS de alta precisión
    timeout: 10000,             // Máximo 10 segundos de espera
    maximumAge: 0               // No usar caché del navegador
  };

  navigator.geolocation.getCurrentPosition(
    onGeolocationSuccess,
    onGeolocationError,
    options
  );
}

/**
 * Callback de éxito de la Geolocation API.
 * @param {GeolocationPosition} position
 */
function onGeolocationSuccess(position) {
  const { latitude, longitude, accuracy } = position.coords;
  const timestamp = new Date(position.timestamp);

  const data = {
    latitude,
    longitude,
    accuracy,
    timestamp: timestamp.toISOString(),
    source: 'GPS'
  };

  // Guardar en LocalStorage
  saveToStorage(data);

  // Mostrar en pantalla
  displayLocation(data, 'GPS');

  addLog(`Ubicación obtenida desde GPS: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`, 'gps');
}

/**
 * Callback de error de la Geolocation API.
 * @param {GeolocationPositionError} error
 */
function onGeolocationError(error) {
  const messages = {
    1: 'Permiso denegado. Por favor, habilita el acceso a la ubicación en tu navegador.',
    2: 'No se pudo determinar la posición. Verifica tu conexión o GPS.',
    3: 'Tiempo de espera agotado al intentar obtener la ubicación.'
  };

  const msg = messages[error.code] || 'Error desconocido al obtener la ubicación.';
  setError(msg);
  addLog(`Error GPS (código ${error.code}): ${msg}`, 'error');
}

// =============================================
//  LOCALSTORAGE API
// =============================================

/**
 * Guarda los datos de posición en LocalStorage.
 * @param {Object} data - Datos de ubicación a guardar.
 */
function saveToStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    addLog('Datos guardados en LocalStorage.', 'info');
  } catch (e) {
    addLog('Error al guardar en LocalStorage: ' + e.message, 'error');
  }
}

/**
 * Carga la última ubicación guardada desde LocalStorage.
 * Muestra un mensaje indicando que los datos provienen del caché.
 */
function loadFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    setError('No hay datos guardados en LocalStorage. Obtén tu ubicación primero.');
    addLog('LocalStorage vacío.', 'error');
    return;
  }

  try {
    const data = JSON.parse(raw);
    displayLocation(data, 'LocalStorage');
    addLog(`Ubicación cargada desde LocalStorage: ${data.latitude.toFixed(5)}, ${data.longitude.toFixed(5)}`, 'cache');
  } catch (e) {
    setError('Error al leer los datos de LocalStorage.');
    addLog('Error al parsear datos de LocalStorage.', 'error');
  }
}

/**
 * Elimina los datos guardados en LocalStorage.
 */
function clearStorage() {
  localStorage.removeItem(STORAGE_KEY);
  setIdle();
  addLog('LocalStorage limpiado.', 'info');
}

// =============================================
//  FUNCIONES DE UI
// =============================================

/**
 * Muestra la ubicación en pantalla.
 * @param {Object} data   - Datos de ubicación.
 * @param {'GPS'|'LocalStorage'} source - Origen de los datos.
 */
function displayLocation(data, source) {
  const isGPS = source === 'GPS';

  // Actualizar valores
  latEl.textContent = data.latitude.toFixed(6) + '°';
  lonEl.textContent = data.longitude.toFixed(6) + '°';
  accEl.textContent = data.accuracy ? `±${Math.round(data.accuracy)} m` : 'N/A';
  tsEl.textContent  = new Date(data.timestamp).toLocaleString('es-CL');

  // Colorear filas según fuente
  document.querySelectorAll('.result-row').forEach(row => {
    row.classList.remove('gps-source', 'cache-source');
    row.classList.add(isGPS ? 'gps-source' : 'cache-source');
  });

  // Mostrar badge de fuente
  sourceBadge.className = 'source-badge ' + (isGPS ? 'gps' : 'cache');
  sourceBadge.textContent = isGPS
    ? '📡 Datos obtenidos directamente del GPS'
    : '💾 Datos cargados desde LocalStorage (caché)';

  // Actualizar estado visual
  statusDot.className = 'status-dot ' + (isGPS ? 'success' : 'cache');
  messageEl.textContent = isGPS
    ? 'Ubicación obtenida en tiempo real desde el GPS del dispositivo.'
    : 'Ubicación recuperada del caché local del navegador (LocalStorage).';

  resultBox.classList.remove('hidden');
  sourceBadge.classList.remove('hidden');
  card.classList.add('active');
}

function setLoading() {
  statusDot.className = 'status-dot loading';
  messageEl.textContent = 'Obteniendo ubicación... Por favor espera.';
  resultBox.classList.add('hidden');
  sourceBadge.classList.add('hidden');
  card.classList.add('active');
}

function setError(msg) {
  statusDot.className = 'status-dot error';
  messageEl.textContent = '⚠ ' + msg;
  card.classList.remove('active');
}

function setIdle() {
  statusDot.className = 'status-dot';
  messageEl.textContent = 'Presiona el botón para obtener tu ubicación.';
  resultBox.classList.add('hidden');
  sourceBadge.classList.add('hidden');
  card.classList.remove('active');
}

/**
 * Agrega una entrada al registro de actividad.
 * @param {string} msg    - Mensaje a registrar.
 * @param {'gps'|'cache'|'error'|'info'} type - Tipo de entrada.
 */
function addLog(msg, type = 'info') {
  const li = document.createElement('li');
  li.classList.add('log-' + type);

  const now = new Date().toLocaleTimeString('es-CL');
  li.innerHTML = `<span class="log-time">[${now}]</span><span class="log-msg">${msg}</span>`;

  logEl.prepend(li); // Más recientes primero

  // Limitar a 20 entradas
  while (logEl.children.length > 20) {
    logEl.removeChild(logEl.lastChild);
  }
}

// --- Al cargar la página, verificar si hay datos guardados ---
window.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    addLog('Se encontraron datos previos en LocalStorage. Puedes cargarlos.', 'info');
  } else {
    addLog('No hay datos previos en LocalStorage.', 'info');
  }
});
