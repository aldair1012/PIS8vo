import { useEffect, useRef, useState } from 'react';

// Claves públicas de la colección 4 de MapBiomas Ecuador (1985–2025).
// La plataforma las publica en /themes/subthemes y /legends; se fijan aquí
// para no repetir esas consultas en cada cambio de año.
const API_BASE = 'https://prd.plataforma.mapbiomas.org/api/v1/ecuador';
const SUBTHEME_KEY = 'cobertura-copia-0j43ew_coverage-zbyh4p';
const LEGEND_KEY = 'coverage-4skxn8';
const TENANT = 'mapbiomas';
const MIN_YEAR = 1985;
const MAX_YEAR = 2025;
const DEFAULT_YEAR = 2025;
const YEARS = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, index) => MIN_YEAR + index);

// Jerarquía publicada por MapBiomas para Ecuador. Los códigos de nivel 2 son
// los que devuelve el historial por punto; los de nivel 1 se usan cuando la
// plataforma agrega una clase completa.
const CLASS_GROUPS = [
  {
    code: 1,
    label: 'Formación forestal',
    color: '#1f8d49',
    children: [
      { code: 3, label: 'Bosque', color: '#1f8d49' },
      { code: 4, label: 'Bosque abierto', color: '#7dc975' },
      { code: 5, label: 'Manglar', color: '#04381d' },
      { code: 6, label: 'Bosque inundable', color: '#026975' },
    ],
  },
  {
    code: 10,
    label: 'Formación natural no forestal',
    color: '#d6bc74',
    children: [
      { code: 11, label: 'Formación natural no forestal inundable', color: '#519799' },
      { code: 12, label: 'Herbazal', color: '#d6bc74' },
      { code: 13, label: 'Otra formación natural no forestal', color: '#d89f5c' },
      { code: 29, label: 'Afloramiento rocoso', color: '#ffaa5f' },
      { code: 81, label: 'Herbazales y arbustales andinos', color: '#dfeb62' },
      { code: 82, label: 'Herbazales andinos inundables', color: '#6fc179' },
    ],
  },
  {
    code: 14,
    label: 'Agropecuaria y silvicultura',
    color: '#ffefc3',
    children: [
      { code: 9, label: 'Silvicultura', color: '#7a5900' },
      { code: 21, label: 'Mosaico de agricultura y/o pastos', color: '#ffefc3' },
      { code: 74, label: 'Banano', color: '#be83f7' },
    ],
  },
  {
    code: 22,
    label: 'Área sin vegetación',
    color: '#d4271e',
    children: [
      { code: 23, label: 'Playa, duna o banco de arena', color: '#ffa07a' },
      { code: 24, label: 'Infraestructura urbana', color: '#d4271e' },
      { code: 25, label: 'Otra área antrópica sin vegetación', color: '#db4d4f' },
      { code: 30, label: 'Minería', color: '#9c0027' },
      { code: 68, label: 'Otra área natural sin vegetación', color: '#e97a7a' },
    ],
  },
  {
    code: 26,
    label: 'Cuerpo de agua',
    color: '#2532e4',
    children: [
      { code: 31, label: 'Acuicultura', color: '#091077' },
      { code: 33, label: 'Río, lago u océano', color: '#2532e4' },
      { code: 34, label: 'Glaciar', color: '#93dfe6' },
    ],
  },
  {
    code: 27,
    label: 'No observado',
    color: '#ffffff',
    children: [],
  },
];

const CLASS_BY_CODE = new Map();
CLASS_GROUPS.forEach((group) => {
  CLASS_BY_CODE.set(group.code, group);
  group.children.forEach((child) => CLASS_BY_CODE.set(child.code, { ...child, parent: group }));
});

const COVERAGE_VALUES = CLASS_GROUPS
  .flatMap((group) => [group.code, ...group.children.map((child) => child.code)])
  .filter((code) => code !== 27);
const WATER_VALUES = [31, 33, 34];
const WATER_CODES = new Set([26, ...WATER_VALUES]);
const ALL_HISTORY_VALUES = CLASS_GROUPS.flatMap((group) => [group.code, ...group.children.map((child) => child.code)]);

const classLabel = (code) => CLASS_BY_CODE.get(code)?.label ?? 'Sin clasificación';
const classColor = (code) => CLASS_BY_CODE.get(code)?.color ?? '#8a9a91';

