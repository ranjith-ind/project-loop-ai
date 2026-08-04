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
    reportsCount: number;
    usersCount: number;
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
          console.error("Dashboard stats API returned status:", res.status);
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

      {/* Top 6 Primary Metric Cards */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-4">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Total Feedback</div>
          <div className="text-2xl font-semibold text-[#FAFAFA] tracking-tight mt-1">{stats.totalItems.toLocaleString()}</div>
          <div className="flex items-center gap-1 text-[11px] text-[#16A34A] mt-1.5">
            <TrendingUp className="w-3 h-3" />
            {stats.weeklyGrowth >= 0 ? '+' : ''}{stats.weeklyGrowth.toFixed(1)}% WoW
          </div>
        </div>

        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-4">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Positive Feedback</div>
          <div className="text-2xl font-semibold text-[#16A34A] tracking-tight mt-1">{stats.posItems.toLocaleString()}</div>
          <div className="text-[11px] text-[#71717A] mt-1.5">{stats.pctPositive}% of total</div>
        </div>

        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-4">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Negative Feedback</div>
          <div className="text-2xl font-semibold text-[#DC2626] tracking-tight mt-1">{stats.negItems.toLocaleString()}</div>
          <div className="text-[11px] text-[#71717A] mt-1.5">{stats.pctNegative}% of total</div>
        </div>

        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-4">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Active Themes</div>
          <div className="text-2xl font-semibold text-[#FAFAFA] tracking-tight mt-1">{stats.activeThemes}</div>
          <div className="flex items-center gap-1 text-[11px] text-[#71717A] mt-1.5">
            <Activity className="w-3 h-3" /> AI Clustered
          </div>
        </div>

        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-4">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Reports Generated</div>
          <div className="text-2xl font-semibold text-[#FAFAFA] tracking-tight mt-1">{stats.reportsCount ?? 0}</div>
          <div className="text-[11px] text-[#71717A] mt-1.5">VoC Digests</div>
        </div>

        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-4">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Workspace Members</div>
          <div className="text-2xl font-semibold text-[#FAFAFA] tracking-tight mt-1">{stats.usersCount ?? 1}</div>
          <div className="text-[11px] text-[#71717A] mt-1.5">Active users</div>
        </div>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-4">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">This Week</div>
          <div className="text-2xl font-semibold text-[#FAFAFA] tracking-tight mt-1">{stats.newThisWeek.toLocaleString()}</div>
          <div className="text-[11px] text-[#71717A] mt-1">New items</div>
        </div>
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-4">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Pending Review</div>
          <div className={`text-2xl font-semibold tracking-tight mt-1 ${stats.pendingReview > 10 ? 'text-[#D97706]' : 'text-[#FAFAFA]'}`}>{stats.pendingReview}</div>
          <div className="text-[11px] text-[#71717A] mt-1">Action required</div>
        </div>
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-4">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Avg Sentiment Score</div>
          <div className={`text-2xl font-semibold tracking-tight mt-1 ${stats.avgSentimentScore >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
            {stats.avgSentimentScore > 0 ? '+' : ''}{stats.avgSentimentScore}
          </div>
          <div className="text-[11px] text-[#71717A] mt-1">Scale -1.0 to 1.0</div>
        </div>
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-4">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Monthly Growth</div>
          <div className="text-2xl font-semibold text-[#FAFAFA] tracking-tight mt-1">{stats.monthlyGrowth >= 0 ? '+' : ''}{stats.monthlyGrowth.toFixed(1)}%</div>
          <div className="text-[11px] text-[#71717A] mt-1">MoM Volume</div>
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
          {topThemesChart.length === 0 ? (
            <p className="text-xs text-[#71717A] text-center py-12">No theme data logged yet. Run AI Theme Clustering to group feedback.</p>
          ) : (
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
          )}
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
            {topComplaints.length === 0 ? (
              <p className="text-xs text-[#71717A] text-center py-8">No negative feedback logged yet.</p>
            ) : (
              topComplaints.map((item, i) => (
                <div key={i} className="flex gap-3 pb-4 border-b border-[#222222] last:border-0 last:pb-0">
                  <div className="text-xs font-medium text-[#71717A] w-4">{i + 1}.</div>
                  <div className="flex-1">
                    <p className="text-sm text-[#A1A1AA]">{item.content}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[10px] text-[#71717A] bg-[#222222] px-2 py-0.5 rounded">{item.channel}</span>
                      <span className="text-[10px] text-[#71717A]">{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 flex flex-col h-full">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-[#FAFAFA]">Recent Feedback</h2>
            <Link href="/inbox" className="text-xs text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center gap-1 transition-colors">
              View all <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-4 flex-1">
            {latestFeedback.length === 0 ? (
              <p className="text-xs text-[#71717A] text-center py-8">No recent feedback logged yet.</p>
            ) : (
              latestFeedback.map((item) => (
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
                    <span className="text-[10px] text-[#71717A]">{new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
