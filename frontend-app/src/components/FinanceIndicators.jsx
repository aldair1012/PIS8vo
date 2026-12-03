import { DollarSign, Percent, Scale } from 'lucide-react';
import InteractiveKPI from '../templates/Common/InteractiveKPI';
import { DashboardSectionHeading } from '../templates/Common/DashboardSectionHeading';
import { financeIndicators, formatCurrency, formatNumber } from '../utils/financeBudget';

export default function FinanceIndicators({ data, pedirExplicacionIa }) {
  const {
    ingresoBruto, margenNeto, margenBruto, costoTotal,
    beneficioCosto, costosFijosKpi, puntoEquilibrio, precioPiso,
    margenSeguridad, fraccionCubreCostos, muestraDescriptiva, probabilidadCalibrada,
    retornoInversion, gananciaPorDolar, tirEstimada, riesgoFinanciero,
    riesgoEstado,
  } = financeIndicators(data);

  return (
    <section id="finanzas-indicadores" tabIndex={-1} className="parcel-panel" aria-label="Rentabilidad de la parcela">
      <DashboardSectionHeading title="Rentabilidad de la parcela" />
      {/* KPI Cards */}
      <div className="kpi-row">
        <InteractiveKPI
          icon={<DollarSign size={22} />}
          iconClass="text-success"
          slides={[
            {
              title: "Margen neto estimado",
              value: margenNeto === null ? 'No disponible' : <>{formatCurrency(margenNeto)} <span className="kpi-value-unit">/ha</span></>,
              isMissing: margenNeto === null,
              trend: margenNeto === null ? "Sin dato" : (margenNeto >= 0 ? "Margen positivo" : "Pérdida estimada"),
              severity: margenNeto !== null && margenNeto < 0 ? { level: "danger", label: "Pérdida estimada" } : null,
              progress: null,
              progressColor: margenNeto !== null && margenNeto >= 300 ? "linear-gradient(90deg, #176441 0%, #88bd98 100%)" : "linear-gradient(90deg, #b78425 0%, #d8a83f 100%)",
              progressLabelLeft: "Retorno Neto",
              progressLabelRight: margenNeto === null ? "Sin dato" : (margenNeto >= 0 ? "Ganancia" : "Pérdida"),
              // No se inventa una serie histórica: la API sólo entrega el valor actual.
              miniChart: null,
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Margen neto estimado",
                cultivo: "maiz",
                valor: margenNeto === null ? null : `${formatCurrency(margenNeto)} USD`,
                unidad: "/ha",
                estado: margenNeto === null ? "sin_datos" : (margenNeto > 300 ? "favorable" : (margenNeto >= 0 ? "regular" : "riesgoso")),
                descripcion_tecnica: "Ingreso estimado menos costos fijos y variables configurados, expresado por hectárea. No es una utilidad observada.",
                impacto_base: "Un margen positivo indica que este escenario cubriría los costos ingresados; no garantiza la rentabilidad real de la campaña.",
                recomendacion_base: "Revisa primero el precio, el rendimiento y los rubros de costo que más afectan el margen."
              }
            },
            {
              title: "Ingreso Bruto Total",
              value: ingresoBruto === null ? 'No disponible' : <>{formatCurrency(ingresoBruto)} <span className="kpi-value-unit">/ha</span></>,
              isMissing: ingresoBruto === null,
              trend: ingresoBruto === null ? "Sin dato" : "Ventas",
              progress: null,
              progressColor: "linear-gradient(90deg, #286f9b 0%, #9ed1ff 100%)",
              progressLabelLeft: "",
              progressLabelRight: "",
              miniChart: null,
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Ingreso Bruto Total",
                cultivo: "maiz",
                valor: ingresoBruto === null ? null : `${formatCurrency(ingresoBruto)} USD`,
                estado: ingresoBruto === null ? "sin_datos" : "favorable",
                unidad: "/ha",
                descripcion_tecnica: "Valor de ventas proyectado por hectárea: rendimiento del escenario multiplicado por precio configurado, antes de descontar costos.",
                impacto_base: "Permite comparar ingresos potenciales entre escenarios; todavía no representa ventas realizadas.",
                recomendacion_base: "Para elevar el ingreso bruto se puede buscar mejor precio por quintal ($/qq) o incrementar los quintales cosechados por hectárea (qq/ha)."
              }
            },
            {
              title: "Beneficio / Costo (B/C)",
              value: beneficioCosto === null ? 'No disponible' : <>{beneficioCosto.toLocaleString('es-EC', { maximumFractionDigits: 2 })} <span className="kpi-value-unit">B/C</span></>,
              isMissing: beneficioCosto === null,
              trend: beneficioCosto === null ? "Sin dato" : (beneficioCosto >= 1 ? "Cubre costos" : "Bajo equilibrio"),
              severity: beneficioCosto !== null && beneficioCosto < 1 ? { level: "warning", label: "No cubre costos" } : null,
              progress: null,
              progressColor: "linear-gradient(90deg, #70a984 0%, #88bd98 100%)",
              progressLabelLeft: "Rentabilidad Usd",
              progressLabelRight: beneficioCosto === null ? "Sin dato" : beneficioCosto.toLocaleString('es-EC', { maximumFractionDigits: 2 }),
              miniChart: null,
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Relación Beneficio / Costo (B/C)",
                cultivo: "maiz",
                valor: beneficioCosto === null ? null : `${beneficioCosto} B/C`,
                unidad: "",
                estado: beneficioCosto === null ? "sin_datos" : (beneficioCosto >= 1 ? "favorable" : "riesgoso"),
                descripcion_tecnica: "Índice financiero que resulta de dividir los ingresos brutos totales entre los costos totales. Muestra cuántos dólares en ventas brutas genera cada dólar invertido.",
                impacto_base: "Un valor superior a 1 cubre los costos del escenario; no incorpora incertidumbre de precio ni de cosecha.",
                recomendacion_base: "Contrasta la relación B/C con el margen neto y la sensibilidad antes de decidir."
              }
            }
          ]}
          tooltip="Ganancia neta por hectárea después de descontar todos los costos de producción del ingreso bruto."
          delay={0}
          onClick={(payload) => pedirExplicacionIa(payload)}
        />
        <InteractiveKPI
          icon={<DollarSign size={22} />}
          iconClass="text-secondary"
          slides={[
            {
              title: "Costo total por hectárea",
              value: costoTotal === null ? 'No disponible' : <>{formatCurrency(costoTotal)} <span className="kpi-value-unit">/ha</span></>,
              isMissing: costoTotal === null,
              trend: costoTotal === null ? "Sin dato" : "Presupuesto",
              progress: null,
              progressColor: "linear-gradient(90deg, #e5a379 0%, #af5437 100%)",
              progressLabelLeft: "Gastos Lote",
              progressLabelRight: costoTotal === null ? "Sin dato" : formatCurrency(costoTotal),
              miniChart: null,
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Costo Total Insumos y Producción",
                cultivo: "maiz",
                valor: costoTotal === null ? null : `${formatCurrency(costoTotal)} USD`,
                unidad: "/ha",
                estado: costoTotal === null ? "sin_datos" : "presupuesto",
                descripcion_tecnica: "Suma de semilla, fertilización, riego, protección, otros costos variables y costos fijos configurados por hectárea.",
                impacto_base: "Define la necesidad total de capital de trabajo que el agricultor debe financiar o desembolsar para el ciclo del cultivo.",
                recomendacion_base: "Revisar los rubros con mayor peso en el gráfico de cascada para cotizar insumos al por mayor o sustituir parte de la urea por fertilizantes biológicos."
              }
            },
            {
              title: "Margen bruto operativo",
              value: margenBruto === null ? 'No disponible' : <>{formatCurrency(margenBruto)} <span className="kpi-value-unit">/ha</span></>,
              isMissing: margenBruto === null,
              trend: margenBruto === null ? "Sin dato" : (margenBruto >= 500 ? "Favorable" : "Regular"),
              progress: null,
              progressColor: "linear-gradient(90deg, #286f9b 0%, #9ed1ff 100%)",
              progressLabelLeft: "Operativo",
              progressLabelRight: "Bruto",
              miniChart: null,
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Margen bruto operativo",
                cultivo: "maiz",
                valor: margenBruto === null ? null : `${formatCurrency(margenBruto)} USD`,
                unidad: "/ha",
                estado: margenBruto === null ? "sin_datos" : (margenBruto > 500 ? "favorable" : (margenBruto >= 200 ? "regular" : "riesgoso")),
                descripcion_tecnica: "Ingreso proyectado menos costos variables configurados, antes de descontar los costos fijos.",
                impacto_base: "Permite ver cuánto contribuye la operación del cultivo a cubrir los costos fijos del escenario.",
                recomendacion_base: "Contrasta los costos operativos con cotizaciones y gastos propios del lote."
              }
            },
            {
              title: "Estructura de Fijos",
              value: costosFijosKpi === null ? 'No disponible' : <>{formatCurrency(costosFijosKpi)} <span className="kpi-value-unit">/ha</span></>,
              isMissing: costosFijosKpi === null,
              trend: costosFijosKpi === null ? "Sin dato" : "Administración",
              progress: costosFijosKpi === null || !costoTotal ? null : Math.min(100, (costosFijosKpi / costoTotal) * 100),
              progressColor: "linear-gradient(90deg, #d8a83f 0%, #b78425 100%)",
              progressLabelLeft: "Proporción Fija",
              progressLabelRight: costosFijosKpi === null || !costoTotal ? "Sin dato" : `${Math.min(100, Math.round((costosFijosKpi / costoTotal) * 100))}% del costo`,
              miniChart: costosFijosKpi === null || !costoTotal ? null : { type: 'ring', percent: Math.min(100, (costosFijosKpi / costoTotal) * 100), color: '#d8a83f' },
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Estructura de Costos Fijos",
                cultivo: "maiz",
                valor: costosFijosKpi === null ? null : `${formatCurrency(costosFijosKpi)} USD`,
                unidad: "/ha",
                estado: costosFijosKpi === null ? "sin_datos" : "fijo",
                descripcion_tecnica: "Costo fijo por hectárea configurado para este escenario. El anillo muestra su proporción respecto al costo total.",
                impacto_base: "Un porcentaje muy alto de costos fijos eleva el punto de equilibrio y la vulnerabilidad en años de bajo precio.",
                recomendacion_base: "Distribuir los costos fijos sobre una mayor superficie cultivada para reducir su peso por hectárea."
              }
            }
          ]}
          tooltip="Ingreso total por venta del maíz menos los costos directos de producción (sin costos fijos)."
          delay={1}
          onClick={(payload) => pedirExplicacionIa(payload)}
        />
        <InteractiveKPI
          icon={<Scale size={22} />}
          iconClass="text-warning"
          slides={[
            {
              title: "Punto de equilibrio",
              value: puntoEquilibrio === null ? 'No disponible' : <>{formatNumber(puntoEquilibrio, 3)} <span className="kpi-value-unit">t/ha</span></>,
              isMissing: puntoEquilibrio === null,
              trend: puntoEquilibrio === null ? "Sin dato" : "Moderado",
              progress: null,
              progressColor: "linear-gradient(90deg, #b78425 0%, #d8a83f 100%)",
              progressLabelLeft: "Umbral Mínimo",
              progressLabelRight: puntoEquilibrio === null ? "Sin dato" : `${formatNumber(puntoEquilibrio, 3)} t/ha`,
              miniChart: null,
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Punto de equilibrio",
                cultivo: "maiz",
                valor: puntoEquilibrio,
                unidad: "t/ha",
                estado: puntoEquilibrio === null ? "sin_datos" : (puntoEquilibrio < 5.0 ? "favorable" : "riesgoso"),
                descripcion_tecnica: "La cantidad mínima de toneladas de maíz que se deben producir y vender por hectárea para empatar financieramente (ingresos igual a egresos totales).",
                impacto_base: "Si tu rendimiento real o predicho está por debajo de este punto de equilibrio, la parcela operará con pérdidas económicas.",
                recomendacion_base: "Monitorear que las proyecciones de rendimiento superen holgadamente este valor. Si el punto de equilibrio es muy alto, se deben recortar costos de insumos."
              }
            },
            {
              title: "Precio Mínimo Venta",
              value: precioPiso === null ? 'No disponible' : <>{formatCurrency(precioPiso)} <span className="kpi-value-unit">/qq</span></>,
              isMissing: precioPiso === null,
              trend: precioPiso === null ? "Sin dato" : "Break-Even",
              progress: null,
              progressColor: "linear-gradient(90deg, #9ed1ff 0%, #b8dbec 100%)",
              progressLabelLeft: "Precio Piso",
              progressLabelRight: precioPiso === null ? "Sin dato" : `${formatCurrency(precioPiso)}/qq`,
              miniChart: null,
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Precio Mínimo de Venta (Precio Piso)",
                cultivo: "maiz",
                valor: precioPiso === null ? null : `${formatCurrency(precioPiso)} USD`,
                unidad: "/qq",
                estado: precioPiso === null ? "sin_datos" : "break-even",
                descripcion_tecnica: "Precio de mercado por quintal de maíz por debajo del cual el cultivo entra en pérdidas netas considerando la producción esperada de la parcela.",
                impacto_base: "Permite al agricultor fijar su precio límite para negociar con compradores e industrias balanceadoras.",
                recomendacion_base: "Si el precio de mercado local cae cerca de este piso, buscar almacenamiento o venta directa a molinos para evitar intermediarios."
              }
            },
            {
              title: "Margen de Seguridad",
              value: margenSeguridad === null ? 'No disponible' : <>{margenSeguridad} <span className="kpi-value-unit">% Vol</span></>,
              isMissing: margenSeguridad === null,
              trend: margenSeguridad === null ? "Sin dato" : "Protección",
              progress: margenSeguridad === null ? null : margenSeguridad,
              progressColor: "linear-gradient(90deg, #88bd98 0%, #70a984 100%)",
              progressLabelLeft: "Holgura Lluvia/Rend",
              progressLabelRight: margenSeguridad === null ? "Sin dato" : `${margenSeguridad}%`,
              miniChart: margenSeguridad === null ? null : { type: 'ring', percent: margenSeguridad, color: 'var(--zs-success)' },
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Margen de Seguridad Productivo",
                cultivo: "maiz",
                valor: margenSeguridad === null ? null : `${margenSeguridad} %`,
                unidad: "Volumen",
                estado: margenSeguridad === null ? "sin_datos" : "favorable",
                descripcion_tecnica: "Holgura en porcentaje que puede caer la cosecha o el precio antes de que la parcela comience a registrar pérdidas netas.",
                impacto_base: "Cuanto mayor sea este porcentaje, más protegido está el productor contra sequías imprevistas o caídas de precio.",
                recomendacion_base: "Mantener medidas de prevención de plagas para no recortar esta holgura de seguridad."
              }
            }
          ]}
          tooltip="Rendimiento mínimo necesario para cubrir todos los costos. Por debajo de este valor, hay pérdida."
          delay={2}
          onClick={(payload) => pedirExplicacionIa(payload)}
        />
        <InteractiveKPI
          icon={<Percent size={22} />}
          iconClass="text-success"
          slides={[
            {
              title: "Fracción descriptiva que cubre costos",
              value: fraccionCubreCostos === null ? 'No disponible' : <>{fraccionCubreCostos} <span className="kpi-value-unit">%</span></>,
              isMissing: fraccionCubreCostos === null,
              trend: muestraDescriptiva === null ? 'Muestra no disponible' : `${muestraDescriptiva} simulaciones guardadas`,
              progress: fraccionCubreCostos,
              progressColor: "linear-gradient(90deg, #176441 0%, #88bd98 100%)",
              progressLabelLeft: "Fracción de la muestra",
              progressLabelRight: fraccionCubreCostos === null ? "Sin dato" : `${fraccionCubreCostos}%`,
              miniChart: fraccionCubreCostos === null ? null : { type: 'ring', percent: fraccionCubreCostos, color: 'var(--zs-success)' },
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Frecuencia de simulaciones sobre el punto de equilibrio",
                cultivo: "maiz",
                valor: fraccionCubreCostos,
                unidad: "%",
                estado: fraccionCubreCostos === null ? "sin_datos" : "informativo",
                descripcion_tecnica: data?.resumen_descriptivo?.nota ?? "Fracción descriptiva de simulaciones que cubren los costos con los supuestos ingresados; no es una probabilidad calibrada.",
                impacto_base: "Permite ver con qué frecuencia la cosecha simulada alcanzó el punto de equilibrio bajo estos supuestos financieros.",
                recomendacion_base: "Contrasta este porcentaje con el margen neto y la sensibilidad al precio antes de invertir."
              }
            },
            {
              title: "Probabilidad calibrada de rentabilidad",
              value: probabilidadCalibrada === null ? 'No disponible' : <>{probabilidadCalibrada} <span className="kpi-value-unit">%</span></>,
              isMissing: probabilidadCalibrada === null,
              trend: probabilidadCalibrada === null ? "Sin modelo calibrado" : "Dato del modelo",
              progress: probabilidadCalibrada,
              progressColor: "linear-gradient(90deg, #286f9b 0%, #9ed1ff 100%)",
              progressLabelLeft: "Probabilidad calibrada",
              progressLabelRight: probabilidadCalibrada === null ? "No disponible" : `${probabilidadCalibrada}%`,
              miniChart: probabilidadCalibrada === null ? null : { type: 'ring', percent: probabilidadCalibrada, color: '#9ed1ff' },
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Probabilidad de superar el punto de equilibrio",
                cultivo: "maiz",
                valor: probabilidadCalibrada === null ? null : `${probabilidadCalibrada} %`,
                unidad: "%",
                estado: probabilidadCalibrada === null ? "sin_datos" : "informativo",
                descripcion_tecnica: "No se dispone de una probabilidad calibrada de rentabilidad. La fracción descriptiva de simulaciones no la sustituye.",
                impacto_base: "La muestra guardada permite una descripción de escenarios; no acredita probabilidades futuras.",
                recomendacion_base: "Revisa presupuesto y sensibilidad sin interpretar una frecuencia de simulaciones como garantía de cosecha."
              }
            },
            {
              title: "Riesgo Financiero",
              value: riesgoFinanciero || 'No disponible',
              isMissing: !riesgoFinanciero,
              trend: riesgoFinanciero ? "Clasificación aportada" : "Sin dato",
              progress: null,
              progressColor: "linear-gradient(90deg, #70a984 0%, #88bd98 100%)",
              progressLabelLeft: "Riesgo Pérdida",
              progressLabelRight: riesgoFinanciero ? "Nivel reportado" : "Sin dato",
              miniChart: null,
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Nivel de Riesgo Financiero de Pérdida",
                cultivo: "maiz",
                valor: riesgoFinanciero || null,
                unidad: "",
                estado: riesgoFinanciero ? riesgoEstado : "sin_datos",
                descripcion_tecnica: "Clasificación de riesgo estacional; no equivale automáticamente a una probabilidad de pérdida.",
                impacto_base: "Evalúa la exposición al riesgo del capital invertido en la parcela.",
                recomendacion_base: "Contrasta el método de clasificación con los supuestos de ingreso y costo."
              }
            }
          ]}
          tooltip={data?.resumen_descriptivo?.nota ?? 'Descripción de escenarios guardados; requiere al menos cinco resultados y no es una probabilidad de cosecha.'}
          delay={3}
          onClick={(payload) => pedirExplicacionIa(payload)}
        />
        <InteractiveKPI
          icon={<Percent size={22} />}
          iconClass="text-secondary"
          slides={[
            {
              title: "Retorno (ROI)",
              value: retornoInversion === null ? 'No disponible' : <>{formatNumber(retornoInversion, 1)} <span className="kpi-value-unit">%</span></>,
              isMissing: retornoInversion === null,
              trend: retornoInversion === null ? "Sin dato" : (retornoInversion >= 0 ? "Favorable" : "Riesgoso"),
              severity: retornoInversion !== null && retornoInversion < 0 ? { level: "danger", label: "Retorno negativo" } : null,
              progress: null,
              progressColor: retornoInversion !== null && retornoInversion >= 0 ? "linear-gradient(90deg, #176441 0%, #88bd98 100%)" : "linear-gradient(90deg, #af5437 0%, #e5a379 100%)",
              progressLabelLeft: "Inversión",
              progressLabelRight: retornoInversion === null ? "Sin dato" : `${formatNumber(retornoInversion, 1)} %`,
              miniChart: null,
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Retorno de Inversión (ROI)",
                cultivo: "maiz",
                valor: retornoInversion,
                unidad: "",
                estado: retornoInversion === null ? "sin_datos" : (retornoInversion > 20 ? "favorable" : (retornoInversion >= 0 ? "regular" : "riesgoso")),
                descripcion_tecnica: "Mide el rendimiento del dinero invertido en el cultivo de maíz. Por ejemplo, un ROI del 20% significa que por cada dólar que inviertes, recuperas tu dólar y ganas 20 centavos adicionales.",
                impacto_base: "Ayuda a comparar el margen relativo al costo bajo los supuestos actuales; no incorpora el valor del dinero en el tiempo.",
                recomendacion_base: "Revisa el costo total y el margen estimado antes de comparar este retorno con otras alternativas."
              }
            },
            {
              title: "Ganancia por Dólar",
              value: gananciaPorDolar === null ? 'No disponible' : <>{formatCurrency(gananciaPorDolar)} <span className="kpi-value-unit">/$</span></>,
              isMissing: gananciaPorDolar === null,
              trend: gananciaPorDolar === null ? "Sin dato" : (gananciaPorDolar >= 0 ? "Margen positivo" : "Margen negativo"),
              severity: gananciaPorDolar !== null && gananciaPorDolar < 0 ? { level: "danger", label: "Margen negativo" } : null,
              progress: null,
              progressColor: "linear-gradient(90deg, #9ed1ff 0%, #b8dbec 100%)",
              progressLabelLeft: "Retorno Capital",
              progressLabelRight: gananciaPorDolar === null ? "Sin dato" : formatCurrency(gananciaPorDolar),
              miniChart: null,
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Ganancia por Dólar Invertido",
                cultivo: "maiz",
                valor: gananciaPorDolar === null ? null : `${formatCurrency(gananciaPorDolar)} USD`,
                unidad: "/$",
                estado: gananciaPorDolar === null ? "sin_datos" : (gananciaPorDolar >= 0 ? "favorable" : "riesgoso"),
                descripcion_tecnica: "Margen neto dividido por costo total. Indica la ganancia o pérdida estimada por cada dólar de costo; no incluye la recuperación del dólar invertido.",
                impacto_base: "Complementa la relación B/C: esta cifra muestra sólo el excedente sobre el costo.",
                recomendacion_base: "Verifica el costo base antes de extrapolar esta relación al presupuesto de la parcela."
              }
            },
            {
              title: "TIR Estimada",
              value: tirEstimada === null ? 'No disponible' : <>{tirEstimada} <span className="kpi-value-unit">% TIR</span></>,
              isMissing: tirEstimada === null,
              trend: tirEstimada === null ? "Sin dato" : "Interna",
              progress: null,
              progressColor: "linear-gradient(90deg, #286f9b 0%, #9ed1ff 100%)",
              progressLabelLeft: "Tasa Interna",
              progressLabelRight: tirEstimada === null ? "Sin dato" : `${tirEstimada}%`,
              miniChart: null,
              explanation: {
                tipo_elemento: "tarjeta",
                nombre: "Tasa Interna de Retorno (TIR) Estimada",
                cultivo: "maiz",
                valor: tirEstimada === null ? null : `${tirEstimada} %`,
                unidad: "TIR",
                estado: tirEstimada === null ? "sin_datos" : "estimado",
                descripcion_tecnica: "La TIR se estima a partir de los importes y las fechas de los flujos de caja del proyecto.",
                impacto_base: "La distribución de los ingresos y gastos en el tiempo influye en esta tasa.",
                recomendacion_base: "Revisa los flujos y el período de la estimación antes de comparar tasas."
              }
            }
          ]}
          tooltip="Retorno sobre la inversión total. Valores positivos indican ganancia sobre cada dólar invertido."
          delay={4}
          onClick={(payload) => pedirExplicacionIa(payload)}
        />
      </div>
    </section>
  );
}
