'use client';

import React, { useEffect, useState } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  BarChart, Bar, Cell
} from 'recharts';
import { RefreshCw, Download } from 'lucide-react';

interface AnalyticsData {
  stats: { total: number, pos: number, neg: number, neu: number, pctPos: number, pctNeg: number, pctNeu: number };
  sentimentTrend: { date: string, positive: number, neutral: number, negative: number }[];
  channelBreakdown: { name: string, count: number }[];
  scoreDistribution: { range: string, count: number }[];
  themeVelocity: { name: string, count: number, growth: string }[];
  geography: { country: string, count: number, pct: number }[];
}

const getFlagEmoji = (countryName: string) => {
  const map: Record<string, string> = {
    'United States': '🇺🇸',
    'United Kingdom': '🇬🇧',
    'Germany': '🇩🇪',
    'Australia': '🇦🇺',
    'Canada': '🇨🇦',
    'France': '🇫🇷',
    'India': '🇮🇳',
    'Japan': '🇯🇵',
  };
  return map[countryName] || '🏳️';
};

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30D');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/analytics?range=${dateRange}`);
      if (!res.ok) throw new Error('API Error');
      const json = await res.json();
      if (json.stats?.total === 0) {
        setData(null);
      } else {
        setData(json);
      }
    } catch (e) {
      console.error(e);
      setData(null);
      setError('Failed to load analytics data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    const url = `/api/analytics/export?range=${dateRange}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics_${dateRange}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  useEffect(() => {
    fetchData();
  }, [dateRange]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[10px] p-3 shadow-xl">
          <p className="text-sm font-medium text-[#FAFAFA] mb-2">{label}</p>
          {payload.map((p: any, i: number) => (
            <div key={i} className="flex items-center justify-between gap-4 text-xs mt-1">
              <span className="text-[#A1A1AA] capitalize" style={{ color: p.color }}>{p.name}:</span>
              <span className="text-[#FAFAFA] font-medium">{p.value}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const BarTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[10px] p-3 shadow-xl">
          <p className="text-sm font-medium text-[#FAFAFA]">{label}</p>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Count: <span className="text-[#FAFAFA]">{payload[0].value}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="p-8 max-w-[1400px] mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[#FAFAFA] tracking-tight">Analytics</h1>
      <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 border border-[#2A2A2A] text-[#A1A1AA] text-xs px-3.5 py-1.5 rounded-[8px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <div className="flex bg-[#111111] border border-[#2A2A2A] rounded-[10px] p-1">
            {['7D', '30D', '90D', 'ALL'].map((range) => (
              <button
                key={range}
                onClick={() => setDateRange(range)}
                className={`text-xs rounded-[8px] px-4 py-1.5 font-medium transition-all duration-200 ${
                  dateRange === range 
                    ? 'bg-[#FAFAFA] text-[#0A0A0A]' 
                    : 'text-[#71717A] hover:text-[#FAFAFA]'
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6 animate-pulse">
           <div className="grid grid-cols-4 gap-4">
             <div className="h-28 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
             <div className="h-28 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
             <div className="h-28 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
             <div className="h-28 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
           </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 h-72 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
            <div className="col-span-1 h-72 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-1 h-72 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
            <div className="col-span-2 h-72 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
          </div>
          <div className="h-72 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center h-96 bg-[#181818] border border-[#2A2A2A] rounded-[18px]">
          <p className="text-[#DC2626] text-sm mb-4">{error}</p>
          <button onClick={fetchData} className="flex items-center gap-2 px-4 py-2 bg-[#2A2A2A] hover:bg-[#3B3B3B] text-[#FAFAFA] rounded-md transition-colors text-sm">
            <RefreshCw size={16} /> Retry
          </button>
        </div>
      ) : !data ? (
        <div className="flex flex-col items-center justify-center h-96 bg-[#181818] border border-[#2A2A2A] rounded-[18px]">
          <p className="text-[#A1A1AA] mb-4">No analytics data for this period</p>
          <button onClick={fetchData} className="flex items-center gap-2 px-4 py-2 bg-[#2A2A2A] hover:bg-[#3B3B3B] text-[#FAFAFA] rounded-md transition-colors text-sm">
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
              <h3 className="text-sm text-[#A1A1AA]">Total Feedback</h3>
              <p className="text-2xl font-semibold text-[#FAFAFA] mt-2">{data.stats.total}</p>
            </div>
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
              <h3 className="text-sm text-[#A1A1AA]">Positive Sentiment %</h3>
              <p className="text-2xl font-semibold text-[#16A34A] mt-2">{data.stats.pctPos}%</p>
            </div>
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
              <h3 className="text-sm text-[#A1A1AA]">Negative Sentiment %</h3>
              <p className="text-2xl font-semibold text-[#DC2626] mt-2">{data.stats.pctNeg}%</p>
            </div>
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
              <h3 className="text-sm text-[#A1A1AA]">Neutral %</h3>
              <p className="text-2xl font-semibold text-[#71717A] mt-2">{data.stats.pctNeu}%</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 h-80">
              <h2 className="text-sm font-medium text-[#FAFAFA] mb-6">Sentiment Trend</h2>
              <ResponsiveContainer width="100%" height="90%">
                <AreaChart data={data.sentimentTrend} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="date" stroke="#1A1A1A" tick={{ fill: '#71717A', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis hide />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="positive" stackId="1" stroke="#16A34A" strokeWidth={1.5} fill="#16A34A" fillOpacity={0.4} />
                  <Area type="monotone" dataKey="neutral" stackId="1" stroke="#2A2A2A" strokeWidth={1.5} fill="#2A2A2A" fillOpacity={0.4} />
                  <Area type="monotone" dataKey="negative" stackId="1" stroke="#DC2626" strokeWidth={1.5} fill="#DC2626" fillOpacity={0.4} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="col-span-1 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 h-80">
              <h2 className="text-sm font-medium text-[#FAFAFA] mb-6">Channel Breakdown</h2>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={data.channelBreakdown} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" stroke="#1A1A1A" tick={{ fill: '#71717A', fontSize: 11 }} tickLine={false} axisLine={false} width={80} />
                  <Tooltip content={<BarTooltip />} cursor={{ fill: '#1F1F1F' }} />
                  <Bar dataKey="count" fill="#2A2A2A" radius={[0, 4, 4, 0]} activeBar={<Cell fill="#3B3B3B" />} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-1 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 h-80">
              <h2 className="text-sm font-medium text-[#FAFAFA] mb-6">Score Distribution</h2>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={data.scoreDistribution} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="range" stroke="#1A1A1A" tick={{ fill: '#71717A', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis stroke="#1A1A1A" tick={{ fill: '#71717A', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip content={<BarTooltip />} cursor={{ fill: '#1F1F1F' }} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {data.scoreDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index < 2 ? '#DC2626' : index > 2 ? '#16A34A' : '#2A2A2A'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="col-span-2 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 h-80 overflow-y-auto">
              <h2 className="text-sm font-medium text-[#FAFAFA] mb-4">Theme Velocity</h2>
              <div className="space-y-4">
                {data.themeVelocity.map((item, i) => (
                  <div key={i} className="flex items-center justify-between border-b border-[#222222] pb-3 last:border-0 last:pb-0">
                    <div>
                      <div className="text-sm text-[#FAFAFA]">{item.name}</div>
                      <div className="text-xs text-[#71717A] mt-0.5">{item.count} mentions</div>
                    </div>
                    <div className={`text-xs font-medium px-2 py-1 rounded-md ${
                      item.growth.startsWith('-') ? 'bg-[#DC2626]/10 text-[#DC2626]' : 'bg-[#16A34A]/10 text-[#16A34A]'
                    }`}>
                      {item.growth}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
            <h2 className="text-sm font-medium text-[#FAFAFA] mb-4">Geographic Distribution</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#2A2A2A]">
                    <th className="text-[11px] text-[#71717A] uppercase tracking-widest font-medium pb-2 w-1/2">Country</th>
                    <th className="text-[11px] text-[#71717A] uppercase tracking-widest font-medium pb-2 text-right">Volume</th>
                    <th className="text-[11px] text-[#71717A] uppercase tracking-widest font-medium pb-2 text-right">% of Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.geography.slice(0, 8).map((g, i) => (
                    <tr key={i} className="border-b border-[#222222] last:border-0 hover:bg-[#1F1F1F] transition-colors">
                      <td className="py-3 text-sm text-[#FAFAFA] font-medium px-2">
                        <span className="mr-2 text-base">{getFlagEmoji(g.country)}</span>
                        {g.country}
                      </td>
                      <td className="py-3 text-sm text-[#FAFAFA] px-2 text-right">{g.count.toLocaleString()}</td>
                      <td className="py-3 px-2 text-right text-sm text-[#A1A1AA]">
                        {g.pct}%
                      </td>
                    </tr>
                  ))}
                  {data.geography.length === 0 && (
                     <tr>
                        <td colSpan={3} className="py-8 text-center text-sm text-[#A1A1AA]">No geographic data available</td>
                     </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
