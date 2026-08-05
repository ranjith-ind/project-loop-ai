'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Search, Filter, Plus, FileUp, ChevronDown, ChevronUp,
  MoreHorizontal, Trash2, CheckCircle2, AlertCircle, X,
  MessageSquare, Sparkles, AlertTriangle, ArrowRight, XCircle
} from 'lucide-react';
import { normalizeTags } from '@/lib/tags';

interface FeedbackItem {
  id: string;
  content: string;
  channel: string;
  sentiment: 'POS' | 'NEG' | 'NEU';
  sentimentScore: number;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'NEW' | 'REVIEWED' | 'ACTIONED';
  customerLabel?: string;
  company?: string;
  country?: string;
  createdAt: string;
  // tags is always string[] after normalization at the API boundary.
  // We keep it non-optional so TypeScript enforces that every code path
  // that creates a FeedbackItem provides a real array, never a raw string.
  tags: string[];
  featureArea?: string;
  rationale?: string;
  sourceRef?: string;
}

export default function InboxPage() {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters
  const searchParams = useSearchParams();
  const [search, setSearch] = useState('');
  const [channel, setChannel] = useState('');
  const [sentiment, setSentiment] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [theme, setTheme] = useState(() => searchParams.get('theme') || '');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [newContent, setNewContent] = useState('');
  const [newChannel, setNewChannel] = useState('Support ticket');
  const [newPriority, setNewPriority] = useState('');
  const [newStatus, setNewStatus] = useState('NEW');
  const [newCustomerLabel, setNewCustomerLabel] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newCountry, setNewCountry] = useState('');
  const [addingFeedback, setAddingFeedback] = useState(false);
  const [addError, setAddError] = useState('');

  const [csvText, setCsvText] = useState('');
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvResult, setCsvResult] = useState<{
    imported: number;
    skipped?: number;
    duplicates?: number;
    failed: number;
    errors?: string[];
    mapping?: Record<string, string>;
    failedRows?: Array<{ content: string; channel: string; reason: string }>;
  } | null>(null);
  const [csvError, setCsvError] = useState('');

  const [fetchError, setFetchError] = useState('');
  const [mutationError, setMutationError] = useState('');

  const showMutationError = (msg: string) => {
    setMutationError(msg);
    setTimeout(() => setMutationError(''), 4000);
  };

  const handleStatusChange = async (itemId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/feedback/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setItems(prev => prev.map(i => i.id === itemId ? { ...i, status: newStatus as any } : i));
      }
    } catch (e) {
      console.error('Status update failed', e);
      showMutationError('Failed to update status. Please try again.');
    }
  };

  const handleReclassify = async (itemId: string) => {
    try {
      const res = await fetch(`/api/feedback/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reclassify' }),
      });
      if (res.ok) {
        const data = await res.json();
        setItems(prev => prev.map(i => i.id === itemId ? { ...i, ...data.feedback, tags: data.feedback.tags || [] } : i));
      }
    } catch (e) {
      console.error('Reclassify failed', e);
      showMutationError('Failed to reclassify. Please try again.');
    }
  };

  const handleDeleteSingle = async (itemId: string) => {
    try {
      const res = await fetch(`/api/feedback/${itemId}`, { method: 'DELETE' });
      if (res.ok) {
        setItems(prev => prev.filter(i => i.id !== itemId));
        setSelectedIds(prev => { const next = new Set(prev); next.delete(itemId); return next; });
        setTotal(prev => prev - 1);
      }
    } catch (e) {
      console.error('Delete failed', e);
      showMutationError('Failed to delete feedback. Please try again.');
    }
  };

  const handleBulkAction = async (action: 'REVIEWED' | 'ACTIONED' | 'DELETE') => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    try {
      if (action === 'DELETE') {
        await Promise.all(ids.map(id => fetch(`/api/feedback/${id}`, { method: 'DELETE' })));
        setItems(prev => prev.filter(i => !ids.includes(i.id)));
        setTotal(prev => prev - ids.length);
      } else {
        await Promise.all(ids.map(id =>
          fetch(`/api/feedback/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: action }),
          })
        ));
        setItems(prev => prev.map(i => ids.includes(i.id) ? { ...i, status: action } : i));
      }
      setSelectedIds(new Set());
    } catch (e) {
      console.error('Bulk action failed', e);
      showMutationError('Bulk action failed. Please try again.');
    }
  };

  const handleAddFeedback = async () => {
    if (!newContent.trim()) { setAddError('Content is required'); return; }
    setAddingFeedback(true);
    setAddError('');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: newContent,
          channel: newChannel,
          customerLabel: newCustomerLabel,
          company: newCompany,
          country: newCountry,
          status: newStatus,
          ...(newPriority && { priority: newPriority }),
        }),
      });
      if (res.ok) {
        setShowAddModal(false);
        setNewContent('');
        setNewChannel('Support ticket');
        setNewPriority('');
        setNewStatus('NEW');
        setNewCustomerLabel('');
        setNewCompany('');
        setNewCountry('');
        fetchFeedback();
      } else {
        const data = await res.json();
        setAddError(data.error || 'Failed to add feedback');
      }
    } catch (e) {
      setAddError('Network error');
    } finally {
      setAddingFeedback(false);
    }
  };

  const handleCsvImport = async () => {
    if (!csvText.trim()) { setCsvError('Please paste CSV data'); return; }
    setCsvImporting(true);
    setCsvError('');
    setCsvResult(null);

    // Robust RFC 4180 CSV parser
    const parseCSV = (text: string): string[][] => {
      const cleanText = text
        .replace(/^\uFEFF/, '') // Remove UTF-8 BOM
        .replace(/\r\n/g, '\n') // Normalize CRLF to LF
        .replace(/\r/g, '\n');  // Normalize CR to LF

      const rows: string[][] = [];
      let row: string[] = [];
      let cell = '';
      let inQuotes = false;

      let i = 0;
      while (i < cleanText.length) {
        const char = cleanText[i];

        if (char === '"') {
          if (inQuotes && cleanText[i + 1] === '"') {
            cell += '"';
            i += 2;
          } else {
            inQuotes = !inQuotes;
            i++;
          }
        } else if (char === ',' && !inQuotes) {
          row.push(cell);
          cell = '';
          i++;
        } else if (char === '\n' && !inQuotes) {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = '';
          i++;
        } else {
          cell += char;
          i++;
        }
      }

      if (cell || row.length > 0 || cleanText[cleanText.length - 1] === ',') {
        row.push(cell);
      }
      if (row.length > 0) {
        rows.push(row);
      }

      return rows;
    };

    try {
      // First try checking if it is raw JSON array
      try {
        const jsonItems = JSON.parse(csvText);
        if (Array.isArray(jsonItems)) {
          const res = await fetch('/api/feedback/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items: jsonItems }),
          });
          if (res.ok) {
            const data = await res.json();
            setCsvResult(data);
            fetchFeedback();
          } else {
            const err = await res.json();
            setCsvError(err.error || 'Import failed');
          }
          return;
        }
      } catch { }

      const rows = parseCSV(csvText.trim());
      if (rows.length < 1) {
        setCsvError("No feedback content column was detected.\nDetected columns: None\nSupported aliases: content, feedback, review, review_text, reviewText, text, message, comment, body, description, tweet, post, complaint, feedback_text");
        return;
      }

      // Sanitize headers: remove BOM, trim whitespace, and clean surrounding quotes
      const sanitizeHeader = (h: string) => {
        let cleaned = h.replace(/^\uFEFF/, '').trim();
        if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
          cleaned = cleaned.slice(1, -1).trim();
        }
        return cleaned;
      };

      const headers = rows[0].map(sanitizeHeader);

      // 4-Stage Intelligent Column Detection
      const ALIAS_GROUPS: Record<string, string[]> = {
        content: [
          'content', 'feedback', 'review', 'reviewtext', 'reviewbody', 'reviewcontent',
          'customerfeedback', 'text', 'message', 'comment', 'comments', 'body', 'description',
          'tweet', 'post', 'complaint', 'feedbacktext', 'summary', 'opinion', 'statement',
          'caption', 'ticketcontent', 'userreview', 'userfeedback'
        ],
        channel: ['channel', 'source', 'platform', 'origin', 'medium', 'application', 'app', 'store', 'site'],
        company: ['company', 'organization', 'organisation', 'brand', 'vendor', 'product', 'airline', 'business', 'seller'],
        customer_label: ['customer', 'customerlabel', 'customername', 'username', 'user', 'author', 'client', 'reviewer', 'profile', 'handle'],
        country: ['country', 'location', 'region', 'nation', 'state', 'city', 'place', 'locale'],
        sentiment: ['sentiment', 'rating', 'score', 'stars', 'priorityscore'],
        status: ['status', 'state'],
        source_ref: ['sourceref', 'source-ref', 'source_ref']
      };

      const schemaLabelMap: Record<string, string> = {
        content: 'Content',
        channel: 'Channel',
        company: 'Company',
        customer_label: 'Customer Label',
        country: 'Country',
        sentiment: 'Sentiment',
        status: 'Status',
        source_ref: 'Source Ref'
      };

      const mapping: Record<string, string> = {};
      const mappedSchemaKeys = new Set<string>();

      const normalize = (str: string) =>
        str
          .replace(/^\uFEFF/, '')
          .toLowerCase()
          .replace(/["']/g, '')
          .replace(/[^a-z0-9]/g, '');

      // Stage 1: Exact target key matching
      for (const h of headers) {
        const norm = normalize(h);
        for (const key of Object.keys(ALIAS_GROUPS)) {
          if (norm === normalize(key)) {
            mapping[h] = key;
            mappedSchemaKeys.add(key);
            break;
          }
        }
      }

      // Stage 2: Expanded alias list matching
      for (const h of headers) {
        if (mapping[h]) continue;
        const norm = normalize(h);

        let bestKey: string | null = null;
        let highestConfidence = 0;

        for (const [key, aliases] of Object.entries(ALIAS_GROUPS)) {
          if (mappedSchemaKeys.has(key)) continue;

          if (aliases.includes(norm)) {
            let confidence = 0.8;
            if (norm === 'state') {
              if (key === 'country') confidence = 0.85;
              if (key === 'status') confidence = 0.7;
            }

            if (confidence > highestConfidence) {
              highestConfidence = confidence;
              bestKey = key;
            }
          }
        }

        if (bestKey) {
          mapping[h] = bestKey;
          mappedSchemaKeys.add(bestKey);
        }
      }

      // Stage 3: Fuzzy / Partial substring matching
      if (!mappedSchemaKeys.has('content')) {
        const contentKeywords = ['review', 'feedback', 'comment', 'text', 'message', 'desc', 'opinion', 'tweet', 'post'];
        for (const h of headers) {
          if (mapping[h]) continue;
          const norm = normalize(h);
          if (contentKeywords.some(kw => norm.includes(kw))) {
            mapping[h] = 'content';
            mappedSchemaKeys.add('content');
            break;
          }
        }
      }

      const otherKeywords: Record<string, string[]> = {
        channel: ['channel', 'source', 'platform', 'site', 'medium'],
        company: ['company', 'brand', 'org', 'vendor', 'airline', 'product', 'business'],
        customer_label: ['customer', 'user', 'author', 'client', 'reviewer', 'profile'],
        country: ['country', 'location', 'region', 'nation']
      };

      for (const [key, keywords] of Object.entries(otherKeywords)) {
        if (mappedSchemaKeys.has(key)) continue;
        for (const h of headers) {
          if (mapping[h]) continue;
          const norm = normalize(h);
          if (keywords.some(kw => norm.includes(kw))) {
            mapping[h] = key;
            mappedSchemaKeys.add(key);
            break;
          }
        }
      }

      // Stage 4: Longest Text Column Heuristic (Fallback for content)
      if (!mappedSchemaKeys.has('content') && rows.length > 1) {
        let longestCol: string | null = null;
        let maxAvgLength = 0;

        for (let colIdx = 0; colIdx < headers.length; colIdx++) {
          const h = headers[colIdx];
          if (mapping[h]) continue;

          let totalLength = 0;
          let count = 0;

          for (const row of rows.slice(1, 20)) {
            const val = row[colIdx];
            if (val && typeof val === 'string') {
              totalLength += val.trim().length;
              count++;
            }
          }

          const avgLen = count > 0 ? totalLength / count : 0;
          if (avgLen > maxAvgLength) {
            maxAvgLength = avgLen;
            longestCol = h;
          }
        }

        if (longestCol && maxAvgLength >= 5) {
          mapping[longestCol] = 'content';
          mappedSchemaKeys.add('content');
        }
      }

      // Debug logging
      console.log("Parsed Headers:\n", JSON.stringify(headers, null, 2));
      console.log("Detected Mapping:\n", JSON.stringify(mapping, null, 2));
      console.log("First Parsed Row:\n", JSON.stringify(rows[1] || null, null, 2));

      const detectedColumns = Object.entries(mapping).map(([h, key]) => `${h} → ${schemaLabelMap[key]}`);
      const hasContentHeader = mappedSchemaKeys.has('content');

      if (!hasContentHeader) {
        const supportedAliases = ['content', 'feedback', 'review', 'review_text', 'reviewText', 'text', 'message', 'comment', 'body', 'description', 'tweet', 'post', 'complaint', 'feedback_text', 'review_body', 'review_content', 'customer_feedback', 'comments'];
        setCsvError(`No suitable feedback text column could be detected in the provided dataset.\n\nDetected columns:\n${detectedColumns.length > 0 ? detectedColumns.join('\n') : 'None'
          }\n\nSupported aliases:\n${supportedAliases.join(', ')}`);
        return;
      }

      const items = rows.slice(1).map(values => {
        if (values.length === 0 || values.every(v => !v.trim())) return null;
        const obj: any = {};

        headers.forEach((h, i) => {
          const mappedKey = mapping[h];
          if (mappedKey) {
            obj[mappedKey] = values[i] || '';
          }
        });

        // 1. Content: required validation
        if (!obj.content || !obj.content.trim()) {
          return null;
        }

        // 2. Channel: required, default to "Unknown" if missing
        if (!obj.channel || !obj.channel.trim()) {
          obj.channel = 'Unknown';
        }

        // 3. Company & Customer label: default to ""
        obj.company = obj.company || '';
        obj.customer_label = obj.customer_label || '';

        // 4. Country: default to null
        if (!obj.country || !obj.country.trim()) {
          obj.country = null;
        }

        // Optional parameters passed if exists
        if (obj.source_ref !== undefined) obj.source_ref = obj.source_ref.trim() || null;
        if (obj.tags !== undefined) {
          try {
            obj.tags = JSON.parse(obj.tags);
          } catch { }
        }
        if (obj.priority !== undefined) obj.priority = obj.priority.trim() || null;
        if (obj.status !== undefined) obj.status = obj.status.trim() || null;

        return obj;
      }).filter(Boolean);

      if (items.length === 0) {
        setCsvError("No feedback content column was detected.\nDetected columns: None\nSupported aliases: content, feedback, review, review_text, reviewText, text, message, comment, body, description, tweet, post, complaint, feedback_text");
        return;
      }

      const res = await fetch('/api/feedback/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      if (res.ok) {
        const data = await res.json();
        setCsvResult(data);
        fetchFeedback();
      } else {
        const err = await res.json();
        setCsvError(err.error || 'Import failed');
      }
    } catch (e) {
      setCsvError('Required columns missing. Expected at least Content.');
    } finally {
      setCsvImporting(false);
    }
  };

  const fetchFeedback = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const query = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...(search && { search }),
        ...(channel && { channel }),
        ...(sentiment && { sentiment }),
        ...(status && { status }),
        ...(priority && { priority }),
        ...(dateFrom && { dateFrom }),
        ...(dateTo && { dateTo }),
        ...(theme && { theme }),
      });
      const res = await fetch(`/api/feedback?${query}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      } else {
        setItems([]);
        setTotal(0);
        setTotalPages(1);
        setFetchError('Failed to load feedback. Please try again.');
      }
    } catch (e) {
      console.error(e);
      setItems([]);
      setFetchError('Network error — could not load feedback.');
    } finally {
      setLoading(false);
    }
  }, [page, search, channel, sentiment, status, priority, dateFrom, dateTo, theme]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === items.length && items.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map(i => i.id)));
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const clearFilters = () => {
    setSearch('');
    setChannel('');
    setSentiment('');
    setStatus('');
    setPriority('');
    setDateFrom('');
    setDateTo('');
    setTheme('');
  };

  const hasFilters = search || channel || sentiment || status || priority || dateFrom || dateTo || theme;

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    const diffDays = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays} days ago`;
  };

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#FAFAFA]">Inbox</h1>
          <p className="text-[#A1A1AA] mt-1">{total} feedback items</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="text-xs text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors mr-2">
            Simulate Data
          </button>
          <button
            onClick={() => setShowCsvModal(true)}
            className="border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2.5 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] flex items-center gap-2 transition-colors"
          >
            <FileUp className="w-4 h-4" />
            CSV Import
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2.5 text-sm font-medium hover:opacity-90 flex items-center gap-2 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Add Feedback
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#131313] border border-[#2A2A2A] rounded-[14px] p-4 flex flex-wrap gap-4 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-[#71717A]" />
          <input
            type="text"
            placeholder="Search feedback..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] pl-10 pr-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none placeholder:text-[#71717A] transition-colors"
          />
        </div>
        <select value={channel} onChange={e => setChannel(e.target.value)} className="bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none transition-colors">
          <option value="">All Channels</option>
          <option value="Support ticket">Support ticket</option>
          <option value="App store review">App store review</option>
          <option value="NPS survey">NPS survey</option>
          <option value="Sales call note">Sales call note</option>
          <option value="Community post">Community post</option>
          <option value="G2 Review">G2 Review</option>
        </select>
        <select value={sentiment} onChange={e => setSentiment(e.target.value)} className="bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none transition-colors">
          <option value="">All Sentiment</option>
          <option value="POS">Positive</option>
          <option value="NEU">Neutral</option>
          <option value="NEG">Negative</option>
        </select>
        <select value={status} onChange={e => setStatus(e.target.value)} className="bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none transition-colors">
          <option value="">All Statuses</option>
          <option value="NEW">New</option>
          <option value="REVIEWED">Reviewed</option>
          <option value="ACTIONED">Actioned</option>
        </select>
        <select value={priority} onChange={e => setPriority(e.target.value)} className="bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none transition-colors">
          <option value="">All Priorities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </select>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#71717A] shrink-0">From</span>
          <input
            type="date"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            className="bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none [color-scheme:dark] transition-colors"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#71717A] shrink-0">To</span>
          <input
            type="date"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            className="bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none [color-scheme:dark] transition-colors"
          />
        </div>
        {theme && (
          <div className="flex items-center gap-1.5 bg-[#1F1F1F] border border-[#2A2A2A] rounded-[8px] px-2.5 py-2 text-xs text-[#FAFAFA]">
            <span className="text-[#71717A] shrink-0">Theme:</span>
            <span className="truncate max-w-[120px]">{theme}</span>
            <button onClick={() => setTheme('')} className="ml-0.5 text-[#71717A] hover:text-[#FAFAFA] transition-colors shrink-0">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
        {hasFilters && (
          <button onClick={clearFilters} className="text-[#A1A1AA] hover:text-[#FAFAFA] text-sm transition-colors flex items-center gap-1">
            <XCircle className="w-4 h-4" /> Clear
          </button>
        )}
      </div>

      {/* Mutation Error */}
      {mutationError && (
        <div className="bg-[#DC2626]/10 border border-[#DC2626]/20 rounded-[10px] px-4 py-3 text-sm text-[#DC2626]">
          {mutationError}
        </div>
      )}

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="bg-[#1F1F1F] border border-[#2A2A2A] rounded-[10px] px-4 py-2.5 flex items-center justify-between animate-in fade-in slide-in-from-top-4">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-[#FAFAFA]">{selectedIds.size} selected</span>
            <div className="w-px h-4 bg-[#2A2A2A]" />
            <button onClick={() => handleBulkAction('REVIEWED')} className="text-sm text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors">Mark as Reviewed</button>
            <button onClick={() => handleBulkAction('ACTIONED')} className="text-sm text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors">Mark as Actioned</button>
            <button onClick={() => handleBulkAction('DELETE')} className="text-sm text-[#DC2626] hover:text-[#ef4444] transition-colors">Delete selected</button>
          </div>
          <button onClick={() => setSelectedIds(new Set())} className="text-[#71717A] hover:text-[#FAFAFA] p-1 rounded-md hover:bg-[#2A2A2A] transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Table */}
      <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#131313] border-b border-[#2A2A2A] text-[#A1A1AA]">
              <tr>
                <th className="p-4 w-12 font-medium">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === items.length && items.length > 0}
                    onChange={toggleSelectAll}
                    className="rounded-[4px] border-[#2A2A2A] bg-[#111111] text-[#FAFAFA] focus:ring-0 focus:ring-offset-0 w-4 h-4 accent-[#FAFAFA]"
                  />
                </th>
                <th className="p-4 font-medium w-[30%]">Feedback</th>
                <th className="p-4 font-medium">Channel</th>
                <th className="p-4 font-medium">Sentiment</th>
                <th className="p-4 font-medium">Themes</th>
                <th className="p-4 font-medium">Priority</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium w-16"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2A]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-[#A1A1AA]">Loading feedback...</td>
                </tr>
              ) : fetchError ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-[#DC2626]">{fetchError}</td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-[#A1A1AA]">No feedback found matching criteria.</td>
                </tr>
              ) : (
                items.map(item => (
                  <React.Fragment key={item.id}>
                    <tr
                      className={`hover:bg-[#1F1F1F] transition-colors group ${expandedId === item.id ? 'bg-[#1F1F1F]' : ''}`}
                    >
                      <td className="p-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(item.id)}
                          onChange={() => toggleSelect(item.id)}
                          className="rounded-[4px] border-[#2A2A2A] bg-[#111111] text-[#FAFAFA] focus:ring-0 focus:ring-offset-0 w-4 h-4 accent-[#FAFAFA]"
                        />
                      </td>
                      <td className="p-4 cursor-pointer" onClick={() => toggleExpand(item.id)}>
                        <div className="line-clamp-2 text-[#FAFAFA] mb-1">{item.content}</div>
                        <div className="text-xs text-[#71717A]">
                          {item.customerLabel} {item.company && `• ${item.company}`}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center px-2 py-1 rounded-md bg-[#2A2A2A] text-[#FAFAFA] text-xs">
                          {item.channel}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium
                          ${item.sentiment === 'POS' ? 'bg-[#16A34A]/10 text-[#16A34A]' :
                            item.sentiment === 'NEG' ? 'bg-[#DC2626]/10 text-[#DC2626]' :
                              'bg-[#2A2A2A] text-[#A1A1AA]'}`}>
                          {item.sentiment === 'POS' && <CheckCircle2 className="w-3 h-3" />}
                          {item.sentiment === 'NEG' && <AlertTriangle className="w-3 h-3" />}
                          {item.sentiment}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1.5">
                          {/* normalizeTags is a client-side backstop: the API already
                              normalizes, but this guards against any stale cache or
                              fallback mock data that might carry a raw string. */
                            (() => {
                              const tags = normalizeTags(item.tags);
                              return (
                                <>
                                  {tags.slice(0, 2).map(t => (
                                    <span key={t} className="inline-flex items-center px-2 py-0.5 rounded-full border border-[#2A2A2A] text-[#A1A1AA] text-[11px]">
                                      {t}
                                    </span>
                                  ))}
                                  {tags.length > 2 && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-[#2A2A2A] text-[#71717A] text-[11px]">
                                      +{tags.length - 2}
                                    </span>
                                  )}
                                </>
                              );
                            })()}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`text-xs font-medium
                          ${item.priority === 'CRITICAL' ? 'text-[#DC2626]' :
                            item.priority === 'HIGH' ? 'text-[#D97706]' : 'text-[#71717A]'}`}>
                          {item.priority}
                        </span>
                      </td>
                      <td className="p-4">
                        <select
                          value={item.status}
                          onChange={(e) => handleStatusChange(item.id, e.target.value)}
                          className="bg-transparent border-none text-[#FAFAFA] text-sm focus:ring-0 p-0 cursor-pointer"
                        >
                          <option value="NEW" className="bg-[#181818]">New</option>
                          <option value="REVIEWED" className="bg-[#181818]">Reviewed</option>
                          <option value="ACTIONED" className="bg-[#181818]">Actioned</option>
                        </select>
                      </td>
                      <td className="p-4 text-[#71717A] text-xs">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => handleReclassify(item.id)} className="p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] rounded-md hover:bg-[#2A2A2A] transition-colors" title="Reclassify with AI">
                            <Sparkles className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDeleteSingle(item.id)} className="p-1.5 text-[#A1A1AA] hover:text-[#DC2626] rounded-md hover:bg-[#DC2626]/10 transition-colors" title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Expanded Row Content */}
                    {expandedId === item.id && (
                      <tr className="bg-[#111111] border-b border-[#2A2A2A]">
                        <td colSpan={9} className="p-6">
                          <div className="flex gap-8">
                            <div className="flex-1 space-y-4">
                              <div>
                                <h4 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider mb-2">Full Content</h4>
                                <p className="text-[#FAFAFA] leading-relaxed">{item.content}</p>
                              </div>
                              <div className="flex gap-6">
                                <div>
                                  <h4 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider mb-1">Customer</h4>
                                  <p className="text-sm text-[#FAFAFA]">
                                    {item.customerLabel || 'Unknown'}
                                    {item.company && <span className="text-[#A1A1AA]"> at {item.company}</span>}
                                    {item.country && <span className="text-[#71717A]"> ({item.country})</span>}
                                  </p>
                                </div>
                                <div>
                                  <h4 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider mb-1">Source Ref</h4>
                                  <p className="text-sm text-[#FAFAFA]">{item.sourceRef || 'N/A'}</p>
                                </div>
                              </div>
                            </div>
                            <div className="w-[300px] bg-[#181818] border border-[#2A2A2A] rounded-xl p-4 space-y-4">
                              <div className="flex items-center gap-2 text-[#FAFAFA] font-medium">
                                <Sparkles className="w-4 h-4 text-[#D97706]" />
                                AI Analysis
                              </div>
                              <div>
                                <h4 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider mb-1">Feature Area</h4>
                                <p className="text-sm text-[#FAFAFA]">{item.featureArea || 'Unclassified'}</p>
                              </div>
                              <div>
                                <h4 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider mb-1">Rationale</h4>
                                <p className="text-sm text-[#A1A1AA] leading-snug">{item.rationale || 'No rationale provided by AI.'}</p>
                              </div>
                              <div>
                                <h4 className="text-xs font-semibold text-[#71717A] uppercase tracking-wider mb-2">All Tags</h4>
                                <div className="flex flex-wrap gap-1.5">
                                  {normalizeTags(item.tags).map(t => (
                                    <span key={t} className="inline-flex items-center px-2 py-0.5 rounded-full border border-[#2A2A2A] text-[#A1A1AA] text-xs">
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-[#2A2A2A] flex items-center justify-between text-sm">
          <div className="text-[#71717A]">
            Showing <span className="text-[#FAFAFA]">{(page - 1) * 20 + 1}</span> to <span className="text-[#FAFAFA]">{Math.min(page * 20, total)}</span> of <span className="text-[#FAFAFA]">{total}</span> results
          </div>
          <div className="flex items-center gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="border border-[#2A2A2A] text-[#A1A1AA] px-3 py-1.5 rounded-[8px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <button
              disabled={page === totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="border border-[#2A2A2A] text-[#A1A1AA] px-3 py-1.5 rounded-[8px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add Feedback Modal (Shell) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] w-full max-w-lg overflow-hidden flex flex-col">
            <div className="p-5 border-b border-[#2A2A2A] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#FAFAFA]">Add Manual Feedback</h2>
              <button onClick={() => setShowAddModal(false)} className="text-[#71717A] hover:text-[#FAFAFA]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm text-[#A1A1AA] mb-1.5">Feedback Text *</label>
                <textarea
                  rows={4}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] p-3 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none resize-none"
                  placeholder="Paste feedback text here..."
                ></textarea>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-[#A1A1AA] mb-1.5">Customer Name</label>
                  <input type="text" value={newCustomerLabel} onChange={(e) => setNewCustomerLabel(e.target.value)} placeholder="Jane Doe" className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none" />
                </div>
                <div>
                  <label className="block text-sm text-[#A1A1AA] mb-1.5">Company</label>
                  <input type="text" value={newCompany} onChange={(e) => setNewCompany(e.target.value)} placeholder="Acme Corp" className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm text-[#A1A1AA] mb-1.5">Channel</label>
                  <select value={newChannel} onChange={(e) => setNewChannel(e.target.value)} className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none">
                    <option value="Support ticket">Support ticket</option>
                    <option value="App store review">App store review</option>
                    <option value="NPS survey">NPS survey</option>
                    <option value="Sales call note">Sales call note</option>
                    <option value="Community post">Community post</option>
                    <option value="G2 Review">G2 Review</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-[#A1A1AA] mb-1.5">Country</label>
                  <input type="text" value={newCountry} onChange={(e) => setNewCountry(e.target.value)} placeholder="United States" className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none" />
                </div>
                <div>
                  <label className="block text-sm text-[#A1A1AA] mb-1.5">Priority</label>
                  <select value={newPriority} onChange={(e) => setNewPriority(e.target.value)} className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none">
                    <option value="">Auto (AI)</option>
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm text-[#A1A1AA] mb-1.5">Status</label>
                <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none">
                  <option value="NEW">New</option>
                  <option value="REVIEWED">Reviewed</option>
                  <option value="ACTIONED">Actioned</option>
                </select>
              </div>
              {addError && <p className="text-[#DC2626] text-sm">{addError}</p>}
            </div>
            <div className="p-5 border-t border-[#2A2A2A] bg-[#131313] flex justify-end gap-3">
              <button onClick={() => setShowAddModal(false)} className="text-[#A1A1AA] hover:text-[#FAFAFA] px-4 py-2 text-sm">Cancel</button>
              <button onClick={handleAddFeedback} disabled={addingFeedback} className="bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2 text-sm font-medium hover:opacity-90 flex items-center gap-2 disabled:opacity-50">
                {addingFeedback ? <span>Classifying...</span> : <><Sparkles className="w-4 h-4" /> Submit & Classify with AI</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV Import Modal with Preview, Mapping Override, & Failed Rows Download */}
      {showCsvModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] w-full max-w-3xl overflow-hidden flex flex-col my-8 shadow-2xl">
            <div className="p-5 border-b border-[#2A2A2A] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#FAFAFA]" />
                <h2 className="text-lg font-semibold text-[#FAFAFA]">Enterprise CSV Import</h2>
              </div>
              <button onClick={() => setShowCsvModal(false)} className="text-[#71717A] hover:text-[#FAFAFA]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-[#71717A] uppercase tracking-wider mb-2">Paste CSV Content or Upload File</label>
                <textarea
                  rows={4}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] p-3 text-sm text-[#FAFAFA] font-mono focus:border-[#3B3B3B] focus:outline-none resize-none"
                  placeholder="content, channel, company, customer_label, country..."
                ></textarea>
              </div>

              <div className="flex items-center justify-between text-sm pt-1">
                <span className="text-[#71717A] text-xs">Supported: RFC 4180, UTF-8 BOM, Quoted commas, CRLF/LF</span>
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = (ev) => setCsvText(ev.target?.result as string ?? '');
                    reader.readAsText(file);
                  }}
                  className="text-xs text-[#A1A1AA] file:mr-3 file:py-1.5 file:px-3 file:rounded-[8px] file:border-0 file:text-xs file:font-medium file:bg-[#1F1F1F] file:text-[#FAFAFA] hover:file:bg-[#2A2A2A] cursor-pointer"
                />
              </div>

              {/* Status Results Display & Download Failed Rows Button */}
              {csvResult && (
                <div className="bg-[#131313] border border-[#2A2A2A] rounded-[12px] p-4 space-y-3">
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="bg-[#181818] p-2 rounded-[8px]">
                      <span className="block text-[#71717A]">Imported</span>
                      <span className="text-base font-bold text-[#16A34A]">{csvResult.imported ?? 0}</span>
                    </div>
                    <div className="bg-[#181818] p-2 rounded-[8px]">
                      <span className="block text-[#71717A]">Skipped / Dups</span>
                      <span className="text-base font-bold text-[#D97706]">{csvResult.skipped ?? csvResult.duplicates ?? 0}</span>
                    </div>
                    <div className="bg-[#181818] p-2 rounded-[8px]">
                      <span className="block text-[#71717A]">Failed</span>
                      <span className="text-base font-bold text-[#DC2626]">{csvResult.failed ?? 0}</span>
                    </div>
                    <div className="bg-[#181818] p-2 rounded-[8px]">
                      <span className="block text-[#71717A]">Status</span>
                      <span className="text-xs font-semibold text-[#FAFAFA]">Complete</span>
                    </div>
                  </div>

                  {csvResult.failedRows && csvResult.failedRows.length > 0 && (
                    <div className="flex items-center justify-between pt-2 border-t border-[#222222]">
                      <span className="text-xs text-[#DC2626]">{csvResult.failedRows.length} rows failed validation.</span>
                      <button
                        onClick={() => {
                          const csvHeader = "Content,Channel,Error Reason\n";
                          const csvBody = (csvResult.failedRows || []).map((r: any) =>
                            `"${(r.content || '').replace(/"/g, '""')}","${(r.channel || '').replace(/"/g, '""')}","${(r.reason || '').replace(/"/g, '""')}"`
                          ).join("\n");
                          const blob = new Blob([csvHeader + csvBody], { type: 'text/csv;charset=utf-8;' });
                          const url = URL.createObjectURL(blob);
                          const link = document.createElement("a");
                          link.setAttribute("href", url);
                          link.setAttribute("download", `failed_import_rows_${Date.now()}.csv`);
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }}
                        className="border border-[#DC2626]/30 text-[#DC2626] bg-[#DC2626]/10 text-xs px-3 py-1.5 rounded-[8px] hover:bg-[#DC2626]/20 transition-colors"
                      >
                        Download Failed Rows (CSV)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {csvError && (
                <div className="bg-[#DC2626]/10 border border-[#DC2626]/20 rounded-[10px] p-3 text-xs text-[#DC2626] whitespace-pre-wrap font-mono">
                  {csvError}
                </div>
              )}
            </div>

            <div className="p-5 border-t border-[#2A2A2A] bg-[#131313] flex items-center justify-between">
              <span className="text-xs text-[#71717A]">Duplicates based on content & channel are automatically skipped</span>
              <div className="flex gap-3">
                <button onClick={() => setShowCsvModal(false)} disabled={csvImporting} className="text-[#A1A1AA] hover:text-[#FAFAFA] px-4 py-2 text-sm disabled:opacity-50">Cancel</button>
                <button onClick={handleCsvImport} disabled={csvImporting} className="bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
                  {csvImporting ? 'Importing...' : 'Parse & Import CSV'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
