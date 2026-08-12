'use client';

import { useEffect, useState } from 'react';
import {
  X, Loader2, Send, RefreshCw, CheckCircle2, AlertCircle,
  Clock, UserCheck, Mail, AlertTriangle, Info,
} from 'lucide-react';
import { getInvitedUsers, resendActivationEmail } from '@/services/onboarding.service';

interface InvitedUser {
  id: string;
  username: string;
  email: string | null;
  employeeName: string | null;
  lastActivationSentAt: string | null;
  tokenExpired: boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function PendingActivationsModal({ open, onClose }: Props) {
  const [users, setUsers] = useState<InvitedUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [resendResults, setResendResults] = useState<Record<string, { success: boolean; message: string }>>({});

  useEffect(() => {
    if (open) {
      loadUsers();
      setResendResults({});
    }
  }, [open]);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getInvitedUsers();
      setUsers(result.data || []);
    } catch {
      setError('Failed to load invited users');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (userId: string) => {
    setResendingId(userId);
    setResendResults(prev => {
      const copy = { ...prev };
      delete copy[userId];
      return copy;
    });
    try {
      const result = await resendActivationEmail(userId);
      setResendResults(prev => ({
        ...prev,
        [userId]: { success: true, message: result.message || 'Activation email sent' },
      }));
      setUsers(prev => prev.map(u =>
        u.id === userId ? { ...u, lastActivationSentAt: new Date().toISOString(), tokenExpired: false } : u
      ));
    } catch (e: any) {
      setResendResults(prev => ({
        ...prev,
        [userId]: { success: false, message: e?.response?.data?.message || 'Failed to send' },
      }));
    } finally {
      setResendingId(null);
    }
  };

  const fmtRel = (d: string | null) => {
    if (!d) return 'Never';
    const diff = Date.now() - new Date(d).getTime();
    const m = Math.floor(diff / 60000);
    const h = Math.floor(m / 60);
    const dy = Math.floor(h / 24);
    if (m < 1) return 'Just now';
    if (m < 60) return `${m}m ago`;
    if (h < 24) return `${h}h ago`;
    if (dy < 7) return `${dy}d ago`;
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const expiredCount = users.filter(u => u.tokenExpired).length;

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/45 flex justify-center items-center z-[1000]">
      <div className="bg-white rounded-2xl w-[580px] max-w-[94%] max-h-[94vh] overflow-hidden shadow-2xl flex flex-col">

        {/* Header */}
        <div className="flex justify-between items-center px-7 py-5 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[10px] bg-amber-100 flex items-center justify-center">
              <Send size={18} className="text-amber-600" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 m-0">Pending Activations</h3>
              <p className="text-xs text-slate-500 m-0 mt-0.5">
                Users awaiting account activation ({users.length})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadUsers}
              disabled={loading}
              title="Refresh"
              className={`w-9 h-9 rounded-[10px] border border-slate-200 bg-white flex items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <RefreshCw size={14} className={`text-slate-400 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-[10px] border border-slate-200 bg-white flex items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors"
            >
              <X size={18} className="text-slate-400" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto px-7 py-7">
          {loading ? (
            <div className="flex items-center justify-center gap-2.5 py-16 text-slate-400">
              <Loader2 size={18} className="animate-spin text-blue-500" /> Loading invited users...
            </div>
          ) : error ? (
            <div className="py-12 text-center">
              <AlertCircle size={32} className="text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-red-500 font-semibold m-0">{error}</p>
            </div>
          ) : users.length === 0 ? (
            <div className="py-16 text-center">
              <UserCheck size={40} className="text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-600 m-0 mb-1">No Pending Activations</p>
              <p className="text-xs text-slate-400 m-0">All user accounts have been activated</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {/* Info box */}
              <div className="flex gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200 mb-2">
                <Info size={15} className="text-blue-600 mt-0.5 shrink-0" />
                <p className="text-xs text-blue-700 leading-relaxed m-0">
                  Click <strong>Resend</strong> to send a new activation email. Expired links require resending before the user can activate their account.
                </p>
              </div>

              {users.map(user => {
                const isResending = resendingId === user.id;
                const result = resendResults[user.id];

                return (
                  <div
                    key={user.id}
                    className={`rounded-xl border overflow-hidden ${user.tokenExpired ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200 bg-white'}`}
                  >
                    <div className="flex items-center gap-3 p-4">
                      {/* Avatar */}
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${user.tokenExpired ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}
                      >
                        {user.username.substring(0, 2).toUpperCase()}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="m-0 text-sm font-semibold text-slate-900 font-mono">
                            {user.username}
                          </p>
                          {user.tokenExpired && (
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-800 flex items-center gap-1">
                              <AlertTriangle size={8} /> EXPIRED
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-1 flex-wrap">
                          <span className="text-[11px] text-slate-500 flex items-center gap-1">
                            <Clock size={10} /> Sent: {fmtRel(user.lastActivationSentAt)}
                          </span>
                          {user.email && (
                            <span className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Mail size={10} /> {user.email}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Resend button */}
                      <button
                        onClick={() => handleResend(user.id)}
                        disabled={isResending}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold border-none cursor-pointer transition-colors shrink-0 ${
                          isResending
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : user.tokenExpired
                            ? 'bg-amber-500 text-white hover:bg-amber-600'
                            : 'bg-[#0a0f1a] text-white hover:bg-slate-800'
                        }`}
                      >
                        {isResending ? (
                          <><Loader2 size={12} className="animate-spin" /> Sending...</>
                        ) : (
                          <><Send size={12} /> Resend</>
                        )}
                      </button>
                    </div>

                    {/* Result message */}
                    {result && (
                      <div
                        className={`px-4 py-2.5 border-t flex items-center gap-2 ${
                          result.success
                            ? 'bg-green-50 border-green-200'
                            : 'bg-red-50 border-red-200'
                        }`}
                      >
                        {result.success ? (
                          <CheckCircle2 size={13} className="text-green-600" />
                        ) : (
                          <AlertCircle size={13} className="text-red-500" />
                        )}
                        <p
                          className={`m-0 text-xs font-semibold ${
                            result.success ? 'text-green-700' : 'text-red-600'
                          }`}
                        >
                          {result.message}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center px-7 py-5 border-t border-slate-200 shrink-0 bg-slate-50/80">
          <p className="text-xs text-slate-500 m-0">
            {expiredCount > 0
              ? <span className="text-amber-600 font-semibold">{expiredCount} expired — resend required</span>
              : 'All activation links are active'}
          </p>
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg bg-white text-slate-800 text-sm font-bold border border-slate-300 cursor-pointer hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}