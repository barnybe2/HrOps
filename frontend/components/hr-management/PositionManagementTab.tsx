'use client';

import { useEffect, useState } from 'react';
import {
  Briefcase,
  Users,
  TrendingUp,
  ArrowRightLeft,
  Search,
  Filter,
  Plus,
  History,
  Loader2,
  Building2,
} from 'lucide-react';
import {
  getCurrentPositions,
  getPositionHistoryStatistics,
} from '@/services/position-history.service';
import ChangePositionModal from './ChangePositionModal';
import ViewPositionHistoryModal from './ViewPositionHistoryModal';

export default function PositionManagementTab() {
  const [currentPositions, setCurrentPositions] = useState<any[]>([]);
  const [statistics, setStatistics] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Modals
  const [showChangeModal, setShowChangeModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyEmployee, setHistoryEmployee] = useState<any>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [posData, statsData] = await Promise.all([
        getCurrentPositions(),
        getPositionHistoryStatistics(),
      ]);
      setCurrentPositions(posData || []);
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

  const handleChangePosition = (record: any) => {
    setSelectedEmployee(record.employees_employee_position_history_employee_idToemployees);
    setShowChangeModal(true);
  };

  const handleViewHistory = (record: any) => {
    setHistoryEmployee(record.employees_employee_position_history_employee_idToemployees);
    setShowHistoryModal(true);
  };

  const filteredPositions = currentPositions.filter((record) => {
    const employee = record.employees_employee_position_history_employee_idToemployees;
    const searchLower = search.toLowerCase();
    return (
      !search ||
      employee?.full_name?.toLowerCase().includes(searchLower) ||
      employee?.employee_code?.toLowerCase().includes(searchLower) ||
      record.positions?.title?.toLowerCase().includes(searchLower) ||
      record.organization_nodes?.name?.toLowerCase().includes(searchLower)
    );
  });

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getChangeTypeColor = (changeType: string) => {
    switch (changeType) {
      case 'Promotion':
        return { bg: '#dcfce7', color: '#16a34a' };
      case 'Transfer':
        return { bg: '#dbeafe', color: '#2563eb' };
      case 'Demotion':
        return { bg: '#fee2e2', color: '#dc2626' };
      case 'New Hire':
        return { bg: '#f3e8ff', color: '#7c3aed' };
      default:
        return { bg: '#f1f5f9', color: '#475569' };
    }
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
            Position Management
          </h2>
          <p style={{ fontSize: '14px', color: '#64748b', margin: '4px 0 0 0' }}>
            Manage employee positions and track position history
          </p>
        </div>
        <button
          onClick={() => {
            setSelectedEmployee(null);
            setShowChangeModal(true);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 20px',
            borderRadius: '8px',
            backgroundColor: '#0f172a',
            color: '#ffffff',
            fontSize: '13px',
            fontWeight: '700',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <Plus size={16} />
          Change Position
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
          <div style={{ ...iconBoxStyle, backgroundColor: '#f3e8ff' }}>
            <Briefcase size={22} style={{ color: '#7c3aed' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Total Changes</p>
            <h2 style={numberTextStyle}>{statistics?.totalPositionChanges || 0}</h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}>
            <Users size={22} style={{ color: '#2563eb' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Current Positions</p>
            <h2 style={numberTextStyle}>{statistics?.currentPositions || 0}</h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}>
            <TrendingUp size={22} style={{ color: '#16a34a' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Promotions</p>
            <h2 style={numberTextStyle}>{statistics?.promotions || 0}</h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fef3c7' }}>
            <ArrowRightLeft size={22} style={{ color: '#d97706' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Transfers</p>
            <h2 style={numberTextStyle}>{statistics?.transfers || 0}</h2>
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
              placeholder="Search by employee, position, or function..."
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
                {['Employee', 'Position', 'Function', 'Change Type', 'Start Date', 'Actions'].map((header) => (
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
              ) : filteredPositions.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>
                    No position records found
                  </td>
                </tr>
              ) : (
                filteredPositions.map((record) => {
                  const employee = record.employees_employee_position_history_employee_idToemployees;
                  const changeColor = getChangeTypeColor(record.change_type);

                  return (
                    <tr
                      key={record.id}
                      style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s ease' }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#faf5ff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      {/* Employee */}
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            backgroundColor: '#f3e8ff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '13px',
                            fontWeight: '700',
                            color: '#7c3aed',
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
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Briefcase size={14} color="#64748b" />
                          <span style={{ fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                            {record.positions?.title || '-'}
                          </span>
                        </div>
                      </td>

                      {/* Function */}
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Building2 size={14} color="#64748b" />
                          <span style={{ fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                            {record.organization_nodes?.name || '-'}
                          </span>
                        </div>
                      </td>

                      {/* Change Type */}
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          display: 'inline-flex',
                          padding: '5px 12px',
                          borderRadius: '6px',
                          backgroundColor: changeColor.bg,
                          color: changeColor.color,
                          fontSize: '11px',
                          fontWeight: '700',
                        }}>
                          {record.change_type}
                        </span>
                      </td>

                      {/* Start Date */}
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '500', color: '#475569' }}>
                        {formatDate(record.start_date)}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => handleViewHistory(record)}
                            style={actionButtonStyle}
                            title="View History"
                          >
                            <History size={16} color="#2563eb" />
                          </button>
                          <button
                            onClick={() => handleChangePosition(record)}
                            style={actionButtonStyle}
                            title="Change Position"
                          >
                            <ArrowRightLeft size={16} color="#7c3aed" />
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

      {/* Change Position Modal */}
      <ChangePositionModal
        open={showChangeModal}
        selectedEmployee={selectedEmployee}
        onClose={() => {
          setShowChangeModal(false);
          setSelectedEmployee(null);
        }}
        onSuccess={() => {
          setShowChangeModal(false);
          setSelectedEmployee(null);
          loadData();
        }}
      />

      {/* View History Modal */}
      <ViewPositionHistoryModal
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