import { useEffect, useRef, useState } from 'react';

const classes = {
  10: ['Arbolado', '#006400'], 20: ['Matorral', '#ffbb22'],
  30: ['Pastizal', '#ffff4c'], 40: ['Tierras de cultivo', '#f096ff'],
  50: ['Zona construida', '#fa0000'], 60: ['Suelo desnudo o con poca vegetación', '#b4b4b4'],
  70: ['Nieve o hielo', '#f0f0f0'], 80: ['Agua permanente', '#0064c8'],
  90: ['Humedal herbáceo', '#0096a0'], 95: ['Manglar', '#00cf75'],
  100: ['Musgos y líquenes', '#fae6a0'],
};

function pointUrl(lat, lng) {
  // WorldCover nombra cada bloque de 3 × 3 grados por su esquina suroeste.
  const south = 3 * Math.floor(lat / 3);
  const west = 3 * Math.floor(lng / 3);
  const row = (south < 0 ? 'S' : 'N') + String(Math.abs(south)).padStart(2, '0');
  const col = (west < 0 ? 'W' : 'E') + String(Math.abs(west)).padStart(3, '0');
  const params = new URLSearchParams({ collection: 'esa-worldcover', item: 'ESA_WorldCover_10m_2021_v200_' + row + col, assets: 'map' });
  return 'https://planetarycomputer.microsoft.com/api/data/v1/item/point/' + lng + ',' + lat + '?' + params;
}

export default function ParcelLandCover({ mapRef }) {
  const [reading, setReading] = useState(null);
  const [tileError, setTileError] = useState(false);
  const layerRef = useRef(null);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const L = window.L;
    const layer = L.tileLayer.wms('https://mapproxy.terrascope.be/mapproxy/service', {
      layers: 'esa-worldcover-map-10m-2021-v2_map', format: 'image/png', transparent: true,
      version: '1.1.1', maxNativeZoom: 14, maxZoom: 19, zIndex: 3,
      attribution: '<a href="https://esa-worldcover.org/en/data-access">© ESA WorldCover 2021</a> · Copernicus Sentinel 2021',
    });
    let failedInView = false;
    layer.on('loading', () => { failedInView = false; });
    layer.on('tileerror', () => { failedInView = true; setTileError(true); });
    layer.on('load', () => setTileError(failedInView));
    layer.addTo(map);
    layerRef.current = layer;
    let controller;
    let pin;
    const inspect = async ({ latlng, plotName }) => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      const { lat, lng } = map.wrapLatLng(latlng);
      const point = { lat, lng, plotName };
      pin?.remove();
      pin = L.circleMarker(latlng, { radius: 7, color: '#17251e', weight: 3, fillColor: '#fff', fillOpacity: 1, interactive: false }).addTo(map);
      setReading({ ...point, status: 'loading' });
      const timeout = setTimeout(() => current.abort(), 12000);
      try {
        const response = await fetch(pointUrl(lat, lng), { signal: current.signal, referrerPolicy: 'no-referrer' });
        if (!response.ok && response.status !== 404) throw new Error('Servicio de cobertura no disponible');
        const data = response.ok ? await response.json() : null;
        if (response.ok && !Array.isArray(data?.values)) throw new Error('Respuesta de cobertura incompleta');
        const code = data?.values?.[0];
        if (controller === current) setReading({ ...point, status: 'done', cover: classes[code]?.[0] });
      } catch {
        if (controller === current) setReading({ ...point, status: 'error' });
      } finally {
        clearTimeout(timeout);
      }
    };
    map.on('click landcoverselect', inspect);
    return () => {
      const pending = controller;
      controller = null;
      pending?.abort();
      map.off('click landcoverselect', inspect);
      pin?.remove();
      layer.remove();
      layer.off();
      layerRef.current = null;
    };
  }, [mapRef]);

  const retry = reading?.status === 'error';
  const inspectCenter = () => {
    const map = mapRef.current;
    if (!map) return;
    const latlng = retry ? window.L.latLng(reading.lat, reading.lng) : map.getCenter();
    map.fire('landcoverselect', { latlng, plotName: retry ? reading.plotName : null });
  };
  return <section className="map-cover-panel" aria-labelledby="map-cover-title">
    <div className="map-cover-heading"><h2 id="map-cover-title">Cobertura del terreno</h2><span>2021 · 10 m por píxel</span></div>
    <div className="map-cover-reading" role="status">
      {reading ? <><strong>{reading.status === 'loading' ? 'Consultando el punto…' : retry ? 'No se pudo consultar este punto.' : reading.cover || 'Sin clasificación disponible'}</strong>
        <span>{reading.plotName ? reading.plotName + ' · ' : ''}{reading.lat.toFixed(5)}, {reading.lng.toFixed(5)}</span></>
        : 'Toca el mapa o selecciona una parcela para consultar qué cubría ese punto en 2021.'}
    </div>
    <div className="map-cover-actions">
      <button type="button" onClick={inspectCenter}>{retry ? 'Reintentar consulta' : 'Consultar centro del mapa'}</button>
      <details><summary>Leyenda de colores</summary><ul>{Object.entries(classes).map(([code, [label, color]]) => <li key={code}><i style={{ backgroundColor: color }} aria-hidden="true" />{label}</li>)}</ul></details>
    </div>
    {tileError && <div className="map-cover-error" role="status">Parte de la capa no cargó. <button type="button" onClick={() => layerRef.current?.redraw()}>Recargar capa</button></div>}
  </section>;
}
