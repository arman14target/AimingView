import { useCallback, useEffect, useRef, useState } from 'react';
import { createChart, ColorType, CandlestickSeries, type IChartApi, type ISeriesApi } from 'lightweight-charts';
import type { Candle, ChartInterval } from '../types';

interface StockChartProps {
  candles: Candle[];
  interval: ChartInterval;
  onIntervalChange: (interval: ChartInterval) => void;
  loading: boolean;
  support?: number | null;
  resistance?: number | null;
  takeProfit1?: number | null;
  takeProfit2?: number | null;
  stopLoss?: number | null;
  tradingViewUrl?: string | null;
  tradingViewTicker?: string | null;
}

const INTERVALS: ChartInterval[] = ['1D', '1W', '1M'];
const CHART_HEIGHT = 320;
const FULLSCREEN_CHART_OFFSET = 140;

function collectLevelPrices(levels: Array<number | null | undefined>): number[] {
  return levels.filter((p): p is number => p != null && Number.isFinite(p));
}

function fitVisibleRange(chart: IChartApi, candles: Candle[], levelPrices: number[]) {
  const prices = [...candles.flatMap((c) => [c.high, c.low]), ...levelPrices];
  if (prices.length === 0) return;

  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const padding = Math.max((max - min) * 0.06, 0.5);

  chart.priceScale('right').setVisibleRange({
    from: min - padding,
    to: max + padding,
  });
}

