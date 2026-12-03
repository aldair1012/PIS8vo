import { useCallback, useRef, useState, useEffect } from 'react';
import { dssService } from '../services/api';
import PantallaCarga from '../components/PantallaCarga';
import PreciosProvincia from '../components/PreciosProvincia';
import FinanceIndicators from '../components/FinanceIndicators';
import FinanceSensitivity from '../components/FinanceSensitivity';
import SimulationInfoCard from '../templates/Common/SimulationInfoCard';
import useExplicacionIA from '../hooks/usarExplicacionIA';
import { financeInputNumber, financeInputText, financeBudgetPreview, formatCurrency, formatNumber } from '../utils/financeBudget';

import { Info, Sparkles } from 'lucide-react';

export default function DashboardFinance({ cultivoElegidoId, provinciaParcela, añoSeleccionado, onNavigate, onDashboardData }) {
  const [snapshot, setSnapshot] = useState(null);
  const selectionKey = JSON.stringify([cultivoElegidoId ?? null, añoSeleccionado ?? null]);
  const data = snapshot?.key === selectionKey ? snapshot.data : null;
  const currentRequest = useRef(0);
  const inputVersion = useRef(0);
  const camposEditados = useRef(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const {
    mostrarModalIa,
    setMostrarModalIa,
    cargandoIa,
    datosIa,
    pedirExplicacionIa
  } = useExplicacionIA(cultivoElegidoId, añoSeleccionado);

  const [precioMaizQq, setPrecioMaizQq] = useState('');
  const [rendimientoQq, setRendimientoQq] = useState('');
  const [costoSemilla, setCostoSemilla] = useState('');
  const [costoFert, setCostoFert] = useState('');
  const [costoRiego, setCostoRiego] = useState('');
  const [costoProteccion, setCostoProteccion] = useState('');
  const [otrosVar, setOtrosVar] = useState('');
  const [costosFijos, setCostosFijos] = useState('');

  const handleInput = (e, setter) => {
    if (e.target.value === '') { camposEditados.current.delete(setter); }
    else { camposEditados.current.add(setter); }
    ++inputVersion.current;
    setActivePreset(null);
    let raw = e.target.value;
    if (raw === '' || raw === null) {
      setter('');
      return;
    }
    const clean = (raw.length > 1 && raw.startsWith('0') && !raw.startsWith('0.'))
      ? raw.replace(/^0+/, '')
      : raw;
    setter(clean);
  };

  const preventNegativeKeys = (e) => {
    if (e.key === '-' || e.key === 'e') {
      e.preventDefault();
    }
  };

  const loadDataWithParams = useCallback(async (overrideParams = {}) => {
    const request = ++currentRequest.current;
    const editsAtRequest = inputVersion.current;
    const requestKey = JSON.stringify([cultivoElegidoId ?? null, añoSeleccionado ?? null]);
    setLoading(true);
    setError(null);
    try {
      const pQq = Object.hasOwn(overrideParams, 'precioMaizQq') ? overrideParams.precioMaizQq : precioMaizQq;
      const rQq = Object.hasOwn(overrideParams, 'rendimientoQq') ? overrideParams.rendimientoQq : rendimientoQq;
      const cSem = Object.hasOwn(overrideParams, 'costoSemilla') ? overrideParams.costoSemilla : costoSemilla;
      const cFert = Object.hasOwn(overrideParams, 'costoFert') ? overrideParams.costoFert : costoFert;
      const cRiego = Object.hasOwn(overrideParams, 'costoRiego') ? overrideParams.costoRiego : costoRiego;
      const cProt = Object.hasOwn(overrideParams, 'costoProteccion') ? overrideParams.costoProteccion : costoProteccion;
      const cOtros = Object.hasOwn(overrideParams, 'otrosVar') ? overrideParams.otrosVar : otrosVar;
      const cFijos = Object.hasOwn(overrideParams, 'costosFijos') ? overrideParams.costosFijos : costosFijos;

      const res = await dssService.getFinancieroData({
        parcelaId: cultivoElegidoId,
        año: añoSeleccionado,
        precioMaizQq: camposEditados.current.has(setPrecioMaizQq) ? financeInputNumber(pQq) : null,
        rendimientoQq: camposEditados.current.has(setRendimientoQq) ? financeInputNumber(rQq) : null,
        costoSemilla: camposEditados.current.has(setCostoSemilla) ? financeInputNumber(cSem) : null,
        costoFert: camposEditados.current.has(setCostoFert) ? financeInputNumber(cFert) : null,
        costoRiego: camposEditados.current.has(setCostoRiego) ? financeInputNumber(cRiego) : null,
        costoProteccion: camposEditados.current.has(setCostoProteccion) ? financeInputNumber(cProt) : null,
        otrosVar: camposEditados.current.has(setOtrosVar) ? financeInputNumber(cOtros) : null,
        costosFijos: camposEditados.current.has(setCostosFijos) ? financeInputNumber(cFijos) : null
      });
      if (request !== currentRequest.current) return;
      setSnapshot({ key: requestKey, data: res });

      if ((res?.datos_base_sistema || res?.sin_datos) && inputVersion.current === editsAtRequest) {
        const base = res.datos_base_sistema ?? {};
        const sugerencias = [
          [setPrecioMaizQq, base.precio_maiz_qq], [setRendimientoQq, base.rendimiento_qq],
          [setCostoSemilla, base.costo_semilla], [setCostoFert, base.costo_fert],
          [setCostoRiego, base.costo_riego], [setCostoProteccion, base.costo_proteccion],
          [setOtrosVar, base.otros_var], [setCostosFijos, base.costos_fijos],
        ];
        for (const [setValor, valor] of sugerencias) {
          if (!camposEditados.current.has(setValor)) setValor(financeInputText(valor));
        }
      }
    } catch {
      if (request === currentRequest.current) setError('Error al cargar análisis financiero.');
    } finally {
      if (request === currentRequest.current) setLoading(false);
    }
  }, [
    añoSeleccionado,
    costoFert,
    costoProteccion,
    costoRiego,
    costoSemilla,
    costosFijos,
    cultivoElegidoId,
    otrosVar,
    precioMaizQq,
    rendimientoQq,
  ]);

  const loadDataRef = useRef(loadDataWithParams);

  useEffect(() => {
    loadDataRef.current = loadDataWithParams;
  }, [loadDataWithParams]);

  useEffect(() => {
    ++currentRequest.current;
    camposEditados.current.clear();
    const refresh = setTimeout(() => {
      setPrecioMaizQq('');
      setRendimientoQq('');
      setCostoSemilla('');
      setCostoFert('');
      setCostoRiego('');
      setCostoProteccion('');
      setOtrosVar('');
      setCostosFijos('');
      loadDataRef.current({
        precioMaizQq: '',
        rendimientoQq: '',
        costoSemilla: '',
        costoFert: '',
        costoRiego: '',
        costoProteccion: '',
        otrosVar: '',
        costosFijos: '',
      });
    }, 0);
    const requestRef = currentRequest;
    return () => { clearTimeout(refresh); ++requestRef.current; };
  }, [cultivoElegidoId, añoSeleccionado]);

  useEffect(() => {
    if (data && !data.sin_datos && onDashboardData) onDashboardData(data);
  }, [data, onDashboardData]);

  const handleRecalculate = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    loadDataWithParams({});
  };

  const handleAutoFillAll = () => {
    setActivePreset(null);
    camposEditados.current.clear();
    loadDataWithParams();
  };

  const preview = financeBudgetPreview({ precioMaizQq, rendimientoQq, costoSemilla, costoFert, costoRiego, costoProteccion, otrosVar, costosFijos }, data?.kpis?.area_parcela ?? data?.datos_base_sistema?.area_parcela);
  const areaParcela = preview.area;
  const nombreParcela = data?.kpis?.nombre_parcela ?? data?.datos_base_sistema?.nombre_parcela ?? 'Sin parcela seleccionada';
  const rendQqNum = preview.yieldQq;
  const produccionTotalParcela = preview.production;
  const ingresoBrutoTotalParcela = preview.revenue;
  const costoTotalParcelaCalc = preview.cost;
  const margenNetoParcelaCalc = preview.margin;

  const [activePreset, setActivePreset] = useState(null);

  const applyPreset = (presetType) => {
    setActivePreset(presetType);
    let p;
    if (presetType === 'tradicional') {
      p = { rend: '50', semilla: '60', fert: '90', riego: '0', proteccion: '35', otros: '50', fijos: '80' };
    } else if (presetType === 'semitecnificado') {
      p = { rend: '85', semilla: '95', fert: '150', riego: '40', proteccion: '55', otros: '80', fijos: '110' };
    } else if (presetType === 'tecnificado') {
      p = { rend: '130', semilla: '120', fert: '210', riego: '80', proteccion: '75', otros: '110', fijos: '150' };
    }
    if (!p) return;
    for (const setter of [setRendimientoQq, setCostoSemilla, setCostoFert, setCostoRiego, setCostoProteccion, setOtrosVar, setCostosFijos]) camposEditados.current.add(setter);
    p.precio = financeInputText(precioMaizQq) || financeInputText(data?.datos_base_sistema?.precio_maiz_qq);

    setPrecioMaizQq(p.precio);
    setRendimientoQq(p.rend);
    setCostoSemilla(p.semilla);
    setCostoFert(p.fert);
    setCostoRiego(p.riego);
    setCostoProteccion(p.proteccion);
    setOtrosVar(p.otros);
    setCostosFijos(p.fijos);

    loadDataWithParams({
      precioMaizQq: p.precio,
      rendimientoQq: p.rend,
      costoSemilla: p.semilla,
      costoFert: p.fert,
      costoRiego: p.riego,
      costoProteccion: p.proteccion,
      otrosVar: p.otros,
      costosFijos: p.fijos
    });
  };

  if (loading && !data) {
    return <div className="flex-center" style={{ height: '70vh' }}><PantallaCarga mensaje="Cargando DSS Financiero..." pantalla /></div>;
  }

  const hasFinancialResult = data && (!data.sin_datos || data.kpis?.margen_neto != null || data.costo_total != null);
  return (
    <div className="dashboard-view dashboard-view--finance">
      <header className={hasFinancialResult ? "data-view-header" : "data-view-header parcel-panel"} id="resumen-financiero" tabIndex={-1}>
        <div><h1>Finanzas de la parcela</h1><p>{nombreParcela} · {añoSeleccionado || 'Período seleccionado'} · Escenario estimado</p></div>
        <a className="btn btn-primary" href="#presupuesto-parcela">Editar presupuesto</a>
      </header>
      {hasFinancialResult && <nav className="parcel-jumps" aria-label="Secciones del panel"><a href="#finanzas-indicadores">Rentabilidad</a><a href="#finanzas-sensibilidad">Sensibilidad y costos</a></nav>}
      {data?.sin_datos && <p>{data.mensaje ?? 'No hay simulaciones para este periodo. Puedes introducir un rendimiento y un presupuesto hipotéticos.'} {onNavigate && <button type="button" className="btn btn-secondary" onClick={() => onNavigate('simular')}>Ir a simulación</button>}</p>}
      {!cultivoElegidoId && <p>Sin parcela seleccionada: puedes calcular por hectárea; los totales de parcela requieren una superficie registrada.</p>}

      {hasFinancialResult && <>
        <FinanceIndicators data={data} pedirExplicacionIa={pedirExplicacionIa} />
        <FinanceSensitivity data={data} pedirExplicacionIa={pedirExplicacionIa} />
      </>}
      <section id="presupuesto-parcela" tabIndex={-1} aria-labelledby="titulo-presupuesto">
        <div className="data-section-title"><h2 id="titulo-presupuesto">Presupuesto del escenario</h2>
          {hasFinancialResult && <a href="#resumen-financiero">Volver al resumen</a>}
        </div>
      <div className="glass-panel" style={{ marginBottom: '1.25rem' }}>
        <div className="glass-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h2 style={{ fontSize: '0.9rem', fontWeight: 700 }}>Parámetros de mercado, producción y costos</h2>

          {/* Plantillas Rápidas de Mercado con Estilo del Sistema y Botón de Información */}
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', marginRight: '0.2rem' }}>
              Ejemplos hipotéticos:
            </span>

            <button
              type="button"
              onClick={() => applyPreset('tradicional')}
              style={{
                padding: '0.3rem 0.65rem',
                fontSize: '0.72rem',
                fontWeight: 700,
                borderRadius: '8px',
                border: activePreset === 'tradicional' ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-strong)',
                background: activePreset === 'tradicional' ? 'rgba(59, 130, 246, 0.18)' : 'var(--bg-glass)',
                color: activePreset === 'tradicional' ? 'var(--accent-primary)' : 'var(--text-primary)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              Supuesto tradicional
            </button>

            <button
              type="button"
              onClick={() => applyPreset('semitecnificado')}
              style={{
                padding: '0.3rem 0.65rem',
                fontSize: '0.72rem',
                fontWeight: 700,
                borderRadius: '8px',
                border: activePreset === 'semitecnificado' ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-strong)',
                background: activePreset === 'semitecnificado' ? 'rgba(59, 130, 246, 0.18)' : 'var(--bg-glass)',
                color: activePreset === 'semitecnificado' ? 'var(--accent-primary)' : 'var(--text-primary)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              Supuesto semitecnificado
            </button>

            <button
              type="button"
              onClick={() => applyPreset('tecnificado')}
              style={{
                padding: '0.3rem 0.65rem',
                fontSize: '0.72rem',
                fontWeight: 700,
                borderRadius: '8px',
                border: activePreset === 'tecnificado' ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-strong)',
                background: activePreset === 'tecnificado' ? 'rgba(59, 130, 246, 0.18)' : 'var(--bg-glass)',
                color: activePreset === 'tecnificado' ? 'var(--accent-primary)' : 'var(--text-primary)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              Supuesto tecnificado
            </button>

            {/* Botón de Auto-cálculo por Simulación */}
            <button
              type="button"
              onClick={handleAutoFillAll}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                padding: '0.3rem 0.65rem',
                fontSize: '0.72rem',
                fontWeight: 800,
                borderRadius: '8px',
                border: '1.5px solid #70a984',
                background: 'rgba(16, 185, 129, 0.15)',
                color: 'var(--zs-success)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                marginLeft: '0.4rem'
              }}
              title="Copiar los valores disponibles en la última respuesta, sin rellenar los campos ausentes"
            >
              <Sparkles size={13} /> Usar valores del análisis
            </button>

            {/* Botón de Información / Explicación del Modelo */}
            <button
              type="button"
              title="¿Qué significan estos perfiles de mercado?"
              onClick={() => pedirExplicacionIa({
                tipo_elemento: "tarjeta",
                nombre: "Perfiles Financieros y Modelos de Producción",
                cultivo: "maiz",
                valor: "Tradicional (50 qq/ha), Semitecnificado (85 qq/ha), Tecnificado Alto (130 qq/ha)",
                unidad: "",
                estado: "informativo",
                descripcion_tecnica: "Ejemplos hipotéticos de rendimiento y costos para explorar el formulario. No son datos de mercado, rendimientos observados ni recomendaciones de manejo.",
                impacto_base: "Permiten comparar resultados condicionados a los supuestos ingresados.",
                recomendacion_base: "Sustituye los ejemplos por tus costos y un rendimiento documentado antes de usar el presupuesto."
              })}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justify: 'center',
                gap: '4px',
                padding: '0.3rem 0.6rem',
                fontSize: '0.72rem',
                fontWeight: 700,
                borderRadius: '8px',
                border: '1.5px solid var(--accent-primary)',
                background: 'rgba(59, 130, 246, 0.12)',
                color: 'var(--accent-primary)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                marginLeft: '0.2rem'
              }}
            >
              <Info size={14} /> Explicación
            </button>
          </div>
        </div>

        <div className="glass-card-body" style={{ padding: '0.85rem 1.25rem' }}>
          <form onSubmit={handleRecalculate} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.75rem', alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="finanzas-precio" className="form-label" style={{ fontSize: '0.67rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '3px' }}>
                PRECIO MAÍZ ($/qq)
                <span title="Precio de venta estimado en finca por quintal (45.36 kg / 100 lb) de grano seco." style={{ cursor: 'help', color: 'var(--text-subtle)', fontWeight: 'bold' }}>ⓘ</span>
              </label>
              <input id="finanzas-precio" type="text" inputMode="decimal" onKeyDown={preventNegativeKeys} className="form-input" style={{ padding: '0.45rem 0.6rem', fontSize: '0.82rem' }} value={precioMaizQq} onChange={e => handleInput(e, setPrecioMaizQq)} placeholder="Sin dato" />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="finanzas-rendimiento" className="form-label" style={{ fontSize: '0.67rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '3px' }}>
                RENDIMIENTO (qq/ha)
                <span title="Rendimiento supuesto por hectárea en quintales; puede provenir de simulaciones guardadas o de tu entrada manual." style={{ cursor: 'help', color: 'var(--text-subtle)', fontWeight: 'bold' }}>ⓘ</span>
              </label>
              <input id="finanzas-rendimiento" type="text" inputMode="decimal" onKeyDown={preventNegativeKeys} className="form-input" style={{ padding: '0.45rem 0.6rem', fontSize: '0.82rem' }} value={rendimientoQq} onChange={e => handleInput(e, setRendimientoQq)} placeholder="Sin dato" />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="finanzas-semilla" className="form-label" style={{ fontSize: '0.67rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '3px' }}>
                SEMILLAS ($/ha)
                <span title="Costo de adquisición del híbrido de maíz seleccionado y curado de semilla por hectárea." style={{ cursor: 'help', color: 'var(--text-subtle)', fontWeight: 'bold' }}>ⓘ</span>
              </label>
              <input id="finanzas-semilla" type="text" inputMode="decimal" onKeyDown={preventNegativeKeys} className="form-input" style={{ padding: '0.45rem 0.6rem', fontSize: '0.82rem' }} value={costoSemilla} onChange={e => handleInput(e, setCostoSemilla)} placeholder="Sin dato" />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="finanzas-fertilizacion" className="form-label" style={{ fontSize: '0.67rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '3px' }}>
                FERTILIZACIÓN ($/ha)
                <span title="Inversión en fertilizantes edáficos y foliares (Urea, DAP, KCl, micronutrientes) por hectárea." style={{ cursor: 'help', color: 'var(--text-subtle)', fontWeight: 'bold' }}>ⓘ</span>
              </label>
              <input id="finanzas-fertilizacion" type="text" inputMode="decimal" onKeyDown={preventNegativeKeys} className="form-input" style={{ padding: '0.45rem 0.6rem', fontSize: '0.82rem' }} value={costoFert} onChange={e => handleInput(e, setCostoFert)} placeholder="Sin dato" />
              {data?.supuestos?.simulacion_plan_fertilizacion && financeInputNumber(costoFert) === data.datos_base_sistema?.costo_fert && <small>Plan guardado en la simulación #{data.supuestos.simulacion_plan_fertilizacion} · USD/ha</small>}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="finanzas-riego" className="form-label" style={{ fontSize: '0.67rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '3px' }}>
                RIEGO ($/ha)
                <span title="Costo operativo del agua: energía de bombeo, mantenimiento de tuberías o canon de riego por hectárea." style={{ cursor: 'help', color: 'var(--text-subtle)', fontWeight: 'bold' }}>ⓘ</span>
              </label>
              <input id="finanzas-riego" type="text" inputMode="decimal" onKeyDown={preventNegativeKeys} className="form-input" style={{ padding: '0.45rem 0.6rem', fontSize: '0.82rem' }} value={costoRiego} onChange={e => handleInput(e, setCostoRiego)} placeholder="Sin dato" />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="finanzas-proteccion" className="form-label" style={{ fontSize: '0.67rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '3px' }}>
                FITOSANITARIOS ($/ha)
                <span title="Inversión en plaguicidas, herbicidas pre y post-emergentes, fungicidas e insecticidas por hectárea." style={{ cursor: 'help', color: 'var(--text-subtle)', fontWeight: 'bold' }}>ⓘ</span>
              </label>
              <input id="finanzas-proteccion" type="text" inputMode="decimal" onKeyDown={preventNegativeKeys} className="form-input" style={{ padding: '0.45rem 0.6rem', fontSize: '0.82rem' }} value={costoProteccion} onChange={e => handleInput(e, setCostoProteccion)} placeholder="Sin dato" />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="finanzas-otros" className="form-label" style={{ fontSize: '0.67rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '3px' }}>
                OTROS C. VAR. ($/ha)
                <span title="Costos variables operativos: mano de obra, alquiler de tractor o cosechadora combinada, flete del grano." style={{ cursor: 'help', color: 'var(--text-subtle)', fontWeight: 'bold' }}>ⓘ</span>
              </label>
              <input id="finanzas-otros" type="text" inputMode="decimal" onKeyDown={preventNegativeKeys} className="form-input" style={{ padding: '0.45rem 0.6rem', fontSize: '0.82rem' }} value={otrosVar} onChange={e => handleInput(e, setOtrosVar)} placeholder="Sin dato" />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="finanzas-fijos" className="form-label" style={{ fontSize: '0.67rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '3px' }}>
                C. FIJOS ($/ha)
                <span title="Gastos fijos obligatorios: arriendo de tierra, administración y supervisión del lote." style={{ cursor: 'help', color: 'var(--text-subtle)', fontWeight: 'bold' }}>ⓘ</span>
              </label>
              <input id="finanzas-fijos" type="text" inputMode="decimal" onKeyDown={preventNegativeKeys} className="form-input" style={{ padding: '0.45rem 0.6rem', fontSize: '0.82rem' }} value={costosFijos} onChange={e => handleInput(e, setCostosFijos)} placeholder="Sin dato" />
            </div>

            <button type="submit" className="btn btn-primary" style={{ padding: '0.48rem 0.75rem', fontSize: '0.82rem', fontWeight: 700 }}>Calcular</button>
          </form>

          {/* Franja Resumen Calculada Automáticamente para Toda la Parcela */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '0.65rem',
            background: 'var(--surface-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '10px',
            padding: '0.65rem 0.85rem',
            marginTop: '0.85rem',
            fontSize: '0.74rem'
          }}>
            <div>
              <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.66rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Superficie de la parcela</span>
              <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{nombreParcela} ({formatNumber(areaParcela)} ha)</span>
            </div>
            <div>
              <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.66rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Cosecha total de la parcela</span>
              <span style={{ fontWeight: 800, color: 'var(--accent-primary)' }}>{formatNumber(produccionTotalParcela, 1)} qq <small style={{ color: 'var(--text-subtle)', fontWeight: 500 }}>({formatNumber(rendQqNum)} qq/ha)</small></span>
            </div>
            <div>
              <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.66rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Ingreso bruto total</span>
              <span style={{ fontWeight: 800, color: 'var(--accent-secondary)' }}>{formatCurrency(ingresoBrutoTotalParcela)}</span>
            </div>
            <div>
              <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.66rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Costo total de la parcela</span>
              <span style={{ fontWeight: 800, color: 'var(--accent-warning)' }}>{formatCurrency(costoTotalParcelaCalc)}</span>
            </div>
            <div>
              <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.66rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Margen neto de la parcela</span>
              <span style={{ fontWeight: 900, color: margenNetoParcelaCalc === null ? 'var(--text-muted)' : (margenNetoParcelaCalc >= 0 ? 'var(--accent-primary)' : 'var(--accent-warning)') }}>
                {formatCurrency(margenNetoParcelaCalc)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <PreciosProvincia key={cultivoElegidoId} provinciaParcela={provinciaParcela} preview={preview} aplicar={valor => { ++inputVersion.current; camposEditados.current.add(setPrecioMaizQq); setActivePreset(null); setPrecioMaizQq(String(valor)); }} />

      {error && (
        <div className="bg-danger-alpha text-danger" style={{ padding: '0.75rem', borderRadius: '10px', marginBottom: '1.25rem', fontSize: '0.85rem' }}>{error}</div>
      )}

      </section>

      <SimulationInfoCard
        isOpen={mostrarModalIa}
        onClose={() => setMostrarModalIa(false)}
        loading={cargandoIa}
        data={datosIa}
      />
    </div>
  );
}
