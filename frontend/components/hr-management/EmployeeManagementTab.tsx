'use client';

import { useEffect, useState } from 'react';
import {
  Users,
  Tag,
  FileText,
  Search,
  Filter,
  Plus,
  Pencil,
  Trash2,
  UserCog,
  History,
  Loader2,
} from 'lucide-react';
import {
  getAllStatuses,
  getEmployeesWithStatus,
  getEmployeeManagementStatistics,
  deleteStatus,
} from '@/services/employee-management.service';
import CreateStatusModal from './CreateStatusModal';
import AssignStatusModal from './AssignStatusModal';
import ViewEmployeeHistoryModal from './ViewEmployeeHistoryModal';

type SubTab = 'statuses' | 'employees' | 'history';

export default function EmployeeManagementTab() {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('statuses');
  const [statuses, setStatuses] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [allHistory, setAllHistory] = useState<any[]>([]);
  const [statistics, setStatistics] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Modals
  const [showCreateStatusModal, setShowCreateStatusModal] = useState(false);
  const [editingStatus, setEditingStatus] = useState<any>(null);
  const [showAssignStatusModal, setShowAssignStatusModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyEmployee, setHistoryEmployee] = useState<any>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [statusData, empData, statsData] = await Promise.all([
        getAllStatuses(),
        getEmployeesWithStatus(),
        getEmployeeManagementStatistics(),
      ]);
      setStatuses(statusData || []);
      setEmployees(empData || []);
      setStatistics(statsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteStatus = async (id: string) => {
    if (!confirm('Are you sure you want to delete this status?')) return;
    setDeletingId(id);
    try {
      await deleteStatus(id);
      await loadData();
    } catch (error: any) {
      console.error('Failed to delete:', error);
      alert(error?.response?.data?.message || 'Failed to delete status.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleAssignStatus = (emp: any) => {
    setSelectedEmployee(emp);
    setShowAssignStatusModal(true);
  };

  const handleViewHistory = (emp: any) => {
    setHistoryEmployee(emp);
    setShowHistoryModal(true);
  };

  // Filtered data
  const filteredStatuses = statuses.filter((s) =>
    !search ||
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.code?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredEmployees = employees.filter((emp) =>
    !search ||
    emp.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    emp.employee_code?.toLowerCase().includes(search.toLowerCase()) ||
    emp.email?.toLowerCase().includes(search.toLowerCase()) ||
    emp.employee_statuses?.name?.toLowerCase().includes(search.toLowerCase())
  );

  const cardStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px 20px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#f0f7ff',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  };

  const iconBoxStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    flexShrink: 0,
  };

  const labelTextStyle = {
    fontSize: '12px',
    fontWeight: '700',
    color: '#1e293b',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.03em',
    lineHeight: 1,
    margin: 0,
  };

  const numberTextStyle = {
    fontSize: '28px',
    fontWeight: '900',
    color: '#0a0f1a',
    lineHeight: 1,
    margin: '6px 0 0 0',
  };

  const actionButtonStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  };

  return (
    <div>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px',
      }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0a0f1a', margin: 0 }}>
            Employee Management
          </h2>
          <p style={{ fontSize: '14px', color: '#64748b', margin: '4px 0 0 0' }}>
            Manage employee statuses and view status history
          </p>
        </div>
      </div>

      {/* Statistics */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '16px',
        marginBottom: '20px',
      }}>
        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fef3c7' }}>
            <Users size={22} style={{ color: '#d97706' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Total Employees</p>
            <h2 style={numberTextStyle}>{statistics?.totalEmployees || 0}</h2>
          </div>
        </div>
        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fce7f3' }}>
            <Tag size={22} style={{ color: '#db2777' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Active Statuses</p>
            <h2 style={numberTextStyle}>{statistics?.totalStatuses || 0}</h2>
          </div>
        </div>
        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#e0e7ff' }}>
            <FileText size={22} style={{ color: '#4f46e5' }} />
          </div>
          <div>
            <p style={labelTextStyle}>History Records</p>
            <h2 style={numberTextStyle}>{statistics?.totalHistoryRecords || 0}</h2>
          </div>
        </div>
      </div>

      {/* Sub Tabs */}
      <div style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '6px',
        display: 'inline-flex',
        gap: '6px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        alignSelf: 'flex-start',
        marginBottom: '20px',
      }}>
        <button
          onClick={() => { setActiveSubTab('statuses'); setSearch(''); }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '10px 18px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: '700',
            border: 'none',
            cursor: 'pointer',
            backgroundColor: activeSubTab === 'statuses' ? '#0a0f1a' : 'transparent',
            color: activeSubTab === 'statuses' ? '#ffffff' : '#475569',
          }}
        >
          <Tag size={14} />
          Statuses
        </button>
        <button
          onClick={() => { setActiveSubTab('employees'); setSearch(''); }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '10px 18px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: '700',
            border: 'none',
            cursor: 'pointer',
            backgroundColor: activeSubTab === 'employees' ? '#0a0f1a' : 'transparent',
            color: activeSubTab === 'employees' ? '#ffffff' : '#475569',
          }}
        >
          <Users size={14} />
          Employees
        </button>
      </div>

      {/* Filters */}
      <div style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '20px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={16} style={{ color: '#000000' }} />
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#000000', margin: 0 }}>
              Search & Filter
            </h3>
          </div>
          {activeSubTab === 'statuses' && (
            <button
              onClick={() => {
                setEditingStatus(null);
                setShowCreateStatusModal(true);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                borderRadius: '8px',
                backgroundColor: '#f59e0b',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: '700',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <Plus size={14} />
              Create Status
            </button>
          )}
          {activeSubTab === 'employees' && (
            <button
              onClick={() => {
                setSelectedEmployee(null);
                setShowAssignStatusModal(true);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                borderRadius: '8px',
                backgroundColor: '#f59e0b',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: '700',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <UserCog size={14} />
              Assign Status
            </button>
          )}
        </div>
        <div style={{ position: 'relative' }}>
          <Search style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={16} />
          <input
            type="text"
            placeholder={activeSubTab === 'statuses' ? 'Search by name or code...' : 'Search by name, code, email, or status...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              padding: '10px 12px 10px 40px',
              fontSize: '13px',
              fontWeight: '500',
              color: '#000000',
              outline: 'none',
              backgroundColor: '#ffffff',
              boxSizing: 'border-box',
            }}
          />
        </div>
      </div>

      {/* ==================== STATUSES TABLE ==================== */}
      {activeSubTab === 'statuses' && (
        <div style={{
          overflow: 'hidden',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          backgroundColor: '#ffffff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Name', 'Code', 'Description', 'Status', 'Actions'].map((h) => (
                    <th key={h} style={{
                      padding: '14px 20px',
                      textAlign: 'left',
                      fontSize: '11px',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      color: '#ffffff',
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', color: '#64748b' }}>
                      Loading...
                    </td>
                  </tr>
                ) : filteredStatuses.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', color: '#64748b' }}>
                      No statuses found
                    </td>
                  </tr>
                ) : (
                  filteredStatuses.map((s) => (
                    <tr
                      key={s.id}
                      style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s' }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#fffbeb'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                        {s.name}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          padding: '4px 8px',
                          borderRadius: '6px',
                          backgroundColor: '#f1f5f9',
                          fontSize: '12px',
                          fontWeight: '600',
                          color: '#475569',
                          fontFamily: 'monospace',
                        }}>
                          {s.code}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px', fontSize: '13px', color: '#64748b' }}>
                        {s.description || '-'}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          padding: '5px 12px',
                          borderRadius: '9999px',
                          backgroundColor: s.is_active ? '#059669' : '#dc2626',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#ffffff',
                        }}>
                          {s.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => {
                              setEditingStatus(s);
                              setShowCreateStatusModal(true);
                            }}
                            style={actionButtonStyle}
                            title="Edit"
                          >
                            <Pencil size={16} color="#d97706" />
                          </button>
                          <button
                            onClick={() => handleDeleteStatus(s.id)}
                            style={{
                              ...actionButtonStyle,
                              opacity: deletingId === s.id ? 0.6 : 1,
                              cursor: deletingId === s.id ? 'not-allowed' : 'pointer',
                            }}
                            title="Delete"
                            disabled={deletingId === s.id}
                          >
                            {deletingId === s.id ? (
                              <Loader2 size={16} color="#6b7280" className="animate-spin" />
                            ) : (
                              <Trash2 size={16} color="#dc2626" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== EMPLOYEES TABLE ==================== */}
      {activeSubTab === 'employees' && (
        <div style={{
          overflow: 'hidden',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          backgroundColor: '#ffffff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Employee', 'Code', 'Position', 'Current Status', 'Actions'].map((h) => (
                    <th key={h} style={{
                      padding: '14px 20px',
                      textAlign: 'left',
                      fontSize: '11px',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      color: '#ffffff',
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', color: '#64748b' }}>
                      Loading...
                    </td>
                  </tr>
                ) : filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', color: '#64748b' }}>
                      No employees found
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((emp) => (
                    <tr
                      key={emp.id}
                      style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s' }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#fffbeb'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            backgroundColor: '#fef3c7',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '13px',
                            fontWeight: '700',
                            color: '#d97706',
                            flexShrink: 0,
                          }}>
                            {emp.first_name?.[0]}{emp.last_name?.[0]}
                          </div>
                          <div>
                            <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                              {emp.full_name || `${emp.first_name} ${emp.last_name}`}
                            </p>
                            {emp.email && (
                              <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#64748b' }}>
                                {emp.email}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          padding: '4px 8px',
                          borderRadius: '6px',
                          backgroundColor: '#f1f5f9',
                          fontSize: '12px',
                          fontWeight: '600',
                          color: '#475569',
                          fontFamily: 'monospace',
                        }}>
                          {emp.employee_code}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                        {emp.positions?.title || '-'}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          display: 'inline-flex',
                          padding: '5px 12px',
                          borderRadius: '9999px',
                          backgroundColor: '#fbbf24',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#ffffff',
                        }}>
                          {emp.employee_statuses?.name || 'Unknown'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => handleViewHistory(emp)}
                            style={actionButtonStyle}
                            title="View History"
                          >
                            <History size={16} color="#2563eb" />
                          </button>
                          <button
                            onClick={() => handleAssignStatus(emp)}
                            style={actionButtonStyle}
                            title="Change Status"
                          >
                            <UserCog size={16} color="#d97706" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create/Edit Status Modal */}
      <CreateStatusModal
        open={showCreateStatusModal}
        status={editingStatus}
        onClose={() => {
          setShowCreateStatusModal(false);
          setEditingStatus(null);
        }}
        onSuccess={() => {
          setShowCreateStatusModal(false);
          setEditingStatus(null);
          loadData();
        }}
      />

      {/* Assign Status Modal */}
      <AssignStatusModal
        open={showAssignStatusModal}
        selectedEmployee={selectedEmployee}
        onClose={() => {
          setShowAssignStatusModal(false);
          setSelectedEmployee(null);
        }}
        onSuccess={() => {
          setShowAssignStatusModal(false);
          setSelectedEmployee(null);
          loadData();
        }}
      />

      {/* View Employee History Modal */}
      <ViewEmployeeHistoryModal
        open={showHistoryModal}
        employee={historyEmployee}
        onClose={() => {
          setShowHistoryModal(false);
          setHistoryEmployee(null);
        }}
      />
    </div>
  );
}