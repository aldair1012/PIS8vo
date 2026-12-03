import { useEffect, useId, useRef, useState } from 'react';
import usePanelMotion from '../hooks/usePanelMotion';
import { dssService } from '../services/api';

const fields = ['grano_seco_kg', 'biomasa_seca_kg', 'fecha_cosecha', 'capacidad_campo_pct', 'marchitez_pct', 'profundidad_cm', 'fecha_suelo', 'etapa', 'fecha_observacion', 'plaga', 'incidencia_pct'];
const stages = [['VE', 'Emergencia'], ['V2-V8', 'Vegetativo V2–V8'], ['V9-VT', 'Vegetativo avanzado'], ['VT-R1', 'Floración / polinización'], ['R2-R5', 'Formación y llenado de grano'], ['R6', 'Madurez fisiológica']];

export default function MedicionesRendimiento({ lote, registro, onSaved, defaultOpen = false, grupoInicial }) {
  const formId = useId();
  const [group, setGroup] = useState(grupoInicial ?? 'todos');
  const gridRef = useRef(null);
  usePanelMotion(gridRef, group);
  const observation = useRef(null);
  useEffect(() => {
    if (grupoInicial === 'observacion') observation.current?.focus({ preventScroll: true });
  }, [grupoInicial]);
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((field) => [field, registro?.datos?.[field] ?? ''])));
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const futureSowing = lote.fecha_siembra && String(lote.fecha_siembra).slice(0, 10) > today;
  const change = (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  const number = (name, label, min, max, placeholder) => <label>{label}<input name={name} type="number" step="any" min={min} max={max} value={values[name]} placeholder={placeholder} onChange={change} /></label>;
  const date = (name, label) => <label>{label}<input name={name} type="date" max={today} value={values[name]} placeholder="dd/mm/aaaa" onChange={change} /></label>;

  const importHarvest = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 8192) throw new Error('Selecciona un registro de cosecha descargado desde ZeaSys.');
      const draft = JSON.parse(await file.text());
      const parcelName = value => String(value ?? '').normalize('NFC').trim().toLocaleLowerCase('es');
      if (draft?.formato !== 'zeasys-cosecha-v1' || !parcelName(draft.parcela)
        || parcelName(draft.parcela) !== parcelName(lote.nombre_parcela)) {
        throw new Error('El archivo debe corresponder al nombre de la parcela seleccionada.');
      }
      const { grano_seco_kg, biomasa_seca_kg, fecha_cosecha } = draft;
      const weights = [grano_seco_kg, biomasa_seca_kg];
      if (!weights.every(v => typeof v === 'string' && v.trim() && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 1e9)
        || Number(biomasa_seca_kg) < 0.000001 || Number(grano_seco_kg) > Number(biomasa_seca_kg)
        || !/^\d{4}-\d{2}-\d{2}$/.test(fecha_cosecha) || fecha_cosecha > today
        || (lote.fecha_siembra && fecha_cosecha < String(lote.fecha_siembra).slice(0, 10))
        || new Date(fecha_cosecha).toISOString().slice(0, 10) !== fecha_cosecha) {
        throw new Error('Revisa la fecha y los pesos de la cosecha antes de importarla.');
      }
      setValues(current => ({ ...current, grano_seco_kg, biomasa_seca_kg, fecha_cosecha }));
      setStatus({ message: 'Cosecha importada al formulario. Revisa los valores y pulsa Guardar mediciones.' });
    } catch (error) {
      setStatus({ error: true, message: error instanceof SyntaxError || error instanceof RangeError
        ? 'El archivo de cosecha es inválido.' : error.message });
    }
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const changes = Object.fromEntries(fields.filter((field) => String(values[field]) !== String(registro?.datos?.[field] ?? '')).map((field) => [field, values[field]]));
      if (Object.keys(changes).length === 0) { setStatus({ message: 'No hay cambios para guardar.' }); return; }
      const result = await dssService.saveRendimientoMediciones(lote.id, changes);
      await onSaved(result.mediciones);
      setStatus({ message: 'Mediciones guardadas. Los indicadores ya están actualizados.' });
    } catch (error) {
      const detail = error.response?.data?.error;
      setStatus({ error: true, message: typeof detail === 'string' ? detail : 'No se pudieron guardar las mediciones. Revisa los grupos y sus fechas.' });
    } finally {
      setSaving(false);
    }
  };

  return <details className="yd-source-details yd-field-record" open={defaultOpen || undefined}>
    <summary>Completar datos medidos de esta parcela<span>Cosecha · suelo · observaciones</span></summary>
    <form onSubmit={save} onInvalidCapture={event => {
      // Vuelve a mostrar el valor inválido si se editó antes de cambiar de grupo.
      const field = event.target;
      if (field.closest('fieldset[hidden]')) {
        setGroup('todos');
        requestAnimationFrame(() => field.focus());
      }
    }}>
      {futureSowing && <p className="yd-field-notice">Siembra programada: {String(lote.fecha_siembra).slice(0, 10)}. Las observaciones del cultivo y la cosecha se habilitan desde esa fecha; puedes registrar antes el análisis del suelo.</p>}
      <div className="measurement-filter" role="group" aria-label="Grupos de mediciones">
        {[['todos', 'Todos'], ['cosecha', 'Cosecha'], ['suelo', 'Suelo'], ['observacion', 'Observación']].map(([key, label]) =>
          <button key={key} type="button" aria-pressed={group === key} aria-controls={key === 'todos' ? formId : `${formId}-${key}`} onClick={() => setGroup(key)}>{label}</button>
        )}
      </div>
      <div ref={gridRef} className="yd-measurement-grid" id={formId}>
        <fieldset hidden={group !== 'todos' && group !== 'cosecha'} id={`${formId}-cosecha`} disabled={futureSowing || saving}>
          <legend>Índice de cosecha</legend>
          <p>Grano seco y biomasa aérea seca total de la misma muestra. La biomasa incluye el grano.</p>
          <a href="./offline.html" target="_blank" rel="noopener">Anotar cosecha sin conexión</a>
          <label>Importar archivo de cosecha<input type="file" accept=".json,application/json" onChange={importHarvest} /></label>
          {number('grano_seco_kg', 'Grano seco (kg)', 0, 1e9, 'Ej.: 1300')}
          {number('biomasa_seca_kg', 'Biomasa aérea seca total (kg)', 0.000001, 1e9, 'Ej.: 1850')}
          {date('fecha_cosecha', 'Fecha de cosecha / muestreo')}
        </fieldset>
        <fieldset hidden={group !== 'todos' && group !== 'suelo'} id={`${formId}-suelo`} disabled={saving}>
          <legend>Capacidad de agua del suelo</legend>
          <p>Contenido volumétrico de agua del análisis del suelo y profundidad del perfil evaluado.</p>
          {number('capacidad_campo_pct', 'Capacidad de campo (% vol.)', 0, 100, 'Ej.: 32')}
          {number('marchitez_pct', 'Punto de marchitez (% vol.)', 0, 100, 'Ej.: 18')}
          {number('profundidad_cm', 'Profundidad evaluada (cm)', 0.1, 200, 'Ej.: 30')}
          {date('fecha_suelo', 'Fecha del análisis')}
        </fieldset>
        <fieldset hidden={group !== 'todos' && group !== 'observacion'} ref={observation} tabIndex={-1} id={`${formId}-observacion`} disabled={futureSowing || saving}>
          <legend>Observación del cultivo</legend>
          <label>Etapa observada<select name="etapa" value={values.etapa} onChange={change}><option value="">Sin observación</option>{stages.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
          <label>Plaga observada<input name="plaga" maxLength={150} value={values.plaga} placeholder="Ej.: Cogollero" onChange={change} /></label>
          {number('incidencia_pct', 'Plantas afectadas (%)', 0, 100, 'Ej.: 5')}
          {date('fecha_observacion', 'Fecha de la observación')}
        </fieldset>
      </div>
      <div className="yd-field-actions"><button type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar mediciones'}</button>{status && <p role={status.error ? 'alert' : 'status'}>{status.message}</p>}</div>
    </form>
  </details>;
}
