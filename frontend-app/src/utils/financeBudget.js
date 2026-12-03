export function financeNumber(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function financeInputNumber(value) {
  const number = financeNumber(value);
  return number !== null && number >= 0 ? number : null;
}

export function financeInputText(value) {
  const number = financeInputNumber(value);
  return number === null ? '' : String(number);
}

const product = (...values) => {
  if (values.some((value) => value === null)) return null;
  return financeNumber(values.reduce((result, value) => result * value, 1));
};

/** Vista previa del formulario: un campo vacío no se convierte en cero ni rescata un dato anterior. */
export function financeBudgetPreview(inputs, areaValue) {
  const area = financeInputNumber(areaValue);
  const validArea = area !== null && area > 0 ? area : null;
  const yieldQq = financeInputNumber(inputs.rendimientoQq);
  const priceQq = financeInputNumber(inputs.precioMaizQq);
  const costs = ['costoSemilla', 'costoFert', 'costoRiego', 'costoProteccion', 'otrosVar', 'costosFijos'].map((key) => financeInputNumber(inputs[key]));
  const costPerHa = costs.includes(null) ? null : financeNumber(costs.reduce((sum, value) => sum + value, 0));
  const revenuePerHa = product(yieldQq, priceQq);
  const marginPerHa = revenuePerHa !== null && costPerHa !== null ? financeNumber(revenuePerHa - costPerHa) : null;
  return {
    area: validArea, yieldQq, priceQq, costPerHa,
    production: product(yieldQq, validArea),
    revenue: product(revenuePerHa, validArea),
    cost: product(costPerHa, validArea),
    margin: product(marginPerHa, validArea),
  };
}

export function financeSourceLabel(source) {
  return ({
    supuesto_ingresado_usuario: 'Supuesto ingresado para este escenario',
    precio_por_tonelada_ingresado_convertido_a_qq: 'Precio supuesto convertido de tonelada a quintal',
    supuesto_configurable_sin_cotizacion_mercado: 'Supuesto configurable; no es cotización de mercado',
    supuesto_configurable_sin_costo_observado: 'Supuesto configurable; no es gasto observado',
    plan_fertilizacion_guardado: 'Suma de los costos por hectárea del plan de fertilización guardado',
    media_rendimientos_modelo_guardados: 'Media de las simulaciones guardadas del periodo',
    no_disponible: 'Sin dato de origen',
  })[source] ?? 'Origen no documentado';
}

export const formatCurrency = (value) => financeNumber(value) === null
  ? 'No disponible'
  : `$${Number(value).toLocaleString('es-EC', { maximumFractionDigits: 2 })}`;
export const formatNumber = (value, digits = 2) => financeNumber(value) === null ? 'No disponible' : Number(value).toLocaleString('es-EC', { maximumFractionDigits: digits });

export function financeIndicators(data) {
  const kpis = data?.kpis ?? {};
  const costs = Array.isArray(data?.waterfall_costos) ? data.waterfall_costos : [];
  const ingresoBruto = financeNumber(
    costs.find(item => item?.label === 'Ingreso Bruto')?.amount
      ?? kpis.ingreso_bruto
      ?? kpis.ingreso_bruto_parcela
  );
  const margenNeto = financeNumber(kpis.margen_neto);
  const margenBruto = financeNumber(kpis.margen_bruto);
  const costoTotal = financeNumber(data?.costo_total);
  const beneficioCosto = ingresoBruto !== null && costoTotal !== null && costoTotal > 0
    ? Number((ingresoBruto / costoTotal).toFixed(2))
    : null;
  const costosFijosKpi = financeNumber(kpis.costos_fijos ?? kpis.costo_fijo ?? data?.datos_base_sistema?.costos_fijos);
  const puntoEquilibrio = financeNumber(kpis.punto_equilibrio);
  const precioPiso = financeNumber(kpis.precio_piso_qq);
  const margenSeguridad = financeNumber(kpis.margen_seguridad ?? kpis.margen_seguridad_pct);
  const fraccionCubreCostos = financeNumber(data?.resumen_descriptivo?.fraccion_cubre_costos_pct);
  const muestraDescriptiva = financeNumber(data?.resumen_descriptivo?.muestra);
  const probabilidadCalibrada = financeNumber(kpis.prob_superar_break_even);
  const retornoInversion = financeNumber(kpis.roi);
  const gananciaPorDolar = financeNumber(kpis.ganancia_por_dolar);
  const tirEstimada = financeNumber(kpis.tir ?? kpis.tir_estimada);
  const riesgoFinanciero = String(kpis.riesgo_financiero?.nivel ?? kpis.riesgo_financiero ?? '').trim();
  const riesgoEstado = /alto|elevado|critico|crítico/i.test(riesgoFinanciero) ? 'riesgoso' : (/bajo/i.test(riesgoFinanciero) ? 'favorable' : 'regular');
  return {
    ingresoBruto, margenNeto, margenBruto, costoTotal,
    beneficioCosto, costosFijosKpi, puntoEquilibrio, precioPiso,
    margenSeguridad, fraccionCubreCostos, muestraDescriptiva, probabilidadCalibrada,
    retornoInversion, gananciaPorDolar, tirEstimada, riesgoFinanciero,
    riesgoEstado,
  };
}
