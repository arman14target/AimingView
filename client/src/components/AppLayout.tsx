import { Outlet, Link } from 'react-router-dom';
import { StockSearch } from '../components/StockSearch';
import { useNavigate } from 'react-router-dom';

export function AppLayout() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="block">
              <h1 className="text-xl font-bold tracking-tight">
                Aiming<span className="text-emerald-400">View</span>
              </h1>
              <p className="text-sm text-slate-500">Professional trading analysis</p>
            </Link>
            <nav className="hidden gap-4 text-sm sm:flex">
              <Link to="/" className="text-slate-400 transition hover:text-emerald-400">
                Top 300
              </Link>
              <Link to="/weekly-rankings" className="text-slate-400 transition hover:text-emerald-400">
                Weekly Rankings
              </Link>
              <Link to="/daily-mode" className="text-slate-400 transition hover:text-emerald-400">
                Daily Mode
              </Link>
            </nav>
          </div>
          <div className="w-full max-w-xs">
            <StockSearch
              onSelect={(stock) =>
                navigate(`/stock/${encodeURIComponent(stock.symbol)}`, {
                  state: {
                    name: stock.name,
                    isin: stock.isin,
                    eurSymbol: stock.eurSymbol,
                  },
                })
              }
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
