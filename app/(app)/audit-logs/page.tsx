'use client';

import React, { useState, useEffect } from 'react';
import { Shield, Search, ChevronDown, ChevronRight, Activity, Download } from 'lucide-react';

interface AuditLog {
  id: string;
  workspaceId: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: any;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [actionType, setActionType] = useState('');
  const [entityTypeFilter, setEntityTypeFilter] = useState('');
  const [fetchError, setFetchError] = useState('');

  const limit = 25;

  useEffect(() => {
    fetchLogs();
  }, [page, actionType, entityTypeFilter]);

  const fetchLogs = async () => {
    setLoading(true);
    setFetchError('');
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });
      if (actionType) params.append('action', actionType);
      if (entityTypeFilter) params.append('entityType', entityTypeFilter);

      const res = await fetch(`/api/audit?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      } else {
        setFetchError('Failed to load audit logs. Please try again.');
      }
    } catch (error) {
      console.error('Error fetching audit logs', error);
      setFetchError('Network error — could not load audit logs.');
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    const headers = ['Timestamp', 'Action', 'Entity Type', 'Entity ID', 'User', 'IP'];
    const rows = logs.map(log => [
      new Date(log.createdAt).toISOString(),
      log.action,
      log.entityType,
      log.entityId,
      log.user?.name || log.userId,
      log.metadata?.ip_address || 'N/A'
    ]);
    const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'audit_logs.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getActionStyles = (action: string) => {
    if (action.includes('LOGIN') || action.includes('LOGOUT')) {
      return 'text-[#A1A1AA] bg-[#2A2A2A]';
    }
    if (action.includes('CREATE_') || action.includes('INVITE_')) {
      return 'text-[#16A34A] bg-[#16A34A]/10 border border-[#16A34A]/20';
    }
    if (action.includes('UPDATE_') || action.includes('ROLE_')) {
      return 'text-[#D97706] bg-[#D97706]/10 border border-[#D97706]/20';
    }
    if (action.includes('DELETE_') || action.includes('REVOKE_')) {
      return 'text-[#DC2626] bg-[#DC2626]/10 border border-[#DC2626]/20';
    }
    return 'text-[#A1A1AA] bg-[#2A2A2A]/10';
  };

  const filteredLogs = logs.filter(log => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      log.id.toLowerCase().includes(s) ||
      log.entityId.toLowerCase().includes(s) ||
      (log.user?.name || '').toLowerCase().includes(s)
    );
  });

  return (
    <div className="p-8 max-w-[1200px] mx-auto space-y-6 w-full">
      <div className="flex items-start justify-between mb-2">
        <div>
          <h1 className="text-3xl font-bold text-[#FAFAFA] flex items-center gap-3">
            <Shield className="w-8 h-8 text-[#A1A1AA]" />
            Audit Logs
          </h1>
          <p className="text-[#A1A1AA] mt-2">Complete audit trail of workspace actions. Retained for 90 days.</p>
        </div>
        <button 
          onClick={exportCSV}
          className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2.5 text-sm font-medium hover:opacity-90"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="bg-[#131313] border border-[#2A2A2A] rounded-[14px] p-4 flex flex-wrap gap-4 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-[#71717A]" />
          <input 
            type="text" 
            placeholder="Search logs by ID, entity, or user..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] pl-10 pr-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none"
          />
        </div>
        <select 
          value={actionType}
          onChange={(e) => setActionType(e.target.value)}
          className="bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none"
        >
          <option value="">All Actions</option>
          <option value="FEEDBACK_CREATED">Feedback Created</option>
          <option value="FEEDBACK_UPDATED">Feedback Updated</option>
          <option value="FEEDBACK_RECLASSIFIED">Feedback Reclassified</option>
          <option value="FEEDBACK_DELETED">Feedback Deleted</option>
          <option value="REPORT_GENERATED">Report Generated</option>
          <option value="THEMES_CLUSTERED">Themes Clustered</option>
          <option value="WORKSPACE_UPDATED">Workspace Updated</option>
          <option value="PASSWORD_CHANGED">Password Changed</option>
        </select>
        <select 
          value={entityTypeFilter}
          onChange={(e) => setEntityTypeFilter(e.target.value)}
          className="bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none"
        >
          <option value="">All Entities</option>
          <option value="Workspace">Workspace</option>
          <option value="Feedback">Feedback</option>
          <option value="User">User</option>
          <option value="UserInvite">UserInvite</option>
          <option value="ApiKey">ApiKey</option>
        </select>
      </div>

      <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] overflow-hidden">
        {loading ? (
          <div className="p-12 flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-[#2A2A2A] border-t-[#FAFAFA] rounded-full animate-spin"></div>
          </div>
        ) : fetchError ? (
          <div className="p-12 flex flex-col items-center justify-center text-center">
            <p className="text-[#DC2626] text-sm mb-3">{fetchError}</p>
            <button onClick={fetchLogs} className="text-xs text-[#A1A1AA] hover:text-[#FAFAFA] border border-[#2A2A2A] px-3 py-1.5 rounded-[8px] hover:bg-[#1F1F1F] transition-colors">Retry</button>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 bg-[#131313] border border-[#2A2A2A] rounded-full flex items-center justify-center mb-4">
              <Activity className="w-5 h-5 text-[#A1A1AA]" />
            </div>
            <h3 className="text-[#FAFAFA] font-medium mb-1">No audit events</h3>
            <p className="text-[#A1A1AA] text-sm">There are no audit logs matching your criteria.</p>
          </div>
        ) : (
          <>
            <table className="w-full text-left text-sm">
              <thead className="bg-[#131313] border-b border-[#2A2A2A] text-[#A1A1AA]">
                <tr>
                  <th className="p-4 font-medium w-10"></th>
                  <th className="p-4 font-medium">Action</th>
                  <th className="p-4 font-medium">Entity</th>
                  <th className="p-4 font-medium">User</th>
                  <th className="p-4 font-medium">IP</th>
                  <th className="p-4 font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A2A2A]">
                {filteredLogs.map(log => (
                  <React.Fragment key={log.id}>
                    <tr 
                      className="hover:bg-[#1F1F1F] transition-colors cursor-pointer group" 
                      onClick={() => setExpandedRow(expandedRow === log.id ? null : log.id)}
                    >
                      <td className="p-4 text-[#71717A]">
                        {expandedRow === log.id ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-md text-[11px] font-bold tracking-wider ${getActionStyles(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="text-[#FAFAFA]">{log.entityType}</span>
                        <span className="text-[#71717A] ml-2 font-mono text-xs truncate max-w-[120px] inline-block align-bottom" title={log.entityId}>({log.entityId})</span>
                      </td>
                      <td className="p-4 text-[#FAFAFA]">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[#2A2A2A] flex items-center justify-center text-xs font-bold text-[#A1A1AA]">
                            {log.user?.name ? log.user.name[0].toUpperCase() : '?'}
                          </div>
                          <span className="truncate max-w-[120px]">{log.user?.name || log.userId}</span>
                        </div>
                      </td>
                      <td className="p-4 text-[#71717A] font-mono text-xs">
                        {log.metadata?.ip_address || 'N/A'}
                      </td>
                      <td className="p-4 text-[#71717A] font-mono text-xs">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                    {expandedRow === log.id && (
                      <tr className="bg-[#111111]">
                        <td colSpan={6} className="p-6 border-b border-[#2A2A2A]">
                          <div className="bg-[#181818] border border-[#2A2A2A] rounded-xl p-4">
                            <div className="flex items-center gap-2 text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-3">
                              <Activity className="w-4 h-4" />
                              Metadata JSON
                            </div>
                            <pre className="text-xs text-[#A1A1AA] font-mono bg-[#111111] p-3 rounded-[8px] overflow-x-auto border border-[#2A2A2A]">
                              {JSON.stringify(log.metadata, null, 2)}
                            </pre>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
            <div className="p-4 border-t border-[#2A2A2A] flex items-center justify-between text-sm bg-[#131313]">
              <div className="text-[#71717A]">
                Page <span className="text-[#FAFAFA]">{page}</span> of <span className="text-[#FAFAFA]">{totalPages}</span>
                <span className="ml-2">({total} total events)</span>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1} 
                  className="border border-[#2A2A2A] text-[#FAFAFA] px-3 py-1.5 rounded-[8px] hover:bg-[#1F1F1F] disabled:opacity-50 disabled:cursor-not-allowed disabled:text-[#A1A1AA]"
                >
                  Previous
                </button>
                <button 
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="border border-[#2A2A2A] text-[#FAFAFA] px-3 py-1.5 rounded-[8px] hover:bg-[#1F1F1F] disabled:opacity-50 disabled:cursor-not-allowed disabled:text-[#A1A1AA]"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
