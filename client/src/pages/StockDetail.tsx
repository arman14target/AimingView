import { useMemo, useState } from 'react';
import { Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import { PriceCard } from '../components/PriceCard';
import { StockChart } from '../components/StockChart';
import { KeyLevelsPanel } from '../components/KeyLevelsPanel';
import { TradingChecklist } from '../components/TradingChecklist';
import { TradeExplanationPanel } from '../components/TradeExplanationPanel';
import { AiScoreCard } from '../components/AiScoreCard';
import { TradeLevelsBar } from '../components/TradeLevelsBar';
import { DirectionBadge } from '../components/DirectionBadge';
import { StockSearch } from '../components/StockSearch';
import { useTradeAnalysis } from '../hooks/useStockData';
import { useStockScore } from '../hooks/useStockScore';
import { useTradingViewGettexUrl } from '../hooks/useTradingViewGettexUrl';
import { generateTradeExplanation } from '../services/tradeExplanation';
import type { ChartInterval, SelectedStock } from '../types';

interface StockDetailLocationState {
  name?: string;
  listScore?: number;
  isin?: string;
  eurSymbol?: string;
}

export function StockDetail() {
  const { ticker } = useParams<{ ticker: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { name: stateName, listScore, isin, eurSymbol } =
    (location.state as StockDetailLocationState | null) ?? {};

  const stock = useMemo<SelectedStock | null>(() => {
    if (!ticker) return null;
    return {
      symbol: decodeURIComponent(ticker),
      name: stateName ?? decodeURIComponent(ticker),
      isin,
      eurSymbol,
    };
  }, [ticker, stateName, isin, eurSymbol]);

  const [interval, setInterval] = useState<ChartInterval>('1D');
  const { quote, candles, analysis, price } = useTradeAnalysis(stock, interval);
  const { data: scoreData, isLoading: scoreLoading } = useStockScore(stock, listScore);
  const tradingView = useTradingViewGettexUrl(stock, quote.data);

  const explanation = useMemo(() => {
    if (!analysis || !scoreData || price <= 0) return null;
    return generateTradeExplanation(analysis, scoreData, price, interval);
  }, [analysis, scoreData, price, interval]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link to="/" className="text-sm text-slate-400 transition hover:text-emerald-400">
          ← Top 300 Dashboard
        </Link>
        <div className="w-full max-w-sm">
          <StockSearch
            onSelect={(s) =>
              navigate(`/stock/${encodeURIComponent(s.symbol)}`, { state: { name: s.name } })
            }
          />
        </div>
      </div>

      {!stock ? (
        <p className="text-slate-400">Invalid ticker.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-slate-100">{stock.symbol}</h1>
                {analysis && <DirectionBadge direction={analysis.direction} size="lg" />}
              </div>
              <p className="mt-0.5 text-sm text-slate-500">{quote.data?.name ?? stock.name}</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              {explanation && <TradeExplanationPanel explanation={explanation} />}

              {analysis && price > 0 && (
                <TradeLevelsBar
                  currentPrice={price}
                  entry={analysis.entryPrice}
                  stopLoss={analysis.stopLoss}
                  takeProfit1={analysis.takeProfit1}
                  takeProfit2={analysis.takeProfit2}
                  direction={analysis.direction}
                  currency={quote.data?.currency ?? 'EUR'}
                />
              )}

              <PriceCard quote={quote.data} loading={quote.isLoading} />
            </div>

            <AiScoreCard score={scoreData} loading={scoreLoading} />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <StockChart
                candles={candles.data ?? []}
                interval={interval}
                onIntervalChange={setInterval}
                loading={candles.isLoading}
                support={analysis?.levels.nearestSupport}
                resistance={analysis?.levels.nearestResistance}
                stopLoss={analysis?.stopLoss}
                takeProfit1={analysis?.takeProfit1}
                takeProfit2={analysis?.takeProfit2}
                tradingViewUrl={tradingView.url}
                tradingViewTicker={tradingView.ticker}
              />
            </div>

            {analysis && <KeyLevelsPanel levels={analysis.levels} currentPrice={price} />}
          </div>

          {analysis && (
            <TradingChecklist
              setup={analysis}
              currentPrice={price}
              candles={candles.data ?? []}
            />
          )}

          {(quote.isError || candles.isError) && (
            <div className="rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-400">
              Failed to load market data. Check API keys in server/.env and retry.
            </div>
          )}
        </>
      )}
    </div>
  );
}
