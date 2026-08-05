'use client';

import { useEffect, useState } from 'react';
import {
  DollarSign,
  Users,
  TrendingUp,
  Search,
  Filter,
  Plus,
  Pencil,
  History,
  Ban,
  Loader2,
} from 'lucide-react';
import {
  getActiveCompensations,
  getCompensationStatistics,
  deactivateCompensation,
} from '@/services/compensation.service';
import CreateCompensationModal from './CreateCompensationModal';
import ViewSalaryHistoryModal from './ViewSalaryHistoryModal';

export default function SalaryManagementTab() {
  const [compensations, setCompensations] = useState<any[]>([]);
  const [statistics, setStatistics] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCompensation, setEditingCompensation] = useState<any>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [compData, statsData] = await Promise.all([
        getActiveCompensations(),
        getCompensationStatistics(),
      ]);
      setCompensations(compData || []);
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

  const handleDeactivate = async (id: string) => {
    if (!confirm('Are you sure you want to deactivate this salary record?')) return;

    setLoadingId(id);
    try {
      await deactivateCompensation(id);
      await loadData();
    } catch (error) {
      console.error('Failed to deactivate:', error);
      alert('Failed to deactivate salary. Please try again.');
    } finally {
      setLoadingId(null);
    }
  };

  const handleEdit = (comp: any) => {
    setEditingCompensation(comp);
    setShowCreateModal(true);
  };

  const handleViewHistory = (comp: any) => {
    setSelectedEmployee(comp.employees_employee_compensation_employee_idToemployees);
    setShowHistoryModal(true);
  };

  const filteredCompensations = compensations.filter((comp) => {
    const employee = comp.employees_employee_compensation_employee_idToemployees;
    const searchLower = search.toLowerCase();
    return (
      !search ||
      employee?.full_name?.toLowerCase().includes(searchLower) ||
      employee?.employee_code?.toLowerCase().includes(searchLower) ||
      employee?.email?.toLowerCase().includes(searchLower)
    );
  });

  const formatCurrency = (amount: number, currency: string = 'ETB') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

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
    fontSize: '24px',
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
            Salary Management
          </h2>
          <p style={{ fontSize: '14px', color: '#64748b', margin: '4px 0 0 0' }}>
            Manage employee compensations and salary records
          </p>
        </div>
        <button
          onClick={() => {
            setEditingCompensation(null);
            setShowCreateModal(true);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 20px',
            borderRadius: '8px',
            backgroundColor: '#16a34a',
            color: '#ffffff',
            fontSize: '13px',
            fontWeight: '700',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <Plus size={16} />
          Assign Salary
        </button>
      </div>

      {/* Statistics Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '16px',
        marginBottom: '20px',
      }}>
        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}>
            <Users size={22} style={{ color: '#2563eb' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Employees with Salary</p>
            <h2 style={numberTextStyle}>{statistics?.totalEmployeesWithSalary || 0}</h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}>
            <DollarSign size={22} style={{ color: '#16a34a' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Total Payroll</p>
            <h2 style={{ ...numberTextStyle, fontSize: '20px' }}>
              {formatCurrency(statistics?.totalSalary || 0)}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fef3c7' }}>
            <TrendingUp size={22} style={{ color: '#d97706' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Average Salary</p>
            <h2 style={{ ...numberTextStyle, fontSize: '20px' }}>
              {formatCurrency(statistics?.avgSalary || 0)}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#f3e8ff' }}>
            <DollarSign size={22} style={{ color: '#7c3aed' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Max Salary</p>
            <h2 style={{ ...numberTextStyle, fontSize: '20px' }}>
              {formatCurrency(statistics?.maxSalary || 0)}
            </h2>
          </div>
        </div>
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <Filter size={16} style={{ color: '#000000' }} />
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#000000', margin: 0 }}>
            Search & Filter
          </h3>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={16} />
            <input
              type="text"
              placeholder="Search by employee name, code, or email..."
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
      </div>

      {/* Table */}
      <div style={{
        position: 'relative',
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
                {['Employee', 'Position', 'Basic Salary', 'Effective From', 'Reason', 'Actions'].map((header) => (
                  <th
                    key={header}
                    style={{
                      padding: '14px 20px',
                      textAlign: 'left',
                      fontSize: '11px',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      color: '#ffffff',
                    }}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>
                    <Loader2 size={24} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                    Loading...
                  </td>
                </tr>
              ) : filteredCompensations.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>
                    No salary records found
                  </td>
                </tr>
              ) : (
                filteredCompensations.map((comp) => {
                  const employee = comp.employees_employee_compensation_employee_idToemployees;
                  return (
                    <tr
                      key={comp.id}
                      style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s ease' }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f0fdf4'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      {/* Employee */}
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            backgroundColor: '#dcfce7',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '13px',
                            fontWeight: '700',
                            color: '#16a34a',
                            flexShrink: 0,
                          }}>
                            {employee?.first_name?.[0]}{employee?.last_name?.[0]}
                          </div>
                          <div>
                            <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                              {employee?.full_name}
                            </p>
                            <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#64748b' }}>
                              {employee?.employee_code}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Position */}
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                        {employee?.positions?.title || '-'}
                      </td>

                      {/* Basic Salary */}
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          fontSize: '14px',
                          fontWeight: '700',
                          color: '#16a34a',
                        }}>
                          {formatCurrency(Number(comp.basic_salary), comp.currency)}
                        </span>
                      </td>

                      {/* Effective From */}
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '500', color: '#475569' }}>
                        {formatDate(comp.effective_from)}
                      </td>

                      {/* Reason */}
                      <td style={{ padding: '14px 20px' }}>
                        {comp.change_reason ? (
                          <span style={{
                            display: 'inline-flex',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            backgroundColor: '#dbeafe',
                            color: '#1e40af',
                            fontSize: '11px',
                            fontWeight: '600',
                          }}>
                            {comp.change_reason}
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '12px' }}>-</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => handleViewHistory(comp)}
                            style={actionButtonStyle}
                            title="View History"
                          >
                            <History size={16} color="#2563eb" />
                          </button>
                          <button
                            onClick={() => handleEdit(comp)}
                            style={actionButtonStyle}
                            title="Edit"
                          >
                            <Pencil size={16} color="#d97706" />
                          </button>
                          <button
                            onClick={() => handleDeactivate(comp.id)}
                            style={{
                              ...actionButtonStyle,
                              opacity: loadingId === comp.id ? 0.6 : 1,
                              cursor: loadingId === comp.id ? 'not-allowed' : 'pointer',
                            }}
                            title="Deactivate"
                            disabled={loadingId === comp.id}
                          >
                            {loadingId === comp.id ? (
                              <Loader2 size={16} color="#6b7280" className="animate-spin" />
                            ) : (
                              <Ban size={16} color="#dc2626" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <CreateCompensationModal
        open={showCreateModal}
        compensation={editingCompensation}
        onClose={() => {
          setShowCreateModal(false);
          setEditingCompensation(null);
        }}
        onSuccess={() => {
          setShowCreateModal(false);
          setEditingCompensation(null);
          loadData();
        }}
      />

      {/* History Modal */}
      <ViewSalaryHistoryModal
        open={showHistoryModal}
        employee={selectedEmployee}
        onClose={() => {
          setShowHistoryModal(false);
          setSelectedEmployee(null);
        }}
      />
    </div>
  );
}