function tileUrl(year, view) {
  const params = new URLSearchParams({
    subthemeKey: SUBTHEME_KEY,
    legendKey: LEGEND_KEY,
    year: String(year),
  });
  (view === 'water' ? WATER_VALUES : COVERAGE_VALUES).forEach((code) => params.append('pixelValue', String(code)));
  return `${API_BASE}/maps/map?${params}`;
}

async function fetchTileUrl(year, view, signal) {
  const response = await fetch(tileUrl(year, view), {
    headers: { 'tenant-id': TENANT },
    signal,
  });
  if (!response.ok) throw new Error('La capa de MapBiomas no respondió.');
  const data = await response.json();
  if (!data?.url) throw new Error('La capa de MapBiomas no devolvió teselas.');
  return data.url;
}

async function fetchHistory(lat, lng, signal) {
  const params = new URLSearchParams({
    subthemeKey: SUBTHEME_KEY,
    legendKey: LEGEND_KEY,
    latitude: String(lat),
    longitude: String(lng),
  });
  ALL_HISTORY_VALUES.forEach((code) => params.append('pixelValue', String(code)));
  const response = await fetch(`${API_BASE}/maps/pixel-history?${params}`, {
    headers: { 'tenant-id': TENANT },
    signal,
  });
  if (!response.ok) throw new Error('El historial de MapBiomas no respondió.');
  const data = await response.json();
  if (!Array.isArray(data?.history)) throw new Error('El historial de MapBiomas está incompleto.');
  return data.history;
}

function summarizeHistory(history) {
  const changes = [];
  for (let index = 1; index < history.length; index += 1) {
    if (history[index].pixelValue !== history[index - 1].pixelValue) {
      changes.push({
        year: history[index].year,
        from: history[index - 1].pixelValue,
        to: history[index].pixelValue,
      });
    }
  }
  return {
    first: history[0],
    last: history[history.length - 1],
    changes,
    waterYears: history.filter((item) => WATER_CODES.has(item.pixelValue)).length,
  };
}

