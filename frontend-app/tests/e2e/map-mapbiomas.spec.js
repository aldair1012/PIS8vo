import { test, expect } from '@playwright/test';

const plot = { id: 19, nombre_parcela: 'Parcela de prueba', latitud: -1.65, longitud: -79.46, area: 2 };
const mapApi = 'https://prd.plataforma.mapbiomas.org/api/v1/ecuador/maps/map**';
const historyApi = 'https://prd.plataforma.mapbiomas.org/api/v1/ecuador/maps/pixel-history**';
const tiles = 'https://earthengine.googleapis.com/**';
// Las capas base se simulan con una tesela transparente de 256 px: una de 1 px
// escala a 256 px y Chrome deja de componer las capas superiores del mapa.
const emptyTile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAEVSURBVHhe7cExAQAAAMKg9U/tawigAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4AwE8AAFBxdM7AAAAAElFTkSuQmCC', 'base64');
// Tesela opaca magenta: permite comprobar que la capa realmente se pinta
// sobre el mapa y no solo que el DOM contiene las imágenes.
const magentaTile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAMbSURBVHhe7dQxAQAwEISw92/6utcCGbIggNttQNP9AegwAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAgzAAh7JZos1BNCEHUAAAAASUVORK5CYII=', 'base64');

async function sampleMapPixel(page, selector) {
  const map = page.locator(selector);
  await map.scrollIntoViewIfNeeded();
  const clip = await map.boundingBox();
  const shot = await page.screenshot({ clip });
  const dataUrl = `data:image/png;base64,${shot.toString('base64')}`;
  return page.evaluate(async (url) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(img, 0, 0);
    const { data } = context.getImageData(
      Math.floor(img.naturalWidth * 0.7),
      Math.floor(img.naturalHeight * 0.25),
      1,
      1,
    );
    return [data[0], data[1], data[2]];
  }, dataUrl);
}

async function openMap(page, theme) {
  await page.addInitScript(theme => {
    localStorage.setItem('theme', theme);
    localStorage.setItem('onboarding_done_987', 'true');
    localStorage.setItem('zeasys-consejo-mostrado', '1');
  }, theme);
  await page.route('**/backend-api/public/index.php/api/**', route => route.fulfill({ json: {} }));
  await page.route('**/api/auth/yo', route => route.fulfill({ json: { autenticado: true, usuario: { id: 987, nombre: 'Prueba' } } }));
  await page.route('**/api/parcelas', route => route.fulfill({ json: [plot] }));
  await page.route('https://*.arcgisonline.com/**', route => route.fulfill({ contentType: 'image/png', body: emptyTile }));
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
  test(`capa MapBiomas, año, agua e historial por punto · ${width}px ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const mapRequests = [];
    const historyRequests = [];
    await page.route(mapApi, route => {
      const url = new URL(route.request().url());
      mapRequests.push({
        year: url.searchParams.get('year'),
        values: url.searchParams.getAll('pixelValue'),
        tenant: route.request().headers()['tenant-id'],
      });
      return route.fulfill({ json: { url: 'https://earthengine.googleapis.com/fake/{z}/{x}/{y}' } });
    });
    await page.route(tiles, route => route.fulfill({ contentType: 'image/png', body: magentaTile }));
    await page.route(historyApi, route => {
      const url = new URL(route.request().url());
      historyRequests.push({
        lat: url.searchParams.get('latitude'),
        lng: url.searchParams.get('longitude'),
      });
      return route.fulfill({
        json: {
          history: [
            { year: 1985, pixelValue: 3 },
            { year: 1990, pixelValue: 3 },
            { year: 2000, pixelValue: 21 },
            { year: 2025, pixelValue: 21 },
          ],
        },
      });
    });

    const select = await openMap(page, theme);
    const firstRequest = page.waitForRequest(mapApi);
    await select.selectOption('mapbiomas');
    const first = await firstRequest;
    const firstUrl = new URL(first.url());
    expect(firstUrl.searchParams.get('year')).toBe('2025');
    expect(firstUrl.searchParams.getAll('pixelValue')).toContain('3');
    expect(firstUrl.searchParams.getAll('pixelValue')).toContain('33');

    const panel = page.getByRole('region', { name: 'Uso del suelo y agua' });
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('MapBiomas Ecuador · 30 m por píxel');
    await expect(panel.getByRole('status')).toContainText('Toca el mapa');

    await expect(page.locator('.map-biomas-layer img.leaflet-tile-loaded').first()).toBeVisible();
    await page.waitForTimeout(300);
    const [red, green, blue] = await sampleMapPixel(page, '#mapContainer');
    expect(red).toBeGreaterThan(200);
    expect(green).toBeLessThan(80);
    expect(blue).toBeGreaterThan(200);

    const yearSelect = panel.getByLabel('Año de la capa');
    const yearRequest = page.waitForRequest(mapApi);
    await yearSelect.selectOption('2000');
    expect(new URL((await yearRequest).url()).searchParams.get('year')).toBe('2000');

    const waterRequest = page.waitForRequest(mapApi);
    await panel.getByRole('button', { name: 'Solo agua' }).click();
    const waterUrl = new URL((await waterRequest).url());
    expect(waterUrl.searchParams.getAll('pixelValue').sort()).toEqual(['31', '33', '34']);

    const historyRequest = page.waitForRequest(historyApi);
    await page.getByRole('button', { name: /Parcela de prueba/ }).last().click();
    const historyUrl = new URL((await historyRequest).url());
    expect(Number(historyUrl.searchParams.get('latitude'))).toBeCloseTo(-1.65, 5);
    expect(Number(historyUrl.searchParams.get('longitude'))).toBeCloseTo(-79.46, 5);
    await expect(panel.getByRole('status')).toContainText('Mosaico de agricultura y/o pastos');
    await expect(panel).toContainText('Último cambio: Bosque → Mosaico de agricultura y/o pastos en 2000.');
    await expect(panel.locator('.map-biomas-timeline span')).toHaveCount(4);

    await panel.locator('summary').click();
    await expect(panel.getByRole('listitem')).toHaveCount(6);

    await select.selectOption('general');
    await expect(panel).toHaveCount(0);

    await select.selectOption('mapbiomas');
    await expect(panel.getByRole('status')).toContainText('Toca el mapa');
    expect(mapRequests.length).toBeGreaterThan(0);
    expect(mapRequests[0].tenant).toBe('mapbiomas');
    expect(historyRequests).toHaveLength(1);
  });
}