export function StockChart({
  candles,
  interval,
  onIntervalChange,
  loading,
  support,
  resistance,
  takeProfit1,
  takeProfit2,
  stopLoss,
  tradingViewUrl,
  tradingViewTicker,
}: StockChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const fullscreenRef = useRef(fullscreen);
  fullscreenRef.current = fullscreen;

  const chartHeight = fullscreen
    ? Math.max(window.innerHeight - FULLSCREEN_CHART_OFFSET, 400)
    : CHART_HEIGHT;

  const resizeChart = useCallback(() => {
    if (!chartRef.current || !containerRef.current) return;
    const height = fullscreenRef.current
      ? Math.max(window.innerHeight - FULLSCREEN_CHART_OFFSET, 400)
      : CHART_HEIGHT;
    chartRef.current.applyOptions({
      width: containerRef.current.clientWidth,
      height,
    });
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#94a3b8',
      },
      grid: {
        vertLines: { color: '#1e293b' },
        horzLines: { color: '#1e293b' },
      },
      crosshair: { mode: 1 },
      rightPriceScale: { borderColor: '#334155' },
      timeScale: { borderColor: '#334155', timeVisible: true },
      width: container.clientWidth,
      height: CHART_HEIGHT,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#34d399',
      downColor: '#f87171',
      borderUpColor: '#34d399',
      borderDownColor: '#f87171',
      wickUpColor: '#34d399',
      wickDownColor: '#f87171',
    });

    chartRef.current = chart;
    seriesRef.current = series;

    window.addEventListener('resize', resizeChart);

    return () => {
      window.removeEventListener('resize', resizeChart);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [resizeChart]);

  useEffect(() => {
    resizeChart();
    requestAnimationFrame(resizeChart);
  }, [fullscreen, resizeChart]);

  useEffect(() => {
    if (!fullscreen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fullscreen]);

  useEffect(() => {
    if (!seriesRef.current || !chartRef.current || candles.length === 0) return;

    const levelPrices = collectLevelPrices([
      support,
      resistance,
      stopLoss,
      takeProfit1,
      takeProfit2,
    ]);

    const data = candles.map((c) => ({
      time: c.time as import('lightweight-charts').UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));

    seriesRef.current.setData(data);
    chartRef.current.timeScale().fitContent();
    fitVisibleRange(chartRef.current, candles, levelPrices);
  }, [candles, support, resistance, stopLoss, takeProfit1, takeProfit2]);

  useEffect(() => {
    if (!seriesRef.current) return;

    const lines: ReturnType<ISeriesApi<'Candlestick'>['createPriceLine']>[] = [];
    const addLine = (
      price: number | null | undefined,
      color: string,
      title: string,
      lineStyle: 0 | 1 | 2 | 3 | 4 = 2,
      lineWidth = 1
    ) => {
      if (price == null) return;
      lines.push(
        seriesRef.current!.createPriceLine({
          price,
          color,
          lineWidth: lineWidth as 1 | 2 | 3 | 4,
          lineStyle,
          axisLabelVisible: true,
          title,
        })
      );
    };

    addLine(support, '#34d399', 'Support');
    addLine(resistance, '#f87171', 'Resistance');
    addLine(stopLoss, '#ef4444', 'Stop Loss', 0, 2);
    addLine(takeProfit1, '#38bdf8', 'TP1', 0, 2);
    addLine(takeProfit2, '#a78bfa', 'TP2', 1, 2);

    return () => {
      lines.forEach((line) => seriesRef.current?.removePriceLine(line));
    };
  }, [support, resistance, stopLoss, takeProfit1, takeProfit2, candles]);

  const chartBody = (
    <>
      <div className="relative w-full" style={{ height: chartHeight }}>
        <div ref={containerRef} className="h-full w-full" />
        {loading && candles.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 text-slate-500">
            Loading chart...
          </div>
        )}
        {!loading && candles.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 text-slate-500">
            No chart data available
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <LegendItem color="#34d399" label="Support" dashed />
        <LegendItem color="#f87171" label="Resistance" dashed />
        <LegendItem color="#ef4444" label="Stop Loss" />
        <LegendItem color="#38bdf8" label="TP1" />
        <LegendItem color="#a78bfa" label="TP2" dotted />
      </div>
    </>
  );

  const header = (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-medium uppercase tracking-wide text-slate-400">
        Chart
        {fullscreen && (
          <span className="ml-2 normal-case text-slate-600">· Esc to exit</span>
        )}
      </h3>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1">
          {INTERVALS.map((iv) => (
            <button
              key={iv}
              type="button"
              onClick={() => onIntervalChange(iv)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                interval === iv
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {iv}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setFullscreen((v) => !v)}
          className="rounded-md border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
          aria-label={fullscreen ? 'Exit fullscreen chart' : 'Fullscreen chart'}
        >
          {fullscreen ? 'Dismiss' : 'Fullscreen'}
        </button>
        {tradingViewUrl && (
          <a
            href={tradingViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md border border-sky-500/40 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300 transition hover:border-sky-400/60 hover:bg-sky-500/15 hover:text-sky-200"
            title={
              tradingViewTicker
                ? `Open GETTEX:${tradingViewTicker} on TradingView`
                : 'Open GETTEX chart on TradingView'
            }
          >
            TradingView GETTEX
          </a>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={
        fullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-slate-950 p-4 sm:p-6'
          : 'rounded-xl border border-slate-800 bg-slate-900/60 p-4'
      }
    >
      {fullscreen && (
        <div className="mb-2 flex items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-200">Fullscreen chart</p>
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className={fullscreen ? 'flex min-h-0 flex-1 flex-col rounded-xl border border-slate-800 bg-slate-900/60 p-4' : undefined}>
        {header}
        <div className={fullscreen ? 'min-h-0 flex-1' : undefined}>{chartBody}</div>
      </div>
    </div>
  );
}

function LegendItem({
  color,
  label,
  dashed,
  dotted,
}: {
  color: string;
  label: string;
  dashed?: boolean;
  dotted?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-block h-0.5 w-4"
        style={{
          backgroundColor: dashed || dotted ? 'transparent' : color,
          borderTop: `2px ${dotted ? 'dotted' : dashed ? 'dashed' : 'solid'} ${color}`,
        }}
      />
      {label}
    </span>
  );
}
