import CostBreakdown from '../templates/Charts/CostBreakdown';
import FinancialROI from '../templates/Charts/FinancialROI';
import { DashboardSectionHeading } from '../templates/Common/DashboardSectionHeading';
import { financeNumber as toFiniteNumber, formatCurrency, formatNumber } from '../utils/financeBudget';

export default function FinanceSensitivity({ data, pedirExplicacionIa }) {
  const sensibilidad = Array.isArray(data?.sensibilidad) ? data.sensibilidad : [];
  const precios_rango = Array.isArray(data?.precios_rango) ? data.precios_rango : [];
  const rendimientos_rango = Array.isArray(data?.rendimientos_rango) ? data.rendimientos_rango : [];
  const roi_estrategias = Array.isArray(data?.roi_estrategias) ? data.roi_estrategias : [];
  const waterfall_costos = Array.isArray(data?.waterfall_costos) ? data.waterfall_costos : [];

  // Estados semánticos con tokens: la misma lectura en claro y oscuro y sin
  // degradados malformados que hacían perder el fondo en modo claro.
  const getSensibilidadCardStyle = (marginVal) => {
    if (marginVal === null) return {
      background: 'var(--zs-inset-surface)',
      border: '1px solid var(--zs-border)',
      color: 'var(--zs-muted)',
    };
    const tone = marginVal < 0 ? 'var(--zs-danger)' : marginVal <= 250 ? 'var(--parcel-warning)' : 'var(--parcel-accent)';
    return {
      background: `color-mix(in srgb, ${tone} 12%, var(--parcel-chart))`,
      border: `1px solid color-mix(in srgb, ${tone} 40%, var(--parcel-chart))`,
      color: 'var(--zs-text)',
    };
  };

  return (
    <section id="finanzas-sensibilidad" tabIndex={-1}>
      <DashboardSectionHeading title="Sensibilidad de precio y rendimiento" />
      <div className="chart-grid">
        {/* Sensitivity */}
        <div 
          className="glass-panel"
        >
          <div className="glass-card-header finance-chart-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: '0.5rem' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600, margin: 0 }}>Margen según el precio y el rendimiento</h3>
            <button type="button" className="finance-chart-action" onClick={() => pedirExplicacionIa({
            tipo_elemento: "grafico",
            nombre: "Sensibilidad Precio vs Rendimiento",
            cultivo: "maiz",
            valor: "Simulación de márgenes en USD",
            unidad: "",
            estado: "financiero",
            descripcion_tecnica: "Tabla de escenarios de margen por hectárea al cruzar precios supuestos por quintal y rendimientos supuestos en qq/ha. No son cotizaciones ni cosechas observadas.",
            impacto_base: "Permite ver el umbral donde el negocio pasa a pérdidas (valores negativos en rojo) y dónde es rentable (valores positivos).",
            recomendacion_base: "Verificar en la matriz si con rendimientos realistas de su zona el negocio resiste caídas en el precio de venta.",
            datos_grafico: sensibilidad
          })}>Explicar la sensibilidad</button>
          </div>
          <div className="glass-card-body" style={{ padding: '0.6rem 0.85rem 1rem 0.85rem' }}>
            <div className="table-responsive-container" tabIndex={0} role="region" aria-label="Tabla de sensibilidad económica, desplazable">
              <table aria-label="Margen estimado en dólares por hectárea" style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '3px 4px', textAlign: 'center' }}>
                <thead>
                  <tr>
                    <th scope="col" style={{ padding: '0.4rem 0.15rem', color: 'var(--text-subtle)', fontSize: '0.68rem', fontWeight: 700, textAlign: 'left' }}>Rendimiento</th>
                    {precios_rango.map(p => (
                      <th scope="col" key={p} style={{ padding: '0.4rem 0.15rem', color: 'var(--text-primary)', fontSize: '0.76rem', fontWeight: 800, whiteSpace: 'nowrap' }}>${formatNumber(p)}/qq</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rendimientos_rango.map(r => (
                    <tr key={r}>
                      <th scope="row" style={{ padding: '0.4rem 0.15rem', fontWeight: 700, textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.72rem', whiteSpace: 'nowrap' }}>{formatNumber(r)} qq/ha</th>
                      {precios_rango.map(p => {
                        const item = sensibilidad.find(s => s.precio === p && s.rendimiento === r);
                        const marginVal = toFiniteNumber(item?.margen);
                        const cardSt = getSensibilidadCardStyle(marginVal);
                        return (
                          <td 
                            key={p} 
                            style={{
                              padding: '0.5rem 0.15rem',
                              background: cardSt.background,
                              border: cardSt.border,
                              borderRadius: '8px',
                            }}
                          >
                            <div style={{ display: 'inline-flex', alignItems: 'baseline', justifyContent: 'center', gap: '1px' }}>
                              <span style={{ fontWeight: 800, fontSize: '0.8rem', color: cardSt.color, whiteSpace: 'nowrap' }}>
                                {formatCurrency(marginVal)}
                              </span>
                              <span style={{ fontSize: '0.58rem', fontWeight: 600, color: cardSt.color, opacity: 0.85 }}>/ha</span>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Waterfall costs */}
        <div 
          className="glass-panel"
        >
          <div className="glass-card-header finance-chart-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: '0.5rem' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600, margin: 0 }}>Composición de costos de producción</h3>
            <button type="button" className="finance-chart-action" onClick={() => pedirExplicacionIa({
            tipo_elemento: "grafico",
            nombre: "Composición de Costos de Producción",
            cultivo: "maiz",
            valor: "Participación de cada costo en el costo total",
            unidad: "USD",
            estado: "presupuesto",
            descripcion_tecnica: "Gráfico de anillo que muestra exclusivamente cómo se distribuye el costo de producción entre semillas, fertilización, riego, protección, otros costos y costos fijos.",
            impacto_base: "Muestra cuál es la partida de costos con más peso dentro del presupuesto. El margen neto se presenta por separado para no mezclar ingresos con gastos.",
            recomendacion_base: "Priorizar el control de las partidas de gasto que representan el mayor porcentaje de egresos.",
            datos_grafico: waterfall_costos
          })}>Explicar los costos</button>
          </div>
          <div className="glass-card-body" style={{ padding: '0.85rem 1.25rem 1.25rem 1.25rem', display: 'flex', flexDirection: 'column' }}>
            <CostBreakdown items={waterfall_costos} />
          </div>
        </div>
      </div>

      {/* ROI Strategies */}
      <div 
        className="glass-panel" 
        style={{ marginBottom: '1.25rem' }}
      >
        <div className="glass-card-header finance-chart-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: '0.5rem' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 600, margin: 0 }}>ROI bajo supuestos comparables</h3>
            <button type="button" className="finance-chart-action" onClick={() => pedirExplicacionIa({
              tipo_elemento: "grafico",
              nombre: "Gráfico Comparativo de ROI",
              cultivo: "maiz",
              valor: "Retorno sobre inversión global",
              unidad: "%",
              estado: "estrategias",
              descripcion_tecnica: "Comparación de ROI calculado con el escenario base y tres cambios hipotéticos explícitos en costos o producción.",
              impacto_base: "Permite ver la sensibilidad del retorno a esos supuestos; no es evidencia de que una práctica específica produzca ese cambio.",
              recomendacion_base: "Contrasta los costos, márgenes y rendimiento supuestos con datos reales antes de decidir.",
              datos_grafico: roi_estrategias
            })}>Explicar el retorno</button>
        </div>
        <div className="glass-card-body roi-panel-grid">
          <div
            style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: '280px' }}

          >
            <FinancialROI strategies={roi_estrategias.filter((item) => ['roi', 'margen', 'rendimiento', 'costo'].every((field) => toFiniteNumber(item[field]) !== null))} />
          </div>

          <div className="roi-strategy-list">
            {(() => {
              const colors = [
                'var(--zs-primary)',
                'var(--zs-secondary)',
                'var(--zs-warning)',
                'color-mix(in srgb, var(--zs-primary) 55%, var(--zs-secondary))',
              ].map(tone => ({
                border: `color-mix(in srgb, ${tone} 24%, transparent)`,
                bg: `color-mix(in srgb, ${tone} 6%, transparent)`,
                active: tone,
              }));

              return roi_estrategias.map((est, i) => {
                const theme = colors[i] || colors[0];
                return (
                  <div 
                    key={i} 
                    className="roi-strategy-item" role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }}
                    onClick={(e) => {
                      e.stopPropagation();
                      pedirExplicacionIa({
                        tipo_elemento: "tarjeta",
                        nombre: `Estrategia: ${est.nombre}`,
                        cultivo: "maiz",
                        valor: est.roi === null ? 'ROI no calculable' : `${est.roi}% ROI`,
                        unidad: '%',
                        estado: toFiniteNumber(est.margen) === null ? 'sin_datos' : (est.margen > 0 ? 'favorable' : 'riesgoso'),
                        descripcion_tecnica: `${est.nombre}. Costo supuesto: ${formatCurrency(est.costo)}/ha; rendimiento supuesto: ${formatNumber(est.rendimiento)} t/ha.`,
                        impacto_base: `Margen del supuesto: ${formatCurrency(est.margen)}/ha. Es una comparación hipotética, no un resultado observado.`,
                        recomendacion_base: 'Verifica el costo y el posible cambio productivo con datos locales antes de considerar esta opción.'
                      });
                    }}
                    style={{
                      borderColor: theme.border,
                      borderLeftColor: theme.active,
                      borderLeftWidth: '3.5px',
                      background: theme.bg,
                      padding: '0.6rem 0.85rem',
                      borderRadius: '10px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      transition: 'all 0.2s ease',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{est.nombre}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-subtle)', marginTop: '2px', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span>Costo: <strong style={{ color: 'var(--text-muted)' }}>{formatCurrency(est.costo)}</strong>/ha</span>
                        <span style={{ opacity: 0.5 }}>•</span>
                        <span>Rend: <strong style={{ color: 'var(--text-muted)' }}>{formatNumber(est.rendimiento)} t/ha</strong></span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px', flexShrink: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--zs-text)', fontFamily: 'var(--font-mono)', lineHeight: 1.1 }}>
                        {est.roi === null ? '—' : `${est.roi}%`} <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-subtle)' }}>ROI</span>
                      </div>
                      <span style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '0.12rem 0.45rem',
                        borderRadius: '5px',
                        background: 'var(--zs-inset-surface)',
                        color: toFiniteNumber(est.margen) === null ? 'var(--text-muted)' : (est.margen >= 0 ? 'var(--zs-accent)' : 'var(--zi-maize-400)'),
                        fontFamily: 'var(--font-mono)',
                        display: 'inline-block'
                      }}>
                        NETO: {formatCurrency(est.margen)}
                      </span>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      </div>
    </section>
  );
}
