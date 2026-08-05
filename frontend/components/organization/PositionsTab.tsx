'use client';

import { useEffect, useState } from 'react';
import {
  getPositions,
  createPosition,
  updatePosition,
  activatePosition,
  deactivatePosition,
} from '@/services/positions.service';
import {
  Briefcase,
  CheckCircle,
  XCircle,
  Plus,
  X,
  Pencil,
  Lock,
  Unlock,
  Loader2,
  Crown,
  UserCog,
  Users,
} from 'lucide-react';

// =========================
// ABBREVIATION GENERATOR
// =========================
const FILLER_WORDS = ['of', 'the', 'and', 'in', 'for', 'a', 'an', 'to', 'at', 'by', 'on', 'with'];

function generateAbbreviation(title: string): string {
  const cleaned = title.trim().replace(/[^a-zA-Z\s]/g, '');
  const words = cleaned
    .split(/\s+/)
    .filter((w) => w.length > 0)
    .filter((w) => !FILLER_WORDS.includes(w.toLowerCase()));

  if (words.length === 0) return '';

  if (words.length === 1) {
    // Single word: first 3 characters
    // "Manager" → "MAN", "Director" → "DIR"
    return words[0].substring(0, 3).toUpperCase();
  }

  if (words.length === 2) {
    // Two words: first 2 chars of word1 + first char of word2
    // "Software Engineer" → "SWE", "Human Resources" → "HUR"
    return (words[0].substring(0, 2) + words[1].substring(0, 1)).toUpperCase();
  }

  // Three or more words: first letter of each word
  // "Chief Executive Officer" → "CEO"
  // "Head of Human Capital" → "HHC" (after filtering "of")
  return words.map((w) => w.charAt(0)).join('').toUpperCase();
}

