'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  FileText, Plus, Check, Loader2, Download, Trash2, Calendar, 
  TrendingUp, BarChart2, ShieldAlert, Award, Globe, Layers, AlertCircle, HelpCircle,
  RotateCcw, Printer, Search, Copy, ChevronLeft, ChevronRight
} from 'lucide-react';
import { useUser } from '@/lib/user-context';

interface Report {
  id: string;
  title: string;
  periodStart: string;
  periodEnd: string;
  generatedBy: { name: string };
  createdAt: string;
}

interface VoCReportContent {
  title: string;
  executiveSummary: string;
  totalFeedback: number;
  pctPos: number;
  pctNeg: number;
  pctNeu: number;
  topThemes: { name: string; count: number; summary: string }[];
  topComplaints: string[];
  topRequestedFeatures: string[];
  channelBreakdown: { name: string; count: number; pct: number }[];
  countryBreakdown: { name: string; count: number; pct: number }[];
  featureAreaBreakdown: { name: string; count: number; pct: number }[];
  trendAnalysis: string;
  businessRisks: string[];
  businessOpportunities: string[];
  aiRecommendations: string[];
  // New report generation requirements
  keyFindings: string[];
  recommendedActions: string[];
  productOpportunities: string[];
  customerPainPoints: string[];
  positiveHighlights: string[];
  trendSummary: string;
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

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [reportContent, setReportContent] = useState<VoCReportContent | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [downloadFormat, setDownloadFormat] = useState<'md' | 'json' | 'csv'>('md');
  const [listError, setListError] = useState('');
  const [contentError, setContentError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [regeneratingReport, setRegeneratingReport] = useState(false);
  const [duplicating, setDuplicating] = useState(false);

  // Search, sort, pagination state
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [totalReports, setTotalReports] = useState(0);

  const user = useUser();
  const canDelete = user?.role === 'ADMIN' || user?.role === 'ANALYST';

  // Modal generation state
  const [newTitle, setNewTitle] = useState('');
  const [reportType, setReportType] = useState<'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'CUSTOM'>('WEEKLY');
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');

  const fetchReports = useCallback(async (pageNum = page, searchQuery = search, sortField = sortBy, sortDir = sortOrder) => {
    setLoadingList(true);
    setListError('');
    try {
      const query = new URLSearchParams({
        page: String(pageNum),
        limit: '10',
        search: searchQuery,
        sortBy: sortField,
        sortOrder: sortDir,
      });
      const res = await fetch(`/api/reports?${query.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
        setTotalReports(data.total || 0);
        if (data.reports && data.reports.length > 0 && !selectedReportId) {
          setSelectedReportId(data.reports[0].id);
        }
      } else {
        setListError('Failed to load reports. Please try again.');
      }
    } catch (error) {
      console.error('Failed to fetch reports', error);
      setListError('Network error — could not load reports.');
    } finally {
      setLoadingList(false);
    }
  }, [page, search, sortBy, sortOrder, selectedReportId]);

  useEffect(() => {
    fetchReports();
  }, [page, sortBy, sortOrder]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    setPage(1);
    fetchReports(1, val);
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const [field, order] = e.target.value.split('-');
    setSortBy(field);
    setSortOrder(order);
    setPage(1);
    fetchReports(1, search, field, order);
  };

  useEffect(() => {
    if (selectedReportId) {
      fetchReportContent(selectedReportId);
    }
  }, [selectedReportId]);

  const fetchReportContent = async (id: string) => {
    setLoadingReport(true);
    setContentError('');
    try {
      const res = await fetch(`/api/reports/${id}`);
      if (res.ok) {
        const data = await res.json();
        const raw = data.report?.contentJson;
        if (raw) {
          try {
            setReportContent(typeof raw === 'string' ? JSON.parse(raw) : raw);
          } catch {
            setReportContent(null);
          }
        } else {
          setReportContent(null);
        }
      } else {
        setReportContent(null);
        setContentError('Failed to load report. Please try again.');
      }
    } catch (error) {
      console.error('Failed to fetch report content', error);
      setReportContent(null);
      setContentError('Network error — could not load report.');
    } finally {
      setLoadingReport(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setGenerateError(null);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          type: reportType,
          periodStart: reportType === 'CUSTOM' ? newStart : undefined,
          periodEnd: reportType === 'CUSTOM' ? newEnd : undefined,
        })
      });
      if (res.ok) {
        setShowGenerateModal(false);
        setNewTitle('');
        setNewStart('');
        setNewEnd('');
        setGenerateError(null);
        setPage(1);
        await fetchReports(1);
      } else {
        const err = await res.json();
        setGenerateError(err.error || 'Failed to generate report');
      }
    } catch {
      setGenerateError('Network error — please try again');
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerateReport = async () => {
    if (!selectedReportId) return;
    setRegeneratingReport(true);
    try {
      const res = await fetch(`/api/reports/${selectedReportId}/regenerate`, {
        method: 'POST',
      });
      if (res.ok) {
        await fetchReportContent(selectedReportId);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to regenerate report');
      }
    } catch {
      alert('Network error — please try again');
    } finally {
      setRegeneratingReport(false);
    }
  };

  const handleDuplicateReport = async () => {
    if (!selectedReportId) return;
    setDuplicating(true);
    try {
      const res = await fetch(`/api/reports/${selectedReportId}/duplicate`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        setPage(1);
        await fetchReports(1);
        if (data.report) {
          setSelectedReportId(data.report.id);
        }
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to duplicate report');
      }
    } catch {
      alert('Network error — please try again');
    } finally {
      setDuplicating(false);
    }
  };

  const handleDownloadReport = (report: Report, content: VoCReportContent | null, format: 'md' | 'json' | 'csv' = 'md') => {
    if (!content) return;
    const safeName = report.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    let blob: Blob;
    let filename: string;
    if (format === 'json') {
      blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
      filename = `${safeName}_report.json`;
    } else if (format === 'csv') {
      const csvRows = [
        ['Metric', 'Value'],
        ['Report Title', content.title],
        ['Period', `${formatDate(report.periodStart)} - ${formatDate(report.periodEnd)}`],
        ['Total Feedback', content.totalFeedback],
        ['Positive %', content.pctPos],
        ['Negative %', content.pctNeg],
        ['Neutral %', content.pctNeu],
        ['Executive Summary', content.executiveSummary],
        ['Trend Summary', content.trendSummary || content.trendAnalysis],
      ];
      content.keyFindings?.forEach((f, idx) => csvRows.push([`Key Finding ${idx + 1}`, f]));
      content.recommendedActions?.forEach((a, idx) => csvRows.push([`Action ${idx + 1}`, a]));
      content.businessRisks?.forEach((r, idx) => csvRows.push([`Risk ${idx + 1}`, r]));

      const csvContent = csvRows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
      blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
      filename = `${safeName}_report.csv`;
    } else {
      const md = [
        `# ${content.title}`,
        ``,
        `> Generated: ${new Date().toISOString().slice(0, 10)}`,
        `> Period: ${formatDate(report.periodStart)} – ${formatDate(report.periodEnd)}`,
        `> Author: ${report.generatedBy?.name || 'Unknown'}`,
        ``,
        `## Executive Summary`,
        ``,
        content.executiveSummary,
        ``,
        `## Sentiment Distribution`,
        `- Positive: ${content.pctPos}%`,
        `- Negative: ${content.pctNeg}%`,
        `- Neutral: ${content.pctNeu}%`,
        `- Total Feedbacks Analyzed: ${content.totalFeedback}`,
        ``,
        `## Top Themes`,
        ``,
        ...(content.topThemes ?? []).map(t => [`### ${t.name} (${t.count} mentions)`, ``, t.summary, ``]).flat(),
        `## Trend Analysis`,
        ``,
        content.trendAnalysis,
        ``,
        `## Top Complaints`,
        ``,
        ...(content.topComplaints ?? []).map(c => `- ${c}`),
        ``,
        `## Top Requested Features`,
        ``,
        ...(content.topRequestedFeatures ?? []).map(f => `- ${f}`),
        ``,
        `## Business Risks`,
        ``,
        ...(content.businessRisks ?? []).map(r => `- ${r}`),
        ``,
        `## Business Opportunities`,
        ``,
        ...(content.businessOpportunities ?? []).map(o => `- ${o}`),
        ``,
        `## AI Recommendations`,
        ``,
        ...(content.aiRecommendations ?? []).map((a, i) => `${i + 1}. ${a}`),
      ].join('\n');
      blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      filename = `${safeName}_report.md`;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDeleteReport = async () => {
    if (!confirmDeleteId) return;
    setDeleting(true);
    setDeleteError('');
    const wasSelected = selectedReportId === confirmDeleteId;
    const deletedId = confirmDeleteId;
    try {
      const res = await fetch(`/api/reports/${deletedId}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setDeleteError(err.error || 'Failed to delete report');
        return;
      }
      setConfirmDeleteId(null);
      if (wasSelected) {
        setSelectedReportId(null);
        setReportContent(null);
      }
      setPage(1);
      await fetchReports(1);
    } catch {
      setDeleteError('Network error — please try again');
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const d = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
      ? new Date(dateStr + 'T00:00:00Z')
      : new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
    });
  };

  const totalPages = Math.ceil(totalReports / 10);

  return (
    <div className="h-full flex flex-col bg-[#0A0A0A]">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body, html, #__next, main, div {
            background: white !important;
            color: black !important;
            border-color: #e5e7eb !important;
          }
          h1, h2, h3, h4, h5, h6, p, span, li, td, th {
            color: black !important;
          }
          .bg-\\[\\#181818\\], .bg-\\[\\#1F1F1F\\], .bg-\\[\\#131313\\], .bg-\\[\\#111111\\] {
            background: #f9fafb !important;
            border: 1px solid #e5e7eb !important;
          }
          .text-\\[\\#A1A1AA\\], .text-\\[\\#71717A\\] {
            color: #4b5563 !important;
          }
          .text-\\[\\#FAFAFA\\] {
            color: black !important;
          }
          .text-\\[\\#16A34A\\] {
            color: #15803d !important;
          }
          .text-\\[\\#DC2626\\] {
            color: #b91c1c !important;
          }
          .print\\:hidden {
            display: none !important;
          }
          .print\\:w-full {
            width: 100% !important;
          }
          .print\\:p-0 {
            padding: 0 !important;
          }
        }
      `}} />

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-[#222222] shrink-0 bg-[#0A0A0A] print:hidden">
        <div>
          <h1 className="text-xl font-semibold text-[#FAFAFA]">Voice of Customer Reports</h1>
          <p className="text-sm text-[#A1A1AA] mt-1">Generated summaries mapping customer signals to business insights</p>
        </div>
        <button
          onClick={() => setShowGenerateModal(true)}
          className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2.5 text-sm font-medium hover:opacity-90 transition-all duration-200"
        >
          <Plus className="w-4 h-4" />
          Generate Report
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden print:p-0">
        {/* Left Panel - History list with Search, Sort, and Pagination */}
        <div className="w-80 shrink-0 border-r border-[#222222] flex flex-col bg-[#0A0A0A] print:hidden">
          {/* Controls */}
          <div className="p-4 space-y-3 border-b border-[#222222]">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#71717A]" />
              <input
                type="text"
                placeholder="Search reports..."
                value={search}
                onChange={handleSearchChange}
                className="w-full bg-[#111111] border border-[#2A2A2A] text-xs text-[#FAFAFA] placeholder:text-[#71717A] rounded-[8px] pl-9 pr-3.5 py-2 focus:border-[#3B3B3B] focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={handleSortChange}
                className="flex-1 bg-[#111111] border border-[#2A2A2A] text-[11px] text-[#A1A1AA] rounded-[8px] px-2 py-1.5 focus:border-[#3B3B3B] focus:outline-none"
              >
                <option value="createdAt-desc">Newest first</option>
                <option value="createdAt-asc">Oldest first</option>
                <option value="title-asc">Title A-Z</option>
                <option value="title-desc">Title Z-A</option>
              </select>
            </div>
          </div>

          {/* List content */}
          <div className="flex-1 overflow-y-auto">
            {loadingList ? (
              <div className="p-6 flex justify-center text-[#71717A]">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            ) : listError ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-sm text-[#DC2626]">{listError}</p>
                <button onClick={() => fetchReports()} className="text-xs text-[#A1A1AA] hover:text-[#FAFAFA] border border-[#2A2A2A] px-3 py-1.5 rounded-[8px] hover:bg-[#1F1F1F] transition-colors">Retry</button>
              </div>
            ) : reports.length === 0 ? (
              <div className="p-6 text-sm text-[#71717A] text-center">No reports match criteria</div>
            ) : (
              reports.map((report) => (
                <div
                  key={report.id}
                  onClick={() => setSelectedReportId(report.id)}
                  className={`relative group p-4 cursor-pointer border-b border-[#222222] transition-colors duration-200 ${
                    selectedReportId === report.id
                      ? 'bg-[#1F1F1F] border-l-2 border-l-[#FAFAFA]'
                      : 'hover:bg-[#1F1F1F] border-l-2 border-l-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-medium text-[#FAFAFA] mb-1 line-clamp-1 flex-1">{report.title}</div>
                    {canDelete && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(report.id); setDeleteError(''); }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0 p-1 text-[#71717A] hover:text-[#DC2626] rounded-[6px] hover:bg-[#DC2626]/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="text-xs text-[#71717A] mb-2">
                    {formatDate(report.periodStart)} - {formatDate(report.periodEnd)}
                  </div>
                  <div className="text-xs text-[#71717A]">
                    Generated by {report.generatedBy?.name || 'Unknown'}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-[#222222] flex items-center justify-between shrink-0 bg-[#0A0A0A]">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="p-1.5 border border-[#2A2A2A] rounded-[8px] hover:bg-[#1F1F1F] text-[#A1A1AA] disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs text-[#71717A]">Page {page} of {totalPages}</span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                className="p-1.5 border border-[#2A2A2A] rounded-[8px] hover:bg-[#1F1F1F] text-[#A1A1AA] disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Right Panel - Viewer */}
        <div className="flex-1 overflow-y-auto p-8 bg-[#0A0A0A] print:w-full print:p-0">
          {!selectedReportId ? (
            <div className="h-full flex flex-col items-center justify-center text-[#71717A]">
              <FileText className="w-12 h-12 mb-4 opacity-20" />
              <p>Select a Voice of Customer report to view details</p>
            </div>
          ) : loadingReport ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-[#71717A] animate-spin" />
            </div>
          ) : contentError ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-[#DC2626]">{contentError}</p>
              <button onClick={() => selectedReportId && fetchReportContent(selectedReportId)} className="text-xs text-[#A1A1AA] hover:text-[#FAFAFA] border border-[#2A2A2A] px-3 py-1.5 rounded-[8px] hover:bg-[#1F1F1F] transition-colors">Retry</button>
            </div>
          ) : reportContent ? (
            <div className="max-w-4xl mx-auto space-y-8 pb-12 print:max-w-full">
              {/* Print-only Header Branding & Metadata */}
              <div className="hidden print:block border-b-2 border-black pb-4 mb-6">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-black text-white font-bold flex items-center justify-center rounded text-sm border border-black">L</div>
                    <span className="text-lg font-bold text-black tracking-tight">LOOP AI VoC Insights</span>
                  </div>
                  <div className="text-right text-xs text-black/60">
                    <div>Workspace: <span className="font-semibold text-black">{user?.workspaceName || 'Acme Workspace'}</span></div>
                    <div>Generated: {new Date().toLocaleString()}</div>
                  </div>
                </div>
                <div className="mt-2 text-xs text-black/60">
                  Report Type: Voice of Customer Summary | Date bounds: {formatDate(reports.find(r => r.id === selectedReportId)!.periodStart)} to {formatDate(reports.find(r => r.id === selectedReportId)!.periodEnd)}
                </div>
              </div>

              {/* Report Title Header */}
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-[#222222] pb-6 print:border-black">
                <div>
                  <h2 className="text-2xl font-semibold text-[#FAFAFA] print:text-black">{reportContent.title}</h2>
                  <div className="flex items-center gap-3 mt-3">
                    <span className="bg-[#1F1F1F] px-3 py-1.5 rounded-full text-xs font-medium text-[#A1A1AA] print:bg-gray-100 print:text-black print:border">
                      Voice of Customer Executive Report
                    </span>
                    <span className="text-xs text-[#71717A] flex items-center gap-1 print:text-black">
                      <Calendar className="w-3.5 h-3.5" />
                      {reports.find(r => r.id === selectedReportId) && (
                        <>
                          {formatDate(reports.find(r => r.id === selectedReportId)!.periodStart)} – {formatDate(reports.find(r => r.id === selectedReportId)!.periodEnd)}
                        </>
                      )}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 print:hidden text-xs">
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-2 border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200"
                  >
                    <Printer className="w-4 h-4" />
                    Print PDF
                  </button>
                  <select
                    value={downloadFormat}
                    onChange={e => setDownloadFormat(e.target.value as any)}
                    className="bg-[#111111] border border-[#2A2A2A] text-[#A1A1AA] text-sm rounded-[10px] px-2.5 py-2 focus:border-[#3B3B3B] focus:outline-none"
                  >
                    <option value="md">Markdown</option>
                    <option value="json">JSON</option>
                    <option value="csv">CSV</option>
                  </select>
                  <button
                    onClick={() => {
                      const sel = reports.find(r => r.id === selectedReportId);
                      if (sel) handleDownloadReport(sel, reportContent, downloadFormat);
                    }}
                    className="flex items-center gap-2 border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                  {canDelete && (
                    <>
                      <button
                        disabled={duplicating}
                        onClick={handleDuplicateReport}
                        className="flex items-center gap-2 border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200 disabled:opacity-50"
                      >
                        {duplicating ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Duplicating...
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" />
                            Duplicate
                          </>
                        )}
                      </button>
                      <button
                        disabled={regeneratingReport}
                        onClick={handleRegenerateReport}
                        className="flex items-center gap-2 border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200 disabled:opacity-50"
                      >
                        {regeneratingReport ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Regenerating...
                          </>
                        ) : (
                          <>
                            <RotateCcw className="w-4 h-4" />
                            Regenerate
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* 1. Executive Summary & KPIs */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-3 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 space-y-3">
                  <h3 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider">Executive Summary</h3>
                  <p className="text-sm text-[#FAFAFA] leading-relaxed whitespace-pre-wrap print:text-black">
                    {reportContent.executiveSummary}
                  </p>
                </div>
                <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5 space-y-4">
                  <h3 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider">Report Metrics</h3>
                  <div>
                    <div className="text-[10px] text-[#71717A] uppercase">Total Feedback</div>
                    <div className="text-xl font-bold text-[#FAFAFA] mt-0.5 print:text-black">{reportContent.totalFeedback} items</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#71717A] uppercase">Sentiment Split</div>
                    <div className="flex gap-2 items-center mt-1">
                      <span className="text-[#16A34A] font-semibold text-sm">{reportContent.pctPos}% POS</span>
                      <span className="text-[#71717A] text-xs">/</span>
                      <span className="text-[#DC2626] font-semibold text-sm">{reportContent.pctNeg}% NEG</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Top Themes */}
              <section className="space-y-4">
                <h3 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#71717A]" /> Clustered Customer Themes
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:grid-cols-1">
                  {reportContent.topThemes?.map((theme, i) => (
                    <div key={i} className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-5">
                      <div className="flex justify-between items-center mb-2.5">
                        <div className="text-sm font-semibold text-[#FAFAFA] print:text-black">{theme.name}</div>
                        <span className="bg-[#1F1F1F] text-[#A1A1AA] text-[10px] px-2 py-0.5 rounded border border-[#2A2A2A] print:border-gray-300">
                          {theme.count} mentions
                        </span>
                      </div>
                      <div className="text-xs text-[#A1A1AA] leading-relaxed">{theme.summary}</div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 3. Trend Analysis */}
              <section className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-6 space-y-3">
                <h3 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-[#71717A]" /> Dynamic Trend Analysis & Summary
                </h3>
                <p className="text-xs text-[#A1A1AA] leading-relaxed whitespace-pre-wrap print:text-black">
                  {reportContent.trendSummary || reportContent.trendAnalysis}
                </p>
              </section>

              {/* 4. Top Complaints & Top Requested Features */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-1">
                <div className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-6 space-y-4">
                  <h3 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-[#71717A]" /> Core Customer Complaints
                  </h3>
                  <ul className="space-y-3">
                    {reportContent.customerPainPoints?.map((complaint, i) => (
                      <li key={i} className="flex gap-2 text-xs text-[#A1A1AA] leading-relaxed print:text-black">
                        <span className="text-[#DC2626] font-semibold">{i + 1}.</span>
                        <span>{complaint}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-6 space-y-4">
                  <h3 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#71717A]" /> High-Priority Feature Requests
                  </h3>
                  <ul className="space-y-3">
                    {reportContent.topRequestedFeatures?.map((feature, i) => (
                      <li key={i} className="flex gap-2 text-xs text-[#A1A1AA] leading-relaxed print:text-black">
                        <span className="text-[#16A34A] font-semibold">{i + 1}.</span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* 5. Channel, Country, Feature Area Distributions */}
              <section className="grid grid-cols-1 md:grid-cols-3 gap-6 print:grid-cols-1">
                <div className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-5 space-y-3">
                  <h4 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider flex items-center gap-1.5">
                    <BarChart2 className="w-4 h-4 text-[#71717A]" /> Channels
                  </h4>
                  <div className="space-y-2">
                    {reportContent.channelBreakdown?.map((item, i) => (
                      <div key={i} className="space-y-1">
                        <div className="flex justify-between text-[11px] font-medium text-[#A1A1AA] print:text-black">
                          <span>{item.name}</span>
                          <span>{item.pct}%</span>
                        </div>
                        <div className="w-full h-1 bg-[#222222] rounded-full overflow-hidden print:bg-gray-200">
                          <div className="h-full bg-[#FAFAFA] print:bg-black" style={{ width: `${item.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-5 space-y-3">
                  <h4 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-[#71717A]" /> Geographies
                  </h4>
                  <div className="space-y-2">
                    {reportContent.countryBreakdown?.map((item, i) => (
                      <div key={i} className="space-y-1">
                        <div className="flex justify-between text-[11px] font-medium text-[#A1A1AA] print:text-black">
                          <span className="truncate max-w-[120px]">{getFlagEmoji(item.name)} {item.name}</span>
                          <span>{item.pct}%</span>
                        </div>
                        <div className="w-full h-1 bg-[#222222] rounded-full overflow-hidden print:bg-gray-200">
                          <div className="h-full bg-[#FAFAFA] print:bg-black" style={{ width: `${item.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-5 space-y-3">
                  <h4 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#71717A]" /> Feature Areas
                  </h4>
                  <div className="space-y-2">
                    {reportContent.featureAreaBreakdown?.map((item, i) => (
                      <div key={i} className="space-y-1">
                        <div className="flex justify-between text-[11px] font-medium text-[#A1A1AA] print:text-black">
                          <span>{item.name}</span>
                          <span>{item.pct}%</span>
                        </div>
                        <div className="w-full h-1 bg-[#222222] rounded-full overflow-hidden print:bg-gray-200">
                          <div className="h-full bg-[#FAFAFA] print:bg-black" style={{ width: `${item.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* 6. Strategic Business Opportunities & Risks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-1">
                <div className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-6 space-y-4">
                  <h3 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-[#71717A]" /> Identified Business Risks
                  </h3>
                  <ul className="space-y-2">
                    {reportContent.businessRisks?.map((risk, i) => (
                      <li key={i} className="flex gap-2 text-xs text-[#A1A1AA] print:text-black">
                        <span className="text-[#DC2626] font-bold">•</span>
                        <span>{risk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-6 space-y-4">
                  <h3 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-[#71717A]" /> Discovered Opportunities
                  </h3>
                  <ul className="space-y-2">
                    {reportContent.productOpportunities?.map((opportunity, i) => (
                      <li key={i} className="flex gap-2 text-xs text-[#A1A1AA] print:text-black">
                        <span className="text-[#16A34A] font-bold">•</span>
                        <span>{opportunity}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* 7. AI Recommendations & Key Findings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-1">
                <div className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-6 space-y-4">
                  <h3 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider">AI Recommendation Actions</h3>
                  <div className="space-y-3">
                    {reportContent.recommendedActions?.map((rec, i) => (
                      <div key={i} className="flex items-start gap-3 bg-[#131313] border border-[#2A2A2A] rounded-[10px] p-4">
                        <div className="mt-0.5 w-5 h-5 rounded-full bg-[#1F1F1F] flex items-center justify-center shrink-0 border border-[#2A2A2A] text-xs text-[#FAFAFA] font-mono print:text-black print:bg-white print:border-black">
                          {i + 1}
                        </div>
                        <p className="text-xs text-[#FAFAFA] leading-relaxed print:text-black">{rec}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-6 space-y-4">
                  <h3 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider">Key Findings</h3>
                  <div className="space-y-3">
                    {reportContent.keyFindings?.map((finding, i) => (
                      <div key={i} className="flex items-start gap-3 bg-[#131313] border border-[#2A2A2A] rounded-[10px] p-4">
                        <div className="mt-0.5 w-5 h-5 rounded-full bg-[#1F1F1F] flex items-center justify-center shrink-0 border border-[#2A2A2A] text-xs text-[#FAFAFA] font-mono print:text-black print:bg-white print:border-black">
                          {i + 1}
                        </div>
                        <p className="text-xs text-[#FAFAFA] leading-relaxed print:text-black">{finding}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-[#71717A]">
              Report data is empty or invalid
            </div>
          )}
        </div>
      </div>

      {/* Generate Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 print:hidden">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 max-w-md w-full shadow-2xl">
            <h2 className="text-lg font-semibold text-[#FAFAFA] mb-5">Generate VoC Report</h2>
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Report Title</label>
                <input
                  required
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Q3 2026 Customer Insights"
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#3B3B3B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Report Template (Period)</label>
                <select
                  value={reportType}
                  onChange={e => setReportType(e.target.value as any)}
                  className="w-full bg-[#111111] border border-[#2A2A2A] text-[#FAFAFA] text-sm rounded-[10px] px-3.5 py-2.5 focus:border-[#3B3B3B] focus:outline-none"
                >
                  <option value="WEEKLY">Weekly Report (Last 7 Days)</option>
                  <option value="MONTHLY">Monthly Report (Last 30 Days)</option>
                  <option value="QUARTERLY">Quarterly Report (Last 90 Days)</option>
                  <option value="CUSTOM">Custom Date Range</option>
                </select>
              </div>

              {reportType === 'CUSTOM' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Start Date</label>
                    <input
                      required
                      type="date"
                      value={newStart}
                      onChange={(e) => setNewStart(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none [color-scheme:dark]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">End Date</label>
                    <input
                      required
                      type="date"
                      value={newEnd}
                      onChange={(e) => setNewEnd(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none [color-scheme:dark]"
                    />
                  </div>
                </div>
              )}

              {generateError && (
                <div className="mt-3 p-3 bg-[#DC2626]/10 border border-[#DC2626]/20 rounded-[8px] text-xs text-[#DC2626]">
                  {generateError}
                </div>
              )}

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={generating}
                  className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2.5 text-sm font-medium hover:opacity-90 transition-all disabled:opacity-70"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating with Gemini AI...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Generate Report
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 print:hidden">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 max-sm w-full shadow-2xl">
            <div className="flex items-start gap-3 mb-5">
              <div className="w-9 h-9 rounded-full bg-[#DC2626]/10 border border-[#DC2626]/20 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4 text-[#DC2626]" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#FAFAFA]">Delete Report</h2>
                <p className="text-sm text-[#A1A1AA] mt-1">
                  Delete &ldquo;<span className="text-[#FAFAFA]">{reports.find(r => r.id === confirmDeleteId)?.title}</span>&rdquo;? This action cannot be undone.
                </p>
              </div>
            </div>
            {deleteError && (
              <div className="mb-4 p-3 bg-[#DC2626]/10 border border-[#DC2626]/20 rounded-[8px] text-xs text-[#DC2626]">
                {deleteError}
              </div>
            )}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => { setConfirmDeleteId(null); setDeleteError(''); }}
                disabled={deleting}
                className="border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteReport}
                disabled={deleting}
                className="flex items-center gap-2 bg-[#DC2626] text-white rounded-[10px] px-4 py-2 text-sm font-medium hover:bg-[#b91c1c] transition-all disabled:opacity-70"
              >
                {deleting ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Deleting...</>
                ) : (
                  'Delete Report'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Sparkles(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>
    </svg>
  );
}
