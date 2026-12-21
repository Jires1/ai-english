import { AppView } from "../types";

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onQuickStartCall: () => void;
}

const NAV_ITEMS: Array<{ view: AppView; label: string }> = [
  { view: "lobby", label: "Salon" },
  { view: "scenarios", label: "Parcours" },
  { view: "vocab", label: "Carnet" },
  { view: "history", label: "Historique" },
];

export function TopBar({ activeView, onNavigate, onQuickStartCall }: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/[0.07] bg-[#0B0F14]/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-8 px-6 lg:px-10">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate("lobby")}
          className="font-display text-xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-sm"
        >
          Parlo
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeView === item.view || (activeView === "report" && item.view === "history");
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onNavigate(item.view)}
                className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-sm ${
                  isActive
                    ? "text-white"
                    : "text-slate-400 hover:text-slate-100"
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-sky-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: One clear primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onQuickStartCall}
            className="px-4 py-2 text-sm font-medium text-[#06121C] bg-sky-400 hover:bg-sky-300 rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F14]"
          >
            Appeler maintenant
          </button>
        </div>
      </div>

      {/* Compact mobile nav row only below md breakpoint */}
      <nav
        aria-label="Navigation mobile"
        className="flex md:hidden items-center justify-around border-b border-white/[0.06] bg-[#0B0F14]/95 px-2 py-1.5 text-xs font-medium"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.view;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => onNavigate(item.view)}
              className={`px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 ${
                isActive ? "text-sky-300 bg-white/[0.05]" : "text-slate-400"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
