'use client';

import React, { useState, useEffect } from 'react';
import { FileText, Plus, Check, Loader2, Download, Trash2 } from 'lucide-react';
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
  topThemes: { name: string; summary: string }[];
  sentimentShifts: string;
  verbatimQuotes: string[];
  recommendedActions: string[];
}

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [reportContent, setReportContent] = useState<VoCReportContent | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [downloadFormat, setDownloadFormat] = useState<'md' | 'json'>('md');
  const [listError, setListError] = useState('');
  const [contentError, setContentError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const user = useUser();
  const canDelete = user?.role === 'ADMIN' || user?.role === 'ANALYST';

  // Modal state
  const [newTitle, setNewTitle] = useState('');
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');

  useEffect(() => {
    fetchReports();
  }, []);

  useEffect(() => {
    if (selectedReportId) {
      fetchReportContent(selectedReportId);
    }
  }, [selectedReportId]);

  const fetchReports = async () => {
    setLoadingList(true);
    setListError('');
    try {
      const res = await fetch('/api/reports');
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
      } else {
        setListError('Failed to load reports. Please try again.');
      }
    } catch (error) {
      console.error('Failed to fetch reports', error);
      setListError('Network error — could not load reports.');
    } finally {
      setLoadingList(false);
    }
  };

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
          periodStart: newStart,
          periodEnd: newEnd,
        })
      });
      if (res.ok) {
        setShowGenerateModal(false);
        setNewTitle('');
        setNewStart('');
        setNewEnd('');
        setGenerateError(null);
        await fetchReports();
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

  const handleDownloadReport = (report: Report, content: VoCReportContent | null, format: 'md' | 'json' = 'md') => {
    if (!content) return;
    const safeName = report.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    let blob: Blob;
    let filename: string;
    if (format === 'json') {
      blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
      filename = `${safeName}_report.json`;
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
        `## Top Themes`,
        ``,
        ...(content.topThemes ?? []).map(t => [`### ${t.name}`, ``, t.summary, ``]).flat(),
        `## Sentiment Analysis`,
        ``,
        content.sentimentShifts,
        ``,
        `## Verbatim Quotes`,
        ``,
        ...(content.verbatimQuotes ?? []).map(q => `> "${q}"`),
        ``,
        `## Recommended Actions`,
        ``,
        ...(content.recommendedActions ?? []).map((a, i) => `${i + 1}. ${a}`),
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
      // Clear modal and viewer immediately on success
      setConfirmDeleteId(null);
      if (wasSelected) {
        setSelectedReportId(null);
        setReportContent(null);
        setContentError('');
      }
      // Refresh list; auto-select first remaining report if deleted one was open
      const listRes = await fetch('/api/reports');
      if (listRes.ok) {
        const data = await listRes.json();
        const remaining: Report[] = data.reports || [];
        setReports(remaining);
        if (wasSelected && remaining.length > 0) {
          setSelectedReportId(remaining[0].id);
          // useEffect watching selectedReportId will fetch content automatically
        }
      }
    } catch {
      setDeleteError('Network error — please try again');
    } finally {
      setDeleting(false);
    }
  };

  // Timezone-safe: pure date strings (YYYY-MM-DD) are parsed as UTC midnight
  // to prevent off-by-one day display in UTC+ timezones (e.g. IST UTC+5:30)
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const d = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
      ? new Date(dateStr + 'T00:00:00Z')
      : new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
    });
  };

  return (
    <div className="h-full flex flex-col bg-[#0A0A0A]">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-[#222222] shrink-0 bg-[#0A0A0A]">
        <div>
          <h1 className="text-xl font-semibold text-[#FAFAFA]">Reports</h1>
          <p className="text-sm text-[#A1A1AA] mt-1">Generated Voice of Customer summaries</p>
        </div>
        <button
          onClick={() => setShowGenerateModal(true)}
          className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2.5 text-sm font-medium hover:opacity-90 transition-all duration-200"
        >
          <Plus className="w-4 h-4" />
          Generate Report
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Panel - List */}
        <div className="w-72 shrink-0 border-r border-[#222222] overflow-y-auto bg-[#0A0A0A]">
          {loadingList ? (
            <div className="p-6 flex justify-center text-[#71717A]">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : listError ? (
            <div className="p-6 text-center space-y-2">
              <p className="text-sm text-[#DC2626]">{listError}</p>
              <button onClick={fetchReports} className="text-xs text-[#A1A1AA] hover:text-[#FAFAFA] border border-[#2A2A2A] px-3 py-1.5 rounded-[8px] hover:bg-[#1F1F1F] transition-colors">Retry</button>
            </div>
          ) : reports.length === 0 ? (
            <div className="p-6 text-sm text-[#71717A] text-center">No reports yet</div>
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
                      title="Delete report"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="text-xs text-[#71717A] mb-2">
                  {formatDate(report.periodStart)} - {formatDate(report.periodEnd)}
                </div>
                <div className="text-xs text-[#71717A]">
                  Generated by {report.generatedBy?.name || 'Unknown'} on {formatDate(report.createdAt)}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right Panel - Viewer */}
        <div className="flex-1 overflow-y-auto p-8 bg-[#0A0A0A]">
          {!selectedReportId ? (
            <div className="h-full flex flex-col items-center justify-center text-[#71717A]">
              <FileText className="w-12 h-12 mb-4 opacity-20" />
              <p>Select a report to view details</p>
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
            <div className="max-w-4xl mx-auto space-y-8 pb-12">
              {/* Report Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-semibold text-[#FAFAFA]">{reportContent.title}</h2>
                  <div className="mt-3 inline-flex bg-[#1F1F1F] px-3 py-1.5 rounded-full text-xs font-medium text-[#A1A1AA]">
                    Voice of Customer Report
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={downloadFormat}
                    onChange={e => setDownloadFormat(e.target.value as 'md' | 'json')}
                    className="bg-[#111111] border border-[#2A2A2A] text-[#A1A1AA] text-xs rounded-[8px] px-2.5 py-2 focus:border-[#3B3B3B] focus:outline-none"
                  >
                    <option value="md">Markdown</option>
                    <option value="json">JSON</option>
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
                </div>
              </div>

              {/* Exec Summary */}
              <section className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
                <h3 className="text-sm font-medium text-[#71717A] uppercase tracking-wider mb-4">Executive Summary</h3>
                <p className="text-sm text-[#FAFAFA] leading-relaxed whitespace-pre-wrap">
                  {reportContent.executiveSummary}
                </p>
              </section>

              {/* Top Themes */}
              <section>
                <h3 className="text-sm font-medium text-[#71717A] uppercase tracking-wider mb-4">Top Themes</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {reportContent.topThemes?.map((theme, i) => (
                    <div key={i} className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-5">
                      <div className="text-sm font-semibold text-[#FAFAFA] mb-2">{theme.name}</div>
                      <div className="text-sm text-[#A1A1AA] leading-relaxed">{theme.summary}</div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Sentiment */}
              <section>
                <h3 className="text-sm font-medium text-[#71717A] uppercase tracking-wider mb-4">Sentiment Shifts</h3>
                <div className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-5">
                  <p className="text-sm text-[#FAFAFA] leading-relaxed whitespace-pre-wrap">{reportContent.sentimentShifts}</p>
                </div>
              </section>

              {/* Verbatim Quotes */}
              <section>
                <h3 className="text-sm font-medium text-[#71717A] uppercase tracking-wider mb-4">Verbatim Quotes</h3>
                <div className="space-y-4">
                  {reportContent.verbatimQuotes?.map((quote, i) => (
                    <blockquote key={i} className="border-l-2 border-[#3B3B3B] pl-4 py-1">
                      <p className="text-sm text-[#A1A1AA] italic leading-relaxed">"{quote}"</p>
                    </blockquote>
                  ))}
                </div>
              </section>

              {/* Recommended Actions */}
              <section>
                <h3 className="text-sm font-medium text-[#71717A] uppercase tracking-wider mb-4">Recommended Actions</h3>
                <div className="space-y-3">
                  {reportContent.recommendedActions?.map((action, i) => (
                    <div key={i} className="flex items-start gap-3 bg-[#181818] border border-[#2A2A2A] rounded-[12px] p-4">
                      <div className="mt-0.5 w-5 h-5 rounded-full bg-[#1F1F1F] flex items-center justify-center shrink-0 border border-[#2A2A2A]">
                        <Check className="w-3 h-3 text-[#FAFAFA]" />
                      </div>
                      <p className="text-sm text-[#FAFAFA] leading-relaxed">{action}</p>
                    </div>
                  ))}
                </div>
              </section>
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
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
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
                      Generate with AI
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
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 max-w-sm w-full shadow-2xl">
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
