'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  ArrowLeft, Sparkles, AlertCircle, Loader2, Tag, CheckCircle2,
  AlertTriangle, MessageSquare, ChevronRight, RefreshCw, Activity,
  TrendingUp, TrendingDown
} from 'lucide-react';

interface FeedbackItem {
  id: string;
  content: string;
  channel: string;
  sentiment: 'POS' | 'NEG' | 'NEU';
  sentimentScore: number;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  customerLabel?: string;
  company?: string;
  country?: string;
  createdAt: string;
}

interface ThemeDetail {
  theme: {
    id: string;
    name: string;
    description?: string;
    createdAt: string;
  };
  stats: {
    total: number;
    posPercent: number;
    negPercent: number;
    neuPercent: number;
    weeklyGrowth: number;
    primaryFeatureArea: string;
  };
  recentFeedback: FeedbackItem[];
  topComplaints: FeedbackItem[];
  topPositive: FeedbackItem[];
  timeline: { date: string; count: number }[];
  relatedThemes: { id: string; name: string; count: number }[];
}

export default function ThemeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const themeId = params.id as string;

  const [data, setData] = useState<ThemeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch(`/api/themes/${themeId}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      } else {
        setError('Failed to load theme intelligence details.');
      }
    } catch (e) {
      console.error(e);
      setError('Network error occurred.');
    } finally {
      setLoading(false);
    }
  }, [themeId]);

  useEffect(() => {
    if (themeId) {
      fetchDetails();
    }
  }, [themeId, fetchDetails]);

  const handleRefreshSummary = async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/themes/${themeId}/summary`, { method: 'POST' });
      if (res.ok) {
        const json = await res.json();
        setData(prev => prev ? {
          ...prev,
          theme: {
            ...prev.theme,
            description: json.summary,
          }
        } : null);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to refresh AI summary.');
      }
    } catch (e) {
      console.error(e);
      alert('Network error trying to contact summary engine.');
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-[1200px] mx-auto space-y-6 animate-pulse">
        <div className="h-6 w-32 bg-[#181818] rounded-md"></div>
        <div className="h-10 w-64 bg-[#181818] rounded-md"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-32 bg-[#181818] rounded-[18px]"></div>
          <div className="h-32 bg-[#181818] rounded-[18px]"></div>
          <div className="h-32 bg-[#181818] rounded-[18px]"></div>
        </div>
        <div className="h-80 bg-[#181818] rounded-[18px]"></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-[1200px] mx-auto text-center mt-20 text-[#A1A1AA]">
        <AlertCircle className="w-12 h-12 mx-auto mb-4 text-[#71717A]" />
        <p className="mb-4">{error || 'Theme details not available.'}</p>
        <Link href="/themes" className="text-sm text-[#FAFAFA] hover:underline flex items-center justify-center gap-1">
          <ArrowLeft className="w-4 h-4" /> Back to Themes
        </Link>
      </div>
    );
  }

  const { theme, stats, recentFeedback, topComplaints, topPositive, timeline, relatedThemes } = data;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[10px] p-3 shadow-xl">
          <p className="text-sm font-medium text-[#FAFAFA]">{label}</p>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Feedback Count: <span className="text-[#FAFAFA]">{payload[0].value}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  const getSentimentColor = (sentiment: string) => {
    if (sentiment === 'POS') return 'text-[#16A34A]';
    if (sentiment === 'NEG') return 'text-[#DC2626]';
    return 'text-[#71717A]';
  };

  return (
    <div className="p-8 max-w-[1200px] mx-auto space-y-6">
      {/* Back button */}
      <div>
        <Link href="/themes" className="inline-flex items-center gap-2 text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Themes
        </Link>
      </div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#FAFAFA] tracking-tight">{theme.name}</h1>
          <p className="text-xs text-[#71717A] mt-1">
            Theme created on {new Date(theme.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </p>
        </div>
        <button
          onClick={handleRefreshSummary}
          disabled={refreshing || stats.total === 0}
          className="flex items-center gap-2 border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2.5 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200 disabled:opacity-50"
        >
          {refreshing ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Regenerating...</>
          ) : (
            <><RefreshCw className="w-4 h-4" /> Refresh AI Summary</>
          )}
        </button>
      </div>

      {/* AI Summary Block */}
      <div className="bg-[#131313] border border-[#2A2A2A] rounded-[18px] p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
          <Sparkles className="w-4 h-4 text-[#D97706]" />
          AI Executive Insights Summary
        </div>
        <p className="text-sm text-[#A1A1AA] leading-relaxed">
          {theme.description || 'No AI summary generated yet. Click "Refresh AI Summary" to analyze pain points, requests, and observe actions.'}
        </p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Feedback Count</div>
          <div className="text-3xl font-semibold text-[#FAFAFA] tracking-tight mt-1">{stats.total}</div>
          <div className="text-xs text-[#71717A] mt-2">All time category count</div>
        </div>

        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Primary Feature Area</div>
          <div className="text-lg font-semibold text-[#FAFAFA] mt-2 truncate">{stats.primaryFeatureArea}</div>
          <div className="text-xs text-[#71717A] mt-2">Most linked category</div>
        </div>

        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5">
          <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-widest">Weekly Trend</div>
          <div className="flex items-center gap-2 mt-1">
            {stats.weeklyGrowth > 0 ? (
              <>
                <TrendingUp className="w-5 h-5 text-[#16A34A]" />
                <span className="text-3xl font-semibold text-[#16A34A]">{stats.weeklyGrowth}% growth</span>
              </>
            ) : stats.weeklyGrowth < 0 ? (
              <>
                <TrendingDown className="w-5 h-5 text-[#DC2626]" />
                <span className="text-3xl font-semibold text-[#DC2626]">{stats.weeklyGrowth}% decline</span>
              </>
            ) : (
              <>
                <Activity className="w-5 h-5 text-[#71717A]" />
                <span className="text-3xl font-semibold text-[#71717A]">Stable</span>
              </>
            )}
          </div>
          <div className="text-xs text-[#71717A] mt-2">Compared to previous 7 days</div>
        </div>
      </div>

      {/* Timeline Chart & Sentiment Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
          <h2 className="text-sm font-medium text-[#FAFAFA] mb-6">Feedback Timeline (30 days)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="rgba(250,250,250,0.04)" stopOpacity={1} />
                    <stop offset="95%" stopColor="rgba(0,0,0,0)" stopOpacity={1} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#1A1A1A" tick={{ fill: '#71717A', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis stroke="#1A1A1A" tick={{ fill: '#71717A', fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="count" stroke="#3B3B3B" strokeWidth={1.5} fillOpacity={1} fill="url(#colorCount)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-medium text-[#FAFAFA] mb-6">Sentiment Breakdown</h2>
            {stats.total > 0 ? (
              <div className="space-y-4">
                <div className="flex h-3 rounded-full overflow-hidden bg-[#2A2A2A] gap-0.5">
                  {stats.posPercent > 0 && <div className="h-full bg-[#16A34A]" style={{ width: `${stats.posPercent}%` }} />}
                  {stats.negPercent > 0 && <div className="h-full bg-[#DC2626]" style={{ width: `${stats.negPercent}%` }} />}
                  {stats.neuPercent > 0 && <div className="h-full bg-[#3B3B3B]" style={{ width: `${stats.neuPercent}%` }} />}
                </div>
                <div className="space-y-2 mt-4">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#16A34A] font-medium flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-[#16A34A]" /> Positive
                    </span>
                    <span className="text-[#FAFAFA]">{stats.posPercent}%</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#DC2626] font-medium flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-[#DC2626]" /> Negative
                    </span>
                    <span className="text-[#FAFAFA]">{stats.negPercent}%</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#71717A] font-medium flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-[#3B3B3B]" /> Neutral
                    </span>
                    <span className="text-[#FAFAFA]">{stats.neuPercent}%</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#71717A] text-center py-12">No sentiment stats yet.</p>
            )}
          </div>

          <div className="pt-4 border-t border-[#222222]">
            <h3 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider mb-2">Related Themes</h3>
            {relatedThemes.length > 0 ? (
              <div className="space-y-1.5">
                {relatedThemes.map(rel => (
                  <Link
                    key={rel.id}
                    href={`/themes/${rel.id}`}
                    className="flex justify-between items-center text-xs text-[#A1A1AA] hover:text-[#FAFAFA] py-1 transition-colors"
                  >
                    <span className="truncate">{rel.name}</span>
                    <span className="text-[10px] text-[#71717A] bg-[#1F1F1F] px-1.5 py-0.5 rounded font-mono">
                      {rel.count} shared
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[#71717A]">No overlapping themes found.</p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Lists Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top Complaints */}
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 flex flex-col h-full">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-[#FAFAFA]">Top Complaints</h2>
            <span className="bg-[#DC2626]/10 text-[#DC2626] border border-[#DC2626]/20 text-xs px-2.5 py-1 rounded-full uppercase tracking-wide font-semibold text-[10px]">
              Critical Negative
            </span>
          </div>
          <div className="space-y-4 flex-1">
            {topComplaints.length === 0 ? (
              <p className="text-xs text-[#71717A] text-center py-8">No negative feedback logged yet.</p>
            ) : (
              topComplaints.map((item, i) => (
                <div key={item.id} className="flex gap-3 pb-4 border-b border-[#222222] last:border-0 last:pb-0">
                  <div className="text-xs font-medium text-[#71717A] w-4">{i + 1}.</div>
                  <div className="flex-1">
                    <p className="text-sm text-[#A1A1AA] leading-relaxed">{item.content}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[10px] text-[#71717A] bg-[#222222] px-2 py-0.5 rounded">{item.channel}</span>
                      {item.company && <span className="text-[10px] text-[#71717A]">{item.company}</span>}
                      <span className="text-[10px] text-[#71717A] ml-auto">{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Positive Feedback */}
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 flex flex-col h-full">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-[#FAFAFA]">Top Positive Observation</h2>
            <span className="bg-[#16A34A]/10 text-[#16A34A] border border-[#16A34A]/20 text-xs px-2.5 py-1 rounded-full uppercase tracking-wide font-semibold text-[10px]">
              Highly Positive
            </span>
          </div>
          <div className="space-y-4 flex-1">
            {topPositive.length === 0 ? (
              <p className="text-xs text-[#71717A] text-center py-8">No positive feedback logged yet.</p>
            ) : (
              topPositive.map((item, i) => (
                <div key={item.id} className="flex gap-3 pb-4 border-b border-[#222222] last:border-0 last:pb-0">
                  <div className="text-xs font-medium text-[#71717A] w-4">{i + 1}.</div>
                  <div className="flex-1">
                    <p className="text-sm text-[#A1A1AA] leading-relaxed">{item.content}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[10px] text-[#71717A] bg-[#222222] px-2 py-0.5 rounded">{item.channel}</span>
                      {item.company && <span className="text-[10px] text-[#71717A]">{item.company}</span>}
                      <span className="text-[10px] text-[#71717A] ml-auto">{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Feedback List */}
      <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-medium text-[#FAFAFA]">Recent Activity Feed</h2>
          <span className="text-xs text-[#71717A]">Latest 10 items</span>
        </div>
        <div className="divide-y divide-[#222222]">
          {recentFeedback.length === 0 ? (
            <p className="text-xs text-[#71717A] text-center py-8">No feedback items associated with theme.</p>
          ) : (
            recentFeedback.map(item => (
              <div key={item.id} className="py-4 first:pt-0 last:pb-0">
                <p className="text-sm text-[#FAFAFA] leading-relaxed">{item.content}</p>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <span className="text-[10px] text-[#A1A1AA] flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" /> {item.channel}
                  </span>
                  <span className={`text-[10px] flex items-center gap-1 ${getSentimentColor(item.sentiment)}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${item.sentiment === 'POS' ? 'bg-[#16A34A]' : item.sentiment === 'NEG' ? 'bg-[#DC2626]' : 'bg-[#71717A]'}`}></div>
                    {item.sentiment}
                  </span>
                  {item.priority && (
                    <span className="text-[10px] text-[#71717A] border border-[#2A2A2A] px-1.5 py-0.5 rounded uppercase font-semibold">
                      {item.priority}
                    </span>
                  )}
                  {item.customerLabel && (
                    <span className="text-[10px] text-[#71717A]">
                      By {item.customerLabel} {item.company && `at ${item.company}`}
                    </span>
                  )}
                  <span className="text-[10px] text-[#71717A] ml-auto">{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
