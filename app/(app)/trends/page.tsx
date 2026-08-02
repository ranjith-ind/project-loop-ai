'use client';

import { useState, useEffect } from 'react';

export default function TrendsPage() {
  const [themes, setThemes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTheme, setSelectedTheme] = useState<any>(null);

  useEffect(() => {
    fetch('/api/themes')
      .then(res => res.json())
      .then(data => {
        setThemes(data.themes || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-[1440px] mx-auto w-full">
      {/* Header with Orbital Accent */}
      <div className="relative flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-2 border-b border-outline-variant">
        <div className="loop-orbital-wrap" style={{ top: '-40px', left: '-50px', width: '380px', height: '220px', opacity: 0.05 }}>
          <svg viewBox="0 0 380 220" width="380" height="220" xmlns="http://www.w3.org/2000/svg" fill="none">
            <ellipse cx="190" cy="110" rx="180" ry="100" stroke="#50d8e9" strokeWidth="0.7" className="loop-spin-slow" />
            <ellipse cx="190" cy="110" rx="130" ry="68" stroke="#bec2ff" strokeWidth="0.5" className="loop-spin-counter" />
          </svg>
        </div>

        <div>
          <h1 className="font-heading text-3xl font-bold text-on-surface">Theme Clusters & Trends</h1>
          <p className="text-sm text-on-surface-variant">Auto-clustered themes with spike detection & drill-down investigation</p>
        </div>
      </div>

      {/* Grid of Theme Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-3 py-12 text-center text-on-surface-variant font-mono animate-pulse">
            Loading theme clusters & spike analytics...
          </div>
        ) : themes.length === 0 ? (
          <div className="col-span-3 py-12 text-center text-on-surface-variant font-mono">
            No themes clustered yet. Add feedback items in the Inbox to start clustering!
          </div>
        ) : (
          themes.map(t => (
            <div
              key={t.id}
              onClick={() => setSelectedTheme(t)}
              className="bg-[#101112] border border-[#1B1C1E] rounded-lg p-5 flex flex-col justify-between hover:border-secondary/60 transition-all cursor-pointer group shadow-lg relative overflow-hidden"
            >
              {/* Card top header */}
              <div>
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.color }}></span>
                    <h3 className="font-heading text-lg font-bold text-on-surface group-hover:text-secondary transition-colors">
                      {t.name}
                    </h3>
                  </div>

                  {t.isSpiking && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-error/20 text-error border border-error/40 animate-pulse flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">trending_up</span>
                      SPIKING (+{t.growthPercent}%)
                    </span>
                  )}
                </div>

                <p className="text-xs text-on-surface-variant line-clamp-2 mb-4">{t.description}</p>
              </div>

              {/* Card bottom stats */}
              <div className="pt-3 border-t border-[#1B1C1E] flex justify-between items-center text-xs font-mono">
                <div className="text-on-surface font-semibold">{t.totalCount} Feedback Items</div>
                <div className="text-secondary flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Explore Cluster
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Theme Drill-down Drawer/Modal */}
      {selectedTheme && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-xl bg-[#101112] border-l border-[#232426] h-full p-6 flex flex-col space-y-4 overflow-y-auto">
            <div className="flex justify-between items-start border-b border-[#1B1C1E] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: selectedTheme.color }}></span>
                  <h2 className="font-heading text-xl font-bold text-on-surface">{selectedTheme.name}</h2>
                </div>
                <p className="text-xs text-on-surface-variant mt-1">{selectedTheme.description}</p>
              </div>
              <button onClick={() => setSelectedTheme(null)} className="text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex gap-4 p-3 bg-[#151617] rounded border border-[#1B1C1E] text-xs font-mono">
              <div>
                <span className="text-on-surface-variant block">Total Ingested:</span>
                <span className="text-sm font-bold text-on-surface">{selectedTheme.totalCount}</span>
              </div>
              <div>
                <span className="text-on-surface-variant block">Recent (7d):</span>
                <span className="text-sm font-bold text-secondary">{selectedTheme.recentCount}</span>
              </div>
              <div>
                <span className="text-on-surface-variant block">Spike Status:</span>
                <span className={`text-sm font-bold ${selectedTheme.isSpiking ? 'text-error' : 'text-primary'}`}>
                  {selectedTheme.isSpiking ? 'Spiking' : 'Stable'}
                </span>
              </div>
            </div>

            <h3 className="font-heading text-sm font-semibold text-on-surface uppercase tracking-wider">
              Clustered Feedback Items
            </h3>

            <div className="space-y-3 flex-1 overflow-y-auto">
              <a
                href={`/inbox?theme=${encodeURIComponent(selectedTheme.name)}`}
                className="block w-full text-center py-2 bg-surface-container-high border border-outline-variant rounded text-xs font-mono text-secondary hover:underline"
              >
                View all {selectedTheme.totalCount} items in Feedback Inbox →
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
