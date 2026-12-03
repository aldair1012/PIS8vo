import { useEffect, useRef } from 'react';
import usePanelMotion from '../hooks/usePanelMotion';
import * as echarts from 'echarts/core';
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import { AriaComponent, GridComponent, LegendComponent, TitleComponent, TooltipComponent } from 'echarts/components';
import localeES from 'echarts/lib/i18n/langES';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([AriaComponent, BarChart, LineChart, PieChart, GridComponent, LegendComponent, TitleComponent, TooltipComponent, CanvasRenderer]);
echarts.registerLocale('ES', localeES);

export default function EChart({ option, className, style, onClick, ariaLabel }) {
  const nodeRef = useRef(null);
  const chartRef = useRef(null);
  usePanelMotion(nodeRef);

  useEffect(() => {
    if (!nodeRef.current) return undefined;
    const chart = echarts.init(nodeRef.current, null, { renderer: 'canvas', locale: 'ES' });
    chartRef.current = chart;
    const resizeObserver = new ResizeObserver(() => chart.resize());
    resizeObserver.observe(nodeRef.current);
    return () => {
      resizeObserver.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !onClick) return undefined;
    const handler = params => { if (params.componentType === 'series') onClick(params); };
    chart.on('click', handler);
    return () => { if (!chart.isDisposed()) chart.off('click', handler); };
  }, [onClick]);

  useEffect(() => {
    if (!chartRef.current) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const aria = { enabled: true, ...option?.aria };
    if (ariaLabel) {
      // Mantén el resumen de series y valores que ECharts añade después del título.
      const introduction = ariaLabel.replace(/[.\s]+$/, '') + '. ';
      aria.label = { ...aria.label, general: { ...aria.label?.general, withTitle: introduction, withoutTitle: introduction } };
    }
    const applyOption = () => {
      chartRef.current?.setOption({
        ...option,
        aria,
        ...(media.matches ? { animation: false } : {}),
      }, { notMerge: true });
    };
    applyOption();
    media.addEventListener('change', applyOption);
    return () => media.removeEventListener('change', applyOption);
  }, [option, ariaLabel]);

  return <div ref={nodeRef} className={className} role="img" aria-label={ariaLabel} style={{ width: '100%', height: '100%', ...style }} />;
}
