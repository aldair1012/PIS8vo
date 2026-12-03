import { test, expect } from '@playwright/test';

const plot = { id: 19, nombre_parcela: 'Parcela de prueba', latitud: -1.65, longitud: -79.46, area: 2 };
const pointApi = 'https://planetarycomputer.microsoft.com/api/data/v1/item/point/**';
const tiles = 'https://mapproxy.terrascope.be/**';
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aEXsAAAAASUVORK5CYII=', 'base64');

async function openMap(page, theme) {
  await page.addInitScript(theme => {
    localStorage.setItem('theme', theme);
    localStorage.setItem('onboarding_done_987', 'true');
    localStorage.setItem('zeasys-consejo-mostrado', '1');
  }, theme);
  await page.route('**/backend-api/public/index.php/api/**', route => route.fulfill({ json: {} }));
  await page.route('**/api/auth/yo', route => route.fulfill({ json: { autenticado: true, usuario: { id: 987, nombre: 'Prueba' } } }));
  await page.route('**/api/parcelas', route => route.fulfill({ json: [plot] }));
  await page.route('https://*.arcgisonline.com/**', route => route.fulfill({ contentType: 'image/png', body: pixel }));
  await page.goto('/');
  const sidebar = page.locator('#workspace-sidebar');
  await sidebar.waitFor({ state: 'attached' });
  if (await sidebar.evaluate(node => node.inert)) {
    await page.getByRole('button', { name: 'Expandir barra lateral' }).click();
  }
  await sidebar.getByRole('button', { name: 'Mapas', exact: true }).click();
  return page.getByRole('combobox', { name: 'Capa del mapa de parcelas' });
}

for (const [width, theme] of [[390, 'dark'], [1366, 'light']]) {
  test(`cobertura por parcela, fallo y recuperación · ${width}px ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    let available = false;
    let code = 40;
    await page.route(tiles, route => route.fulfill({ contentType: 'image/png', body: pixel }));
    await page.route(pointApi, route => route.fulfill({ status: available ? 200 : 503, json: { values: [code] } }));
    const select = await openMap(page, theme);
    const tile = page.waitForRequest(tiles);
    await select.selectOption('landcover');
    expect(new URL((await tile).url()).searchParams.get('layers')).toBe('esa-worldcover-map-10m-2021-v2_map');
    const panel = page.getByRole('region', { name: 'Cobertura del terreno' });
    await expect(panel).toContainText('2021 · 10 m por píxel');
    const query = page.waitForRequest(pointApi);
    await page.getByRole('button', { name: /Parcela de prueba/ }).last().click();
    expect(new URL((await query).url()).searchParams.get('item')).toBe('ESA_WorldCover_10m_2021_v200_S03W081');
    await expect(panel.getByRole('status')).toContainText('No se pudo consultar');
    available = true;
    await panel.getByRole('button', { name: 'Reintentar consulta' }).click();
    await expect(panel.getByRole('status')).toContainText('Tierras de cultivo');
    await panel.locator('summary').click();
    await expect(panel.getByRole('listitem')).toHaveCount(11);
    code = 0;
    await panel.getByRole('button', { name: 'Consultar centro del mapa' }).click();
    await expect(panel.getByRole('status')).toContainText('Sin clasificación disponible');
    await select.selectOption('general');
    await expect(panel).toHaveCount(0);
    await select.selectOption('landcover');
    await expect(panel.getByRole('status')).toContainText('Toca el mapa');
  });
}

test('un punto nuevo sustituye una lectura pendiente y la capa se puede recargar', async ({ page }) => {
  let tilesUnavailable = true;
  await page.route(tiles, route => tilesUnavailable
    ? route.abort()
    : route.fulfill({ contentType: 'image/png', body: pixel }));
  let releaseFirst;
  const pending = new Promise(resolve => { releaseFirst = resolve; });
  let count = 0;
  await page.route(pointApi, async route => {
    const first = ++count === 1;
    if (first) await pending;
    await route.fulfill({ json: { values: [first ? 80 : 10] } }).catch(() => {});
  });
  const select = await openMap(page, 'light');
  await select.selectOption('landcover');
  const panel = page.getByRole('region', { name: 'Cobertura del terreno' });
  const reload = panel.getByRole('button', { name: 'Recargar capa' });
  await expect(reload).toBeVisible();
  tilesUnavailable = false;
  await reload.click();
  await expect(reload).toHaveCount(0);
  try {
    const requested = page.waitForRequest(pointApi);
    await page.locator('#mapContainer').click({ position: { x: 115, y: 80 } });
    await requested;
    await page.locator('.map-plot-card').click();
    await expect(panel.getByRole('status')).toContainText('Arbolado');
  } finally {
    releaseFirst();
  }
  await expect(panel.getByRole('status')).toContainText('Arbolado');
  await select.selectOption('weather_live');
  await expect(panel).toHaveCount(0);
});
