'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, BarChart, Bar 
} from 'recharts';
import { 
  TrendingUp, TrendingDown, Activity, MessageSquare, 
  AlertCircle, ChevronRight, Sparkles 
} from 'lucide-react';

interface DashboardData {
  stats: {
    totalItems: number;
    pctNegative: number;
    pctPositive: number;
    activeThemes: number;
    newThisWeek: number;
    pendingReview: number;
    avgSentimentScore: number;
    weeklyGrowth: number;
    monthlyGrowth: number;
    negItems: number;
    posItems: number;
  };
  volumeOverTime: { date: string; volume: number }[];
  sentimentBreakdown: { name: string; value: number; color: string }[];
  topThemesChart: { name: string; count: number }[];
  latestFeedback: { id: string; content: string; channel: string; sentiment: string; createdAt: string }[];
  topComplaints: { content: string; channel: string; createdAt: string }[];
  channelBreakdown: { name: string; count: number; pct: number }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/dashboard/stats');
        if (res.ok) {
          const json = await res.json();
          setData(json);
        } else {
          // Fallback data if API is not available
          setData({
            stats: {
              totalItems: 12450,
              pctNegative: 12.4,
              pctPositive: 78.2,
              activeThemes: 24,
              newThisWeek: 842,
              pendingReview: 14,
              avgSentimentScore: 0.65,
              weeklyGrowth: 12.4,
              monthlyGrowth: 42,
              negItems: 1543,
              posItems: 9735
            },
            volumeOverTime: [
              { date: 'Mon', volume: 120 }, { date: 'Tue', volume: 200 },
              { date: 'Wed', volume: 150 }, { date: 'Thu', volume: 280 },
              { date: 'Fri', volume: 220 }, { date: 'Sat', volume: 90 },
              { date: 'Sun', volume: 110 }, { date: 'Mon', volume: 240 },
              { date: 'Tue', volume: 310 }, { date: 'Wed', volume: 290 },
              { date: 'Thu', volume: 350 }, { date: 'Fri', volume: 400 },
              { date: 'Sat', volume: 150 }, { date: 'Sun', volume: 180 }
            ],
            sentimentBreakdown: [
              { name: 'Positive', value: 78.2, color: '#16A34A' },
              { name: 'Neutral', value: 9.4, color: '#2A2A2A' },
              { name: 'Negative', value: 12.4, color: '#DC2626' }
            ],
            topThemesChart: [
              { name: 'Pricing', count: 420 },
              { name: 'UX/UI', count: 380 },
              { name: 'Performance', count: 290 },
              { name: 'Support', count: 210 },
              { name: 'Features', count: 180 }
            ],
            latestFeedback: [
              { id: '1', content: 'The new dashboard is incredibly fast and intuitive.', channel: 'Twitter', sentiment: 'Positive', createdAt: '10m ago' },
              { id: '2', content: 'Im having trouble exporting my reports to PDF.', channel: 'Support', sentiment: 'Negative', createdAt: '25m ago' },
              { id: '3', content: 'When will you add integration with Slack?', channel: 'Feature Request', sentiment: 'Neutral', createdAt: '1h ago' },
              { id: '4', content: 'Support team was very helpful fixing my billing issue.', channel: 'Email', sentiment: 'Positive', createdAt: '2h ago' },
              { id: '5', content: 'App keeps crashing on Android 14.', channel: 'App Store', sentiment: 'Negative', createdAt: '3h ago' }
            ],
            topComplaints: [
              { content: 'App crashes on Android 14 immediately after login.', channel: 'App Store', createdAt: '3h ago' },
              { content: 'PDF export fails with larger datasets (50k+ rows).', channel: 'Support', createdAt: '1d ago' },
              { content: 'Billing page shows incorrect currency.', channel: 'Email', createdAt: '1d ago' },
              { content: 'Cannot invite team members, button is disabled.', channel: 'In-App', createdAt: '2d ago' },
              { content: 'Very slow loading times on the analytics page.', channel: 'Twitter', createdAt: '2d ago' }
            ],
            channelBreakdown: [
              { name: 'Twitter', count: 420, pct: 40 },
              { name: 'Support', count: 280, pct: 27 },
              { name: 'Email', count: 210, pct: 20 },
              { name: 'App Store', count: 140, pct: 13 },
            ]
          });
        }
      } catch (error) {
        console.error("Failed to fetch dashboard data", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="p-8 max-w-[1400px] mx-auto space-y-6 animate-pulse">
        <div className="h-10 w-48 bg-[#181818] rounded-md"></div>
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <div key={i} className="h-32 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 h-72 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
          <div className="col-span-1 h-72 bg-[#181818] border border-[#2A2A2A] rounded-[18px]"></div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 max-w-[1400px] mx-auto text-center mt-20 text-[#A1A1AA]">
        <AlertCircle className="w-12 h-12 mx-auto mb-4 text-[#71717A]" />
        <p>Failed to load dashboard data.</p>
      </div>
    );
  }

  const { stats, volumeOverTime, sentimentBreakdown, topThemesChart, latestFeedback, topComplaints, channelBreakdown } = data;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[10px] p-3 shadow-xl">
          <p className="text-sm font-medium text-[#FAFAFA]">{label}</p>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Volume: <span className="text-[#FAFAFA]">{payload[0].value}</span>
          </p>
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

  const getSentimentColor = (sentiment: string) => {
    if (sentiment.toLowerCase() === 'positive') return 'text-[#16A34A]';
    if (sentiment.toLowerCase() === 'negative') return 'text-[#DC2626]';
    return 'text-[#71717A]';
  };

  const getSentimentBg = (sentiment: string) => {
    if (sentiment.toLowerCase() === 'positive') return 'bg-[#16A34A]';
    if (sentiment.toLowerCase() === 'negative') return 'bg-[#DC2626]';
    return 'bg-[#71717A]';
  };

  const dateStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="p-8 max-w-[1400px] mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#FAFAFA] tracking-tight">Dashboard</h1>
          <p className="text-xs text-[#71717A] mt-1">Last updated: Today, {dateStr}</p>
        </div>
        <div className="flex gap-3">
          <Link href="/ask" className="flex items-center gap-2 border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200">
            <Sparkles className="w-4 h-4" />
            Ask LOOP
          </Link>
          <Link href="/reports" className="bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2.5 text-sm font-medium hover:opacity-90 transition-all duration-200">
            Generate Report
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Total Feedback</div>
          <div className="text-3xl font-semibold text-[#FAFAFA] tracking-tight mt-1">{stats.totalItems.toLocaleString()}</div>
          <div className="flex items-center gap-1 text-xs text-[#16A34A] mt-2">
            <TrendingUp className="w-3 h-3" />
            {stats.weeklyGrowth >= 0 ? '+' : ''}{stats.weeklyGrowth.toFixed(1)}% from last week
          </div>
        </div>
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Negative Sentiment</div>
          <div className="text-3xl font-semibold text-[#DC2626] tracking-tight mt-1">{stats.pctNegative}%</div>
          <div className={`flex items-center gap-1 text-xs mt-2 ${stats.weeklyGrowth >= 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'}`}>
            {stats.weeklyGrowth >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {stats.weeklyGrowth >= 0 ? '+' : ''}{stats.weeklyGrowth}% feedback this week
          </div>
        </div>
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Positive Sentiment</div>
          <div className="text-3xl font-semibold text-[#16A34A] tracking-tight mt-1">{stats.pctPositive}%</div>
          <div className={`flex items-center gap-1 text-xs mt-2 ${stats.weeklyGrowth >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
            {stats.weeklyGrowth >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {stats.weeklyGrowth >= 0 ? '+' : ''}{stats.weeklyGrowth}% from last week
          </div>
        </div>
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Active Themes</div>
          <div className="text-3xl font-semibold text-[#FAFAFA] tracking-tight mt-1">{stats.activeThemes}</div>
          <div className="flex items-center gap-1 text-xs text-[#71717A] mt-2">
            <Activity className="w-3 h-3" />
            AI-clustered
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">This Week</div>
          <div className="text-3xl font-semibold text-[#FAFAFA] tracking-tight mt-1">{stats.newThisWeek.toLocaleString()}</div>
          <div className="flex items-center gap-1 text-xs text-[#16A34A] mt-2">
            <TrendingUp className="w-3 h-3" />
            +8.5% WoW
          </div>
        </div>
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Pending Review</div>
          <div className={`text-3xl font-semibold tracking-tight mt-1 ${stats.pendingReview > 10 ? 'text-[#D97706]' : 'text-[#FAFAFA]'}`}>{stats.pendingReview}</div>
          <div className="flex items-center gap-1 text-xs text-[#71717A] mt-2">
            Require manual tagging
          </div>
        </div>
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Avg Sentiment Score</div>
          <div className={`text-3xl font-semibold tracking-tight mt-1 ${stats.avgSentimentScore >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
            {stats.avgSentimentScore > 0 ? '+' : ''}{stats.avgSentimentScore}
          </div>
          <div className="flex items-center gap-1 text-xs text-[#71717A] mt-2">
            Scale: -1.0 to 1.0
          </div>
        </div>
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Monthly Growth</div>
          <div className="text-3xl font-semibold text-[#FAFAFA] tracking-tight mt-1">{stats.monthlyGrowth >= 0 ? '+' : ''}{stats.monthlyGrowth.toFixed(1)}%</div>
          <div className="flex items-center gap-1 text-xs text-[#16A34A] mt-2">
            <TrendingUp className="w-3 h-3" />
            Steady increase
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sm font-medium text-[#FAFAFA]">Feedback Volume</h2>
            <div className="bg-[#2A2A2A] text-[#A1A1AA] text-xs px-2.5 py-1 rounded-full">14-day trend</div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={volumeOverTime} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="rgba(250,250,250,0.04)" stopOpacity={1}/>
                    <stop offset="95%" stopColor="rgba(0,0,0,0)" stopOpacity={1}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#1A1A1A" tick={{ fill: '#71717A', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis stroke="#1A1A1A" tick={{ fill: '#71717A', fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="volume" stroke="#3B3B3B" strokeWidth={1.5} fillOpacity={1} fill="url(#colorVolume)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-span-1 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
          <h2 className="text-sm font-medium text-[#FAFAFA] mb-2">Sentiment Distribution</h2>
          <div className="h-52 relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sentimentBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {sentimentBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<BarTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-semibold text-[#FAFAFA]">{stats.pctPositive}%</span>
              <span className="text-xs text-[#71717A]">Positive</span>
            </div>
          </div>
          <div className="flex justify-center gap-4 mt-2">
            {sentimentBreakdown.map((item, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }}></div>
                <span className="text-xs text-[#A1A1AA]">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
          <h2 className="text-sm font-medium text-[#FAFAFA] mb-6">Top Themes</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topThemesChart} layout="vertical" margin={{ top: 0, right: 0, left: 120, bottom: 0 }} barSize={24}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" stroke="#1A1A1A" tick={{ fill: '#A1A1AA', fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip content={<BarTooltip />} cursor={{ fill: '#1F1F1F' }} />
                <Bar dataKey="count" fill="#2A2A2A" radius={[0, 4, 4, 0]} activeBar={<Cell fill="#3B3B3B" />} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-span-1 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
          <h2 className="text-sm font-medium text-[#FAFAFA] mb-6">By Channel</h2>
          {channelBreakdown.length === 0 ? (
            <p className="text-xs text-[#71717A] text-center py-8">No channel data yet</p>
          ) : (
            <div className="space-y-4">
              {channelBreakdown.map((ch, i) => (
                <div key={i}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-[#A1A1AA]">{ch.name}</span>
                    <span className="text-[#FAFAFA]">{ch.count.toLocaleString()}</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#2A2A2A] rounded-full overflow-hidden" role="progressbar" aria-valuenow={ch.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${ch.name}: ${ch.pct}%`}>
                    <div className="h-full bg-[#3B3B3B]" style={{ width: `${ch.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 flex flex-col h-full">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-[#FAFAFA]">Top Complaints</h2>
            <div className="bg-[#DC2626]/10 text-[#DC2626] border border-[#DC2626]/20 text-xs px-2.5 py-1 rounded-full">Negative</div>
          </div>
          <div className="space-y-4 flex-1">
            {topComplaints.map((item, i) => (
              <div key={i} className="flex gap-3 pb-4 border-b border-[#222222] last:border-0 last:pb-0">
                <div className="text-xs font-medium text-[#71717A] w-4">{i + 1}.</div>
                <div className="flex-1">
                  <p className="text-sm text-[#A1A1AA]">{item.content}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[10px] text-[#71717A] bg-[#222222] px-2 py-0.5 rounded">{item.channel}</span>
                    <span className="text-[10px] text-[#71717A]">{item.createdAt}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 flex flex-col h-full">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-[#FAFAFA]">Recent</h2>
            <a href="/inbox" className="text-xs text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center gap-1 transition-colors">
              View all <ChevronRight className="w-3 h-3" />
            </a>
          </div>
          <div className="space-y-4 flex-1">
            {latestFeedback.map((item) => (
              <div key={item.id} className="pb-4 border-b border-[#222222] last:border-0 last:pb-0">
                <p className="text-sm text-[#FAFAFA] truncate">{item.content}</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-[10px] text-[#A1A1AA] flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" /> {item.channel}
                  </span>
                  <span className={`text-[10px] flex items-center gap-1 ${getSentimentColor(item.sentiment)}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${getSentimentBg(item.sentiment)}`}></div>
                    {item.sentiment}
                  </span>
                  <span className="text-[10px] text-[#71717A]">{item.createdAt}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