export default function MapBiomasCover({ mapRef }) {
  const [year, setYear] = useState(DEFAULT_YEAR);
  const [view, setView] = useState('coverage');
  const [layerStatus, setLayerStatus] = useState('loading');
  const [tileError, setTileError] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const [reading, setReading] = useState(null);
  const layerRef = useRef(null);

  // Carga la capa de teselas del año y la vista seleccionados.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;
    const L = window.L;
    const controller = new AbortController();
    let layer = null;
    let cancelled = false;

    setLayerStatus('loading');
    setTileError(false);

    fetchTileUrl(year, view, controller.signal)
      .then((url) => {
        if (cancelled) return;
        layer = L.tileLayer(url, {
          attribution: '<a href="https://ecuador.mapbiomas.org" target="_blank" rel="noreferrer">© MapBiomas Ecuador</a> · Colección 4',
          className: 'map-biomas-layer',
          maxZoom: 19,
          zIndex: 3,
          opacity: 1,
        });
        layer.on('tileerror', () => { if (!cancelled) setTileError(true); });
        layer.on('load', () => { if (!cancelled) setTileError(false); });
        layer.addTo(map);
        layerRef.current = layer;
        setLayerStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setLayerStatus('error');
      });

    return () => {
      cancelled = true;
      controller.abort();
      if (layer) {
        layer.remove();
        layer.off();
      }
      if (layerRef.current === layer) layerRef.current = null;
    };
  }, [mapRef, year, view, reloadToken]);

  // Registra la consulta del historial por punto una sola vez por mapa.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;
    const L = window.L;
    let controller = null;
    let pin = null;

    const inspect = async ({ latlng, plotName }) => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      const { lat, lng } = map.wrapLatLng(latlng);
      pin?.remove();
      pin = L.circleMarker(latlng, {
        radius: 7,
        color: '#17251e',
        weight: 3,
        fillColor: '#fff',
        fillOpacity: 1,
        interactive: false,
      }).addTo(map);
      setReading({ lat, lng, plotName, status: 'loading' });
      try {
        const history = await fetchHistory(lat, lng, current.signal);
        if (controller === current) {
          setReading({ lat, lng, plotName, status: 'done', history });
        }
      } catch {
        if (controller === current) {
          setReading({ lat, lng, plotName, status: 'error' });
        }
      }
    };

    map.on('click mapbiomassselect', inspect);
    return () => {
      controller?.abort();
      map.off('click mapbiomassselect', inspect);
      pin?.remove();
    };
  }, [mapRef]);

  const retryHistory = reading?.status === 'error';
  const inspectCenter = () => {
    const map = mapRef.current;
    if (!map) return;
    const latlng = retryHistory ? window.L.latLng(reading.lat, reading.lng) : map.getCenter();
    map.fire('mapbiomassselect', {
      latlng,
      plotName: retryHistory ? reading.plotName : null,
    });
  };

  const reloadLayer = () => layerRef.current?.redraw();

  const summary = reading?.status === 'done' ? summarizeHistory(reading.history) : null;
  const lastClass = summary ? CLASS_BY_CODE.get(summary.last.pixelValue) : null;
  const firstClass = summary ? CLASS_BY_CODE.get(summary.first.pixelValue) : null;
  const lastChange = summary?.changes.at(-1);

  return (
    <section className="map-cover-panel map-biomas-panel" aria-labelledby="map-biomas-title">
      <div className="map-cover-heading">
        <h2 id="map-biomas-title">Uso del suelo y agua</h2>
        <span>MapBiomas Ecuador · 30 m por píxel</span>
      </div>

      <div className="map-biomas-controls">
        <label className="map-biomas-year">
          <span>Año de la capa</span>
          <select value={year} onChange={(event) => setYear(Number(event.target.value))}>
            {YEARS.map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </label>
        <div className="map-biomas-views" role="group" aria-label="Vista de la capa MapBiomas">
          <button type="button" aria-pressed={view === 'coverage'} onClick={() => setView('coverage')}>
            Cobertura
          </button>
          <button type="button" aria-pressed={view === 'water'} onClick={() => setView('water')}>
            Solo agua
          </button>
        </div>
      </div>

      <div className="map-cover-reading" role="status">
        {reading ? (
          <>
            <strong>
              {reading.status === 'loading'
                ? 'Consultando el historial del punto…'
                : reading.status === 'error'
                  ? 'No se pudo consultar este punto.'
                  : lastClass?.label ?? 'Sin clasificación disponible'}
            </strong>
            <span>
              {reading.plotName ? `${reading.plotName} · ` : ''}
              {reading.lat.toFixed(5)}, {reading.lng.toFixed(5)}
              {reading.status === 'done' ? ` · ${summary.last.year}` : ''}
            </span>
          </>
        ) : (
          'Toca el mapa o selecciona una parcela para ver su historial de uso del suelo entre 1985 y 2025.'
        )}
      </div>

      {summary && (
        <div className="map-biomas-history">
          <p className="map-biomas-summary">
            {summary.changes.length === 0
              ? `Sin cambios de clase entre ${summary.first.year} y ${summary.last.year}.`
              : `Último cambio: ${classLabel(lastChange.from)} → ${classLabel(lastChange.to)} en ${lastChange.year}.`}
            {firstClass && firstClass.code !== lastClass?.code ? ` En ${summary.first.year}: ${firstClass.label}.` : ''}
            {summary.waterYears > 0
              ? ` Agua registrada en ${summary.waterYears} de ${reading.history.length} años.`
              : ''}
          </p>
          <div className="map-biomas-timeline" aria-hidden="true">
            {reading.history.map((item) => (
              <span
                key={item.year}
                style={{ backgroundColor: classColor(item.pixelValue) }}
                title={`${item.year}: ${classLabel(item.pixelValue)}`}
              />
            ))}
          </div>
          <div className="map-biomas-timeline-labels" aria-hidden="true">
            <span>{summary.first.year}</span>
            <span>{summary.last.year}</span>
          </div>
        </div>
      )}

      <div className="map-cover-actions">
        <button type="button" onClick={inspectCenter}>
          {retryHistory ? 'Reintentar consulta' : 'Consultar centro del mapa'}
        </button>
        <details>
          <summary>Leyenda de colores</summary>
          <ul className="map-biomas-legend">
            {CLASS_GROUPS.map((group) => (
              <li key={group.code}>
                <i style={{ backgroundColor: group.color }} aria-hidden="true" />
                <span>
                  {group.label}
                  {group.children.length > 0 && (
                    <small>{group.children.map((child) => child.label).join(' · ')}</small>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </details>
      </div>

      {layerStatus === 'error' && (
        <div className="map-cover-error" role="status">
          No se pudo cargar la capa de MapBiomas.
          {' '}
          <button type="button" onClick={() => setReloadToken((value) => value + 1)}>Reintentar</button>
        </div>
      )}
      {tileError && layerStatus === 'ready' && (
        <div className="map-cover-error" role="status">
          Parte de la capa no cargó.
          {' '}
          <button type="button" onClick={reloadLayer}>Recargar capa</button>
        </div>
      )}
    </section>
  );
}