export default function PositionsTab() {
  const [data, setData] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [hierarchyRank, setHierarchyRank] = useState('');
  const [description, setDescription] = useState('');
  const [isManagerial, setIsManagerial] = useState(false);
  const [isExecutive, setIsExecutive] = useState(false);
  const [allowedHeadcount, setAllowedHeadcount] = useState('1');

  const loadData = async () => {
    try {
      const result = await getPositions();
      setData(result);
    } catch (error) {
      console.error('Failed to load positions:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handle title change — always regenerate abbreviation
  const handleTitleChange = (value: string) => {
    setTitle(value);
    setCode(generateAbbreviation(value));
  };

  // =========================
  // OPEN CREATE MODAL
  // =========================
  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setCode('');
    setGradeLevel('');
    setHierarchyRank('');
    setDescription('');
    setIsManagerial(false);
    setIsExecutive(false);
    setAllowedHeadcount('1');
    setShowModal(true);
  };

  // =========================
  // OPEN EDIT MODAL
  // =========================
  const openEditModal = (item: any) => {
    setEditingItem(item);
    setTitle(item.title || '');
    setCode(item.code || '');
    setGradeLevel(item.grade_level || '');
    setHierarchyRank(item.hierarchy_rank?.toString() || '');
    setDescription(item.description || '');
    setIsManagerial(item.is_managerial || false);
    setIsExecutive(item.is_executive || false);
    setAllowedHeadcount(item.allowed_headcount?.toString() || '1');
    setShowModal(true);
  };

  // =========================
  // CLOSE MODAL
  // =========================
  const closeModal = () => {
    setShowModal(false);
    setEditingItem(null);
    setTitle('');
    setCode('');
    setGradeLevel('');
    setHierarchyRank('');
    setDescription('');
    setIsManagerial(false);
    setIsExecutive(false);
    setAllowedHeadcount('1');
  };

  // =========================
  // HANDLE SAVE
  // =========================
  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      const payload = {
        title,
        code: code || null,
        description: description || null,
        hierarchy_rank: parseInt(hierarchyRank) || 1,
        grade_level: gradeLevel || null,
        is_managerial: isManagerial,
        is_executive: isExecutive,
        allowed_headcount: parseInt(allowedHeadcount) || 1,
      };

      if (editingItem) {
        await updatePosition(editingItem.id, payload);
      } else {
        await createPosition(payload);
      }

      await loadData();
      closeModal();
    } catch (error: any) {
      console.error('Failed to save:', error);
      alert(error?.response?.data?.message || 'Failed to save. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // =========================
  // HANDLE TOGGLE STATUS
  // =========================
  const handleToggleStatus = async (item: any) => {
    setLoadingId(item.id);
    try {
      if (item.is_active) {
        await deactivatePosition(item.id);
      } else {
        await activatePosition(item.id);
      }
      await loadData();
    } catch (error) {
      console.error('Failed to toggle status:', error);
      alert('Failed to update status. Please try again.');
    } finally {
      setLoadingId(null);
    }
  };

  const activeCount = data.filter((d) => d.is_active).length;
  const inactiveCount = data.filter((d) => !d.is_active).length;
  const managerialCount = data.filter((d) => d.is_managerial).length;
  const totalHeadcount = data.reduce((sum, d) => sum + (d.allowed_headcount || 1), 0);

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
        alignItems: 'flex-start',
        marginBottom: '20px'
      }}>
        <div>
          <h1 style={{
            fontSize: '28px',
            fontWeight: '900',
            color: '#0a0f1a',
            margin: 0
          }}>
            Positions
          </h1>
          <p style={{
            fontSize: '14px',
            color: '#334155',
            fontWeight: '500',
            marginTop: '4px',
            margin: '4px 0 0 0'
          }}>
            Manage organizational positions, grades, hierarchy levels, and headcount.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 24px',
            borderRadius: '8px',
            backgroundColor: '#0f172a',
            color: '#ffffff',
            fontSize: '13px',
            fontWeight: '700',
            border: 'none',
            cursor: 'pointer',
            whiteSpace: 'nowrap'
          }}
        >
          <Plus size={16} />
          New Position
        </button>
      </div>

      {/* Summary Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        gap: '16px',
        marginBottom: '20px'
      }}>
        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}>
            <Briefcase size={22} style={{ color: '#2563eb' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Total</p>
            <h2 style={numberTextStyle}>{data.length}</h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}>
            <CheckCircle size={22} style={{ color: '#16a34a' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Active</p>
            <h2 style={numberTextStyle}>{activeCount}</h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fee2e2' }}>
            <XCircle size={22} style={{ color: '#dc2626' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Inactive</p>
            <h2 style={numberTextStyle}>{inactiveCount}</h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fef3c7' }}>
            <UserCog size={22} style={{ color: '#d97706' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Managerial</p>
            <h2 style={numberTextStyle}>{managerialCount}</h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#cffafe' }}>
            <Users size={22} style={{ color: '#0891b2' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Headcount</p>
            <h2 style={numberTextStyle}>{totalHeadcount}</h2>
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
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                {['Title', 'Code', 'Grade', 'Rank', 'Headcount', 'Type', 'Status', 'Actions'].map((header) => (
                  <th
                    key={header}
                    style={{
                      padding: '14px 20px',
                      textAlign: 'left',
                      fontSize: '11px',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      color: '#ffffff'
                    }}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {data.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    style={{
                      padding: '48px 20px',
                      textAlign: 'center',
                      fontSize: '14px',
                      fontWeight: '500',
                      color: '#64748b'
                    }}
                  >
                    No positions found
                  </td>
                </tr>
              ) : (
                data.map((item) => {
                  const currentHeadcount = item.current_headcount || 0;
                  const allowedHc = item.allowed_headcount || 1;
                  const headcountPercentage = Math.min((currentHeadcount / allowedHc) * 100, 100);
                  const isOverCapacity = currentHeadcount > allowedHc;
                  const isAtCapacity = currentHeadcount === allowedHc;

                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: '1px solid #e2e8f0',
                        transition: 'background-color 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#dbeafe';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      {/* Title */}
                      <td style={{
                        padding: '14px 20px',
                        fontSize: '13px',
                        fontWeight: '600',
                        color: '#1f2937'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            backgroundColor: item.is_executive ? '#ede9fe' : item.is_managerial ? '#fef3c7' : '#dbeafe',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            {item.is_executive ? (
                              <Crown size={16} color="#7c3aed" />
                            ) : item.is_managerial ? (
                              <UserCog size={16} color="#d97706" />
                            ) : (
                              <Briefcase size={16} color="#2563eb" />
                            )}
                          </div>
                          <div>
                            <p style={{ margin: 0, fontWeight: '600' }}>{item.title}</p>
                            {item.description && (
                              <p style={{
                                margin: '2px 0 0 0',
                                fontSize: '11px',
                                color: '#64748b',
                                fontWeight: '500',
                                maxWidth: '200px',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}>
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Code */}
                      <td style={{
                        padding: '14px 20px',
                        fontSize: '13px',
                        fontWeight: '600',
                        color: '#1f2937'
                      }}>
                        {item.code ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            borderRadius: '6px',
                            backgroundColor: '#f1f5f9',
                            padding: '4px 8px',
                            fontSize: '12px',
                            fontWeight: '600',
                            color: '#475569',
                            fontFamily: 'monospace'
                          }}>
                            {item.code}
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>-</span>
                        )}
                      </td>

                      {/* Grade Level */}
                      <td style={{
                        padding: '14px 20px',
                        fontSize: '13px',
                        fontWeight: '600',
                        color: '#1f2937'
                      }}>
                        {item.grade_level ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            borderRadius: '9999px',
                            backgroundColor: '#8b5cf6',
                            padding: '4px 10px',
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#ffffff'
                          }}>
                            {item.grade_level}
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>-</span>
                        )}
                      </td>

                      {/* Hierarchy Rank */}
                      <td style={{
                        padding: '14px 20px',
                        fontSize: '13px',
                        fontWeight: '600',
                        color: '#1f2937'
                      }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          backgroundColor: '#0c4a6e',
                          fontSize: '12px',
                          fontWeight: '700',
                          color: '#ffffff'
                        }}>
                          {item.hierarchy_rank}
                        </span>
                      </td>

                      {/* Headcount */}
                      <td style={{
                        padding: '14px 20px',
                        fontSize: '13px',
                        fontWeight: '600',
                        color: '#1f2937'
                      }}>
                        <div style={{ minWidth: '100px' }}>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            marginBottom: '4px'
                          }}>
                            <Users size={14} color={isOverCapacity ? '#dc2626' : isAtCapacity ? '#d97706' : '#0891b2'} />
                            <span style={{
                              fontSize: '12px',
                              fontWeight: '700',
                              color: isOverCapacity ? '#dc2626' : isAtCapacity ? '#d97706' : '#1f2937'
                            }}>
                              {currentHeadcount} / {allowedHc}
                            </span>
                            {isOverCapacity && (
                              <span style={{
                                fontSize: '9px',
                                fontWeight: '700',
                                color: '#ffffff',
                                backgroundColor: '#dc2626',
                                padding: '2px 6px',
                                borderRadius: '4px'
                              }}>
                                OVER
                              </span>
                            )}
                          </div>
                          <div style={{
                            width: '100%',
                            height: '6px',
                            backgroundColor: '#e2e8f0',
                            borderRadius: '3px',
                            overflow: 'hidden'
                          }}>
                            <div style={{
                              width: `${headcountPercentage}%`,
                              height: '100%',
                              backgroundColor: isOverCapacity ? '#dc2626' : isAtCapacity ? '#d97706' : '#0891b2',
                              borderRadius: '3px',
                              transition: 'width 0.3s ease'
                            }} />
                          </div>
                        </div>
                      </td>

                      {/* Type */}
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {item.is_executive && (
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              borderRadius: '9999px',
                              backgroundColor: '#7c3aed',
                              padding: '4px 10px',
                              fontSize: '10px',
                              fontWeight: '700',
                              color: '#ffffff'
                            }}>
                              <Crown size={10} />
                              Executive
                            </span>
                          )}
                          {item.is_managerial && (
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              borderRadius: '9999px',
                              backgroundColor: '#d97706',
                              padding: '4px 10px',
                              fontSize: '10px',
                              fontWeight: '700',
                              color: '#ffffff'
                            }}>
                              <UserCog size={10} />
                              Managerial
                            </span>
                          )}
                          {!item.is_executive && !item.is_managerial && (
                            <span style={{ color: '#94a3b8', fontSize: '12px' }}>Standard</span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '14px 20px' }}>
                        {item.is_active ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            borderRadius: '9999px',
                            backgroundColor: '#059669',
                            padding: '5px 12px',
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#ffffff'
                          }}>
                            Active
                          </span>
                        ) : (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            borderRadius: '9999px',
                            backgroundColor: '#dc2626',
                            padding: '5px 12px',
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#ffffff'
                          }}>
                            Inactive
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => openEditModal(item)}
                            style={actionButtonStyle}
                            title="Edit"
                          >
                            <Pencil size={16} color="#2563eb" />
                          </button>

                          <button
                            onClick={() => handleToggleStatus(item)}
                            style={{
                              ...actionButtonStyle,
                              opacity: loadingId === item.id ? 0.6 : 1,
                              cursor: loadingId === item.id ? 'not-allowed' : 'pointer',
                            }}
                            title={item.is_active ? 'Deactivate' : 'Activate'}
                            disabled={loadingId === item.id}
                          >
                            {loadingId === item.id ? (
                              <Loader2 size={16} color="#6b7280" className="animate-spin" />
                            ) : item.is_active ? (
                              <Lock size={16} color="#dc2626" />
                            ) : (
                              <Unlock size={16} color="#16a34a" />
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
      {showModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            width: '600px',
            maxWidth: '90%',
            maxHeight: '90vh',
            overflow: 'hidden',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
          }}>
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '20px',
              borderBottom: '1px solid #e2e8f0'
            }}>
              <h3 style={{
                fontSize: '18px',
                fontWeight: '800',
                color: '#0a0f1a',
                margin: 0,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <Briefcase size={20} color="#2563eb" />
                {editingItem ? 'Edit Position' : 'Create New Position'}
              </h3>
              <button
                onClick={closeModal}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer'
                }}
              >
                <X size={16} style={{ color: '#64748b' }} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '20px', overflowY: 'auto', maxHeight: 'calc(90vh - 160px)' }}>
              {/* Title */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: '700',
                  color: '#1e293b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                  marginBottom: '8px'
                }}>
                  Title <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g., Software Engineer"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  style={{
                    width: '100%',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontSize: '13px',
                    fontWeight: '500',
                    color: '#000000',
                    outline: 'none',
                    backgroundColor: '#ffffff',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Code & Grade Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#1e293b',
                    textTransform: 'uppercase',
                    letterSpacing: '0.03em',
                    marginBottom: '8px'
                  }}>
                    Code
                    <span style={{
                      marginLeft: '8px',
                      fontSize: '10px',
                      fontWeight: '500',
                      color: '#64748b',
                      textTransform: 'none'
                    }}>
                      (Auto-generated abbreviation)
                    </span>
                  </label>
                  <input
                    type="text"
                    placeholder="Auto-generated from title"
                    value={code}
                    disabled={true}
                    style={{
                      width: '100%',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      padding: '10px 12px',
                      fontSize: '14px',
                      fontWeight: '800',
                      color: '#475569',
                      outline: 'none',
                      backgroundColor: '#f1f5f9',
                      boxSizing: 'border-box',
                      cursor: 'not-allowed',
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em'
                    }}
                  />
                </div>

                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#1e293b',
                    textTransform: 'uppercase',
                    letterSpacing: '0.03em',
                    marginBottom: '8px'
                  }}>
                    Grade Level
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., L5, Senior"
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    style={{
                      width: '100%',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      padding: '10px 12px',
                      fontSize: '13px',
                      fontWeight: '500',
                      color: '#000000',
                      outline: 'none',
                      backgroundColor: '#ffffff',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              {/* Hierarchy Rank & Allowed Headcount Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#1e293b',
                    textTransform: 'uppercase',
                    letterSpacing: '0.03em',
                    marginBottom: '8px'
                  }}>
                    Hierarchy Rank <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="number"
                    placeholder="e.g., 1"
                    value={hierarchyRank}
                    onChange={(e) => setHierarchyRank(e.target.value)}
                    min="1"
                    style={{
                      width: '100%',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      padding: '10px 12px',
                      fontSize: '13px',
                      fontWeight: '500',
                      color: '#000000',
                      outline: 'none',
                      backgroundColor: '#ffffff',
                      boxSizing: 'border-box'
                    }}
                  />
                  <p style={{
                    fontSize: '11px',
                    color: '#64748b',
                    marginTop: '4px',
                    margin: '4px 0 0 0'
                  }}>
                    Lower = higher hierarchy (1 = CEO)
                  </p>
                </div>

                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#1e293b',
                    textTransform: 'uppercase',
                    letterSpacing: '0.03em',
                    marginBottom: '8px'
                  }}>
                    Allowed Headcount <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="number"
                    placeholder="e.g., 5"
                    value={allowedHeadcount}
                    onChange={(e) => setAllowedHeadcount(e.target.value)}
                    min="1"
                    style={{
                      width: '100%',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      padding: '10px 12px',
                      fontSize: '13px',
                      fontWeight: '500',
                      color: '#000000',
                      outline: 'none',
                      backgroundColor: '#ffffff',
                      boxSizing: 'border-box'
                    }}
                  />
                  <p style={{
                    fontSize: '11px',
                    color: '#64748b',
                    marginTop: '4px',
                    margin: '4px 0 0 0'
                  }}>
                    Max employees for this position
                  </p>
                </div>
              </div>

              {/* Description */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: '700',
                  color: '#1e293b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                  marginBottom: '8px'
                }}>
                  Description
                </label>
                <textarea
                  placeholder="Enter position description and responsibilities"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  maxLength={500}
                  style={{
                    width: '100%',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontSize: '13px',
                    fontWeight: '500',
                    color: '#000000',
                    outline: 'none',
                    backgroundColor: '#ffffff',
                    resize: 'vertical',
                    boxSizing: 'border-box'
                  }}
                />
                <p style={{
                  fontSize: '11px',
                  color: '#94a3b8',
                  marginTop: '4px',
                  margin: '4px 0 0 0',
                  textAlign: 'right'
                }}>
                  {description.length}/500
                </p>
              </div>

              {/* Position Type Checkboxes */}
              <div style={{
                padding: '16px',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0'
              }}>
                <p style={{
                  fontSize: '12px',
                  fontWeight: '700',
                  color: '#1e293b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                  marginBottom: '12px',
                  margin: '0 0 12px 0'
                }}>
                  Position Type
                </p>

                <div style={{ display: 'flex', gap: '24px' }}>
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer'
                  }}>
                    <input
                      type="checkbox"
                      checked={isManagerial}
                      onChange={(e) => setIsManagerial(e.target.checked)}
                      style={{
                        width: '18px',
                        height: '18px',
                        accentColor: '#d97706',
                        cursor: 'pointer'
                      }}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <UserCog size={16} color="#d97706" />
                      <span style={{ fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                        Managerial Position
                      </span>
                    </div>
                  </label>

                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer'
                  }}>
                    <input
                      type="checkbox"
                      checked={isExecutive}
                      onChange={(e) => setIsExecutive(e.target.checked)}
                      style={{
                        width: '18px',
                        height: '18px',
                        accentColor: '#7c3aed',
                        cursor: 'pointer'
                      }}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Crown size={16} color="#7c3aed" />
                      <span style={{ fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                        Executive Position
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              padding: '20px',
              borderTop: '1px solid #e2e8f0'
            }}>
              <button
                onClick={closeModal}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: '#ffffff',
                  color: '#1e293b',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: '1px solid #cbd5e1',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleSave}
                disabled={isSubmitting || !title || !hierarchyRank || !allowedHeadcount}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: isSubmitting || !title || !hierarchyRank || !allowedHeadcount ? '#94a3b8' : '#0a0f1a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: isSubmitting || !title || !hierarchyRank || !allowedHeadcount ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                {editingItem ? 'Update' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}