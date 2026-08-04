'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  BarChart, Bar, Cell
} from 'recharts';
import { 
  RefreshCw, Download, MessageSquare, TrendingUp, TrendingDown, 
  Users, Tag, Star, Activity, HelpCircle, Flame, ShieldAlert,
  Building, CheckCircle2, AlertTriangle, Layers, Search, Printer,
  FileText, ArrowLeft, ArrowRight, Filter
} from 'lucide-react';

interface FeedbackItem {
  id: string;
  content: string;
  sentiment: 'POS' | 'NEG' | 'NEU';
  sentimentScore: number;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  company?: string;
  country?: string;
  channel: string;
  createdAt: string;
}

interface AnalyticsData {
  stats: { 
    total: number; 
    pos: number; 
    neg: number; 
    neu: number; 
    pctPos: number; 
    pctNeg: number; 
    pctNeu: number;
    avgSentimentScore: number;
    avgPriority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    activeThemes: number;
    workspaceMembers: number;
    weeklyGrowth: number;
    monthlyGrowth: number;
  };
  sentimentTrend: { date: string, positive: number, neutral: number, negative: number }[];
  channelBreakdown: { name: string, count: number }[];
  scoreDistribution: { range: string, count: number }[];
  themeVelocity: { name: string, count: number, growth: string, trend: 'GROWING' | 'STABLE' | 'DECLINING', isSpike: boolean }[];
  geography: { country: string, count: number, pct: number }[];
  companyAnalytics: { name: string, count: number, pct: number }[];
  priorityAnalytics: { name: string, count: number, pct: number }[];
  featureAreaAnalytics: { name: string, count: number, pct: number }[];
  topComplaints: FeedbackItem[];
  topPositive: FeedbackItem[];
  feedbacksList: FeedbackItem[];
  feedbacksCount: number;
  page: number;
  limit: number;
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

  // Interactive filters
  const [search, setSearch] = useState('');
  const [channel, setChannel] = useState('');
  const [sentiment, setSentiment] = useState('');
  const [priority, setPriority] = useState('');
  const [country, setCountry] = useState('');
  const [company, setCompany] = useState('');
  const [featureArea, setFeatureArea] = useState('');
  const [page, setPage] = useState(1);
  const limit = 10;

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const queryParams = new URLSearchParams({
        range: dateRange,
        search,
        channel,
        sentiment,
        priority,
        country,
        company,
        featureArea,
        page: String(page),
        limit: String(limit),
      });
      const res = await fetch(`/api/analytics?${queryParams.toString()}`);
      if (!res.ok) throw new Error('API Error');
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
      setData(null);
      setError('Failed to load analytics data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [dateRange, search, channel, sentiment, priority, country, company, featureArea, page]);

  const handleExportCSV = () => {
    const queryParams = new URLSearchParams({
      range: dateRange,
      search,
      channel,
      sentiment,
      priority,
      country,
      company,
      featureArea,
    });
    const url = `/api/analytics/export?${queryParams.toString()}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics_report_${dateRange}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Reset page when filters change
  const handleFilterChange = (setter: (val: string) => void, val: string) => {
    setter(val);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setChannel('');
    setSentiment('');
    setPriority('');
    setCountry('');
    setCompany('');
    setFeatureArea('');
    setPage(1);
  };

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

  const totalPages = data ? Math.ceil(data.feedbacksCount / limit) : 1;

  return (
    <div className="p-8 max-w-[1400px] mx-auto space-y-6 print:p-0 print:max-w-full">
      {/* Title & Actions Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold text-[#FAFAFA] tracking-tight">Interactive Analytics Report</h1>
          <p className="text-xs text-[#71717A] mt-1">
            Multi-parameter search, granular filtering, and server-side paginated drill-down
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handlePrintPDF}
            className="flex items-center gap-2 border border-[#2A2A2A] text-[#A1A1AA] text-xs px-3.5 py-1.5 rounded-[8px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200"
          >
            <Printer className="w-3.5 h-3.5" />
            Print PDF Report
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 border border-[#2A2A2A] text-[#A1A1AA] text-xs px-3.5 py-1.5 rounded-[8px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200"
          >
            <Download className="w-3.5 h-3.5" />
            Export Filtered CSV
          </button>
          <div className="flex bg-[#111111] border border-[#2A2A2A] rounded-[10px] p-1">
            {['7D', '30D', '90D', 'ALL'].map((range) => (
              <button
                key={range}
                onClick={() => handleFilterChange(setDateRange, range)}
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

      {/* Advanced Interactive Filters Panel */}
      <div className="bg-[#131313] border border-[#2A2A2A] rounded-[14px] p-4 space-y-3 print:hidden">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-1">
          <Filter className="w-3.5 h-3.5" /> Filter Controls
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {/* Search bar */}
          <div className="relative col-span-1 sm:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#71717A]" />
            <input
              type="text"
              placeholder="Search comments..."
              value={search}
              onChange={e => handleFilterChange(setSearch, e.target.value)}
              className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[8px] pl-9 pr-3 py-2 text-xs text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none placeholder:text-[#71717A] transition-colors"
            />
          </div>

          {/* Channel dropdown */}
          <select 
            value={channel} 
            onChange={e => handleFilterChange(setChannel, e.target.value)} 
            className="bg-[#111111] border border-[#2A2A2A] rounded-[8px] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none transition-colors"
          >
            <option value="">All Channels</option>
            <option value="Slack">Slack</option>
            <option value="Email">Email</option>
            <option value="Intercom">Intercom</option>
            <option value="Zendesk">Zendesk</option>
            <option value="HubSpot">HubSpot</option>
            <option value="Support ticket">Support Ticket</option>
          </select>

          {/* Sentiment dropdown */}
          <select 
            value={sentiment} 
            onChange={e => handleFilterChange(setSentiment, e.target.value)} 
            className="bg-[#111111] border border-[#2A2A2A] rounded-[8px] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none transition-colors"
          >
            <option value="">All Sentiment</option>
            <option value="POS">Positive</option>
            <option value="NEG">Negative</option>
            <option value="NEU">Neutral</option>
          </select>

          {/* Priority dropdown */}
          <select 
            value={priority} 
            onChange={e => handleFilterChange(setPriority, e.target.value)} 
            className="bg-[#111111] border border-[#2A2A2A] rounded-[8px] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none transition-colors"
          >
            <option value="">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          {/* Country filter */}
          <input
            type="text"
            placeholder="Country..."
            value={country}
            onChange={e => handleFilterChange(setCountry, e.target.value)}
            className="bg-[#111111] border border-[#2A2A2A] rounded-[8px] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none placeholder:text-[#71717A] transition-colors"
          />

          {/* Company filter */}
          <input
            type="text"
            placeholder="Company..."
            value={company}
            onChange={e => handleFilterChange(setCompany, e.target.value)}
            className="bg-[#111111] border border-[#2A2A2A] rounded-[8px] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none placeholder:text-[#71717A] transition-colors"
          />
        </div>

        {(search || channel || sentiment || priority || country || company || featureArea) && (
          <div className="flex justify-end pt-1">
            <button
              onClick={clearFilters}
              className="text-[11px] text-[#71717A] hover:text-[#FAFAFA] transition-colors font-medium"
            >
              Clear all active filters
            </button>
          </div>
        )}
      </div>

      {loading && !data ? (
        <div className="space-y-6 animate-pulse">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-24 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
            ))}
          </div>
          <div className="h-80 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center h-96 bg-[#181818] border border-[#2A2A2A] rounded-[18px]">
          <p className="text-[#DC2626] text-sm mb-4">{error}</p>
          <button onClick={fetchData} className="flex items-center gap-2 px-4 py-2 bg-[#2A2A2A] hover:bg-[#3B3B3B] text-[#FAFAFA] rounded-md transition-colors text-sm">
            <RefreshCw size={16} /> Retry
          </button>
        </div>
      ) : !data || data.stats.total === 0 ? (
        <div className="flex flex-col items-center justify-center h-96 bg-[#181818] border border-[#2A2A2A] rounded-[18px]">
          <p className="text-[#A1A1AA] mb-4">No matching feedback analytics records found</p>
          <button onClick={clearFilters} className="flex items-center gap-2 px-4 py-2 bg-[#2A2A2A] hover:bg-[#3B3B3B] text-[#FAFAFA] rounded-md transition-colors text-sm">
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {/* Top 8 Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
              <h3 className="text-xs font-medium text-[#71717A] uppercase tracking-wider">Total Feedback</h3>
              <p className="text-2xl font-semibold text-[#FAFAFA] mt-2">{data.stats.total}</p>
              <span className={`text-[10px] font-semibold flex items-center gap-0.5 mt-1.5 ${data.stats.weeklyGrowth >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                {data.stats.weeklyGrowth >= 0 ? `↑ +${data.stats.weeklyGrowth}%` : `↓ ${data.stats.weeklyGrowth}%`} this week
              </span>
            </div>
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
              <h3 className="text-xs font-medium text-[#71717A] uppercase tracking-wider">Positive Sentiment</h3>
              <p className="text-2xl font-semibold text-[#16A34A] mt-2">{data.stats.pctPos}%</p>
              <span className="text-[10px] text-[#71717A] block mt-1.5">
                Neutral: {data.stats.pctNeu}%
              </span>
            </div>
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
              <h3 className="text-xs font-medium text-[#71717A] uppercase tracking-wider">Negative Sentiment</h3>
              <p className="text-2xl font-semibold text-[#DC2626] mt-2">{data.stats.pctNeg}%</p>
              <span className="text-[10px] text-[#71717A] block mt-1.5">
                Growth: {data.stats.monthlyGrowth >= 0 ? `+${data.stats.monthlyGrowth}%` : `${data.stats.monthlyGrowth}%`} this month
              </span>
            </div>
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
              <h3 className="text-xs font-medium text-[#71717A] uppercase tracking-wider">Avg Sentiment Score</h3>
              <p className={`text-2xl font-semibold mt-2 ${data.stats.avgSentimentScore > 0.1 ? 'text-[#16A34A]' : data.stats.avgSentimentScore < -0.1 ? 'text-[#DC2626]' : 'text-[#71717A]'}`}>
                {data.stats.avgSentimentScore > 0 ? '+' : ''}{data.stats.avgSentimentScore.toFixed(2)}
              </p>
              <span className="text-[10px] text-[#71717A] block mt-1.5">Scale: -1.0 to +1.0</span>
            </div>

            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
              <h3 className="text-xs font-medium text-[#71717A] uppercase tracking-wider">Avg Priority</h3>
              <p className="text-2xl font-semibold text-[#FAFAFA] mt-2">{data.stats.avgPriority}</p>
              <span className="text-[10px] text-[#71717A] block mt-1.5">Weighted priority</span>
            </div>
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
              <h3 className="text-xs font-medium text-[#71717A] uppercase tracking-wider">Active Themes</h3>
              <p className="text-2xl font-semibold text-[#FAFAFA] mt-2">{data.stats.activeThemes}</p>
              <span className="text-[10px] text-[#71717A] block mt-1.5">Workspace themes</span>
            </div>
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
              <h3 className="text-xs font-medium text-[#71717A] uppercase tracking-wider">Workspace Members</h3>
              <p className="text-2xl font-semibold text-[#FAFAFA] mt-2">{data.stats.workspaceMembers}</p>
              <span className="text-[10px] text-[#71717A] block mt-1.5">Registered seats</span>
            </div>
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
              <h3 className="text-xs font-medium text-[#71717A] uppercase tracking-wider">Active Spikes</h3>
              <p className="text-2xl font-semibold text-[#D97706] mt-2">
                {data.themeVelocity.filter(t => t.isSpike).length} items
              </p>
              <span className="text-[10px] text-[#71717A] block mt-1.5">Themes growing ≥50%</span>
            </div>
          </div>

          {/* Charts Row 1: Trend & Channels */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 h-80">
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

            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 h-80">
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

          {/* Charts Row 2: Distribution & Velocity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 h-80">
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

            <div className="lg:col-span-2 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 h-80 overflow-y-auto">
              <h2 className="text-sm font-medium text-[#FAFAFA] mb-4">Theme Distribution & Velocity</h2>
              <div className="space-y-4">
                {data.themeVelocity.length === 0 ? (
                  <p className="text-xs text-[#71717A] text-center py-16">No theme distribution analyzed.</p>
                ) : (
                  data.themeVelocity.map((item, i) => (
                    <div key={i} className="flex items-center justify-between border-b border-[#222222] pb-3 last:border-0 last:pb-0">
                      <div>
                        <div className="text-sm text-[#FAFAFA] font-medium flex items-center gap-1.5">
                          {item.name}
                          {item.isSpike && (
                            <span className="flex items-center gap-0.5 bg-[#D97706]/10 border border-[#D97706]/20 text-[#D97706] text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">
                              <Flame className="w-2.5 h-2.5" /> Spike
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#71717A] mt-0.5">{item.count} mentions</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${
                          item.trend === 'GROWING' 
                            ? 'text-[#16A34A] border-[#16A34A]/20 bg-[#16A34A]/10' 
                            : item.trend === 'DECLINING' 
                            ? 'text-[#DC2626] border-[#DC2626]/20 bg-[#DC2626]/10' 
                            : 'text-[#71717A] border-[#2A2A2A]'
                        }`}>
                          {item.trend}
                        </span>
                        <div className={`text-xs font-semibold px-2 py-1 rounded-md min-w-[50px] text-center ${
                          item.growth.startsWith('-') ? 'bg-[#DC2626]/10 text-[#DC2626]' : 'bg-[#16A34A]/10 text-[#16A34A]'
                        }`}>
                          {item.growth}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Advanced Analytics Panel: Company, Priority, Feature Areas */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Feature Area Analytics */}
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 h-80 overflow-y-auto">
              <h2 className="text-sm font-medium text-[#FAFAFA] mb-4 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#71717A]" /> Feature Area Distribution
              </h2>
              <div className="space-y-3">
                {data.featureAreaAnalytics.length === 0 ? (
                  <p className="text-xs text-[#71717A] text-center py-16">No feature areas analyzed.</p>
                ) : (
                  data.featureAreaAnalytics.map((item, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-[#FAFAFA]">{item.name}</span>
                        <span className="text-[#71717A]">{item.count} ({item.pct}%)</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#222222] rounded-full overflow-hidden">
                        <div className="h-full bg-[#FAFAFA]" style={{ width: `${item.pct}%` }} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Priority Analytics */}
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 h-80 overflow-y-auto">
              <h2 className="text-sm font-medium text-[#FAFAFA] mb-4 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-[#71717A]" /> Priority Breakdown
              </h2>
              <div className="space-y-3">
                {data.priorityAnalytics.length === 0 ? (
                  <p className="text-xs text-[#71717A] text-center py-16">No priorities classified.</p>
                ) : (
                  data.priorityAnalytics.map((item, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-[#FAFAFA]">{item.name}</span>
                        <span className="text-[#71717A]">{item.count} ({item.pct}%)</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#222222] rounded-full overflow-hidden">
                        <div className={`h-full ${
                          item.name === 'CRITICAL' ? 'bg-[#DC2626]' : item.name === 'HIGH' ? 'bg-[#D97706]' : 'bg-[#71717A]'
                        }`} style={{ width: `${item.pct}%` }} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Company Analytics */}
            <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 h-80 overflow-y-auto">
              <h2 className="text-sm font-medium text-[#FAFAFA] mb-4 flex items-center gap-1.5">
                <Building className="w-4 h-4 text-[#71717A]" /> Top Corporate Accounts
              </h2>
              <div className="space-y-3">
                {data.companyAnalytics.length === 0 ? (
                  <p className="text-xs text-[#71717A] text-center py-16">No corporate feedback found.</p>
                ) : (
                  data.companyAnalytics.map((item, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-[#FAFAFA] truncate max-w-[200px]">{item.name}</span>
                        <span className="text-[#71717A]">{item.count} ({item.pct}%)</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#222222] rounded-full overflow-hidden">
                        <div className="h-full bg-[#3B3B3B]" style={{ width: `${item.pct}%` }} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Drill-down Paginated Feedbacks Section */}
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-medium text-[#FAFAFA] flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#71717A]" /> Supporting Evidence Feed
              </h2>
              <span className="text-xs text-[#71717A]">
                Showing {data.feedbacksList.length} of {data.feedbacksCount} items
              </span>
            </div>
            
            <div className="divide-y divide-[#222222] mb-4">
              {data.feedbacksList.length === 0 ? (
                <p className="text-xs text-[#71717A] text-center py-12">No supporting feedback items found.</p>
              ) : (
                data.feedbacksList.map(item => (
                  <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-xs text-[#FAFAFA] leading-relaxed">{item.content}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5">
                      <span className="text-[10px] text-[#71717A] bg-[#222222] px-2 py-0.5 rounded">{item.channel}</span>
                      {item.company && <span className="text-[10px] text-[#71717A]">Company: {item.company}</span>}
                      {item.country && <span className="text-[10px] text-[#71717A]">Country: {item.country}</span>}
                      <span className="text-[10px] text-[#71717A] border border-[#2A2A2A] px-1.5 py-0.5 rounded font-mono uppercase">
                        {item.priority}
                      </span>
                      <span className={`text-[10px] ${
                        item.sentiment === 'POS' ? 'text-[#16A34A]' : item.sentiment === 'NEG' ? 'text-[#DC2626]' : 'text-[#71717A]'
                      }`}>
                        {item.sentiment} ({item.sentimentScore > 0 ? '+' : ''}{item.sentimentScore.toFixed(2)})
                      </span>
                      <span className="text-[10px] text-[#71717A] ml-auto">{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Server-side Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-3 border-t border-[#222222]">
                <button
                  disabled={page === 1 || loading}
                  onClick={() => setPage(p => Math.max(p - 1, 1))}
                  className="flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA] disabled:opacity-40 transition-opacity font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Previous
                </button>
                <span className="text-xs text-[#71717A]">
                  Page {page} of {totalPages}
                </span>
                <button
                  disabled={page === totalPages || loading}
                  onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                  className="flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA] disabled:opacity-40 transition-opacity font-medium"
                >
                  Next <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
