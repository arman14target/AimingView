import { useCallback, useEffect, useRef, useState } from 'react';
import { marketDataProvider } from '../services/marketDataProvider';
import type { SearchResult, SelectedStock } from '../types';

interface StockSearchProps {
  onSelect: (stock: SelectedStock) => void;
}

export function StockSearch({ onSelect }: StockSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await marketDataProvider.search(query.trim());
        setResults(data);
        setIsOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = useCallback(
    (result: SearchResult) => {
      onSelect({
        symbol: result.symbol,
        name: result.name,
        isin: result.isin,
        eurSymbol: result.eurSymbol,
      });
      setQuery(`${result.symbol} — ${result.name}`);
      setIsOpen(false);
    },
    [onSelect]
  );

  return (
    <div ref={wrapperRef} className="relative w-full max-w-xl">
      <label htmlFor="stock-search" className="sr-only">
        Search stock
      </label>
      <input
        id="stock-search"
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length > 0 && setIsOpen(true)}
        placeholder="Search ticker or company (e.g. AAPL, SAP)"
        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-slate-100 placeholder-slate-500 outline-none ring-emerald-500/0 transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
        autoComplete="off"
      />
      {loading && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
          ...
        </span>
      )}
      {isOpen && results.length > 0 && (
        <ul className="absolute z-50 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-700 bg-slate-900 shadow-xl">
          {results.map((r) => (
            <li key={`${r.symbol}-${r.exchange ?? r.isin ?? ''}`}>
              <button
                type="button"
                onClick={() => handleSelect(r)}
                className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-slate-800"
              >
                <span>
                  <span className="font-semibold text-emerald-400">{r.symbol}</span>
                  <span className="ml-2 text-sm text-slate-400">{r.name}</span>
                </span>
                {r.exchange && (
                  <span className="text-xs text-slate-600">
                    {r.exchange}
                    {r.exchange === 'GETEX' || r.eurSymbol ? ' · EUR' : ''}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
