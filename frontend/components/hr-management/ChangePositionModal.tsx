// ChangePositionModal.tsx

'use client';

import { useEffect, useState, useRef } from 'react';
import {
  X,
  Briefcase,
  Loader2,
  ArrowRight,
  Search,
  ChevronDown,
  Building2,
  Lock,
  AlertCircle,
} from 'lucide-react';
import {
  changeEmployeePosition,
  getEmployeesForPositionChange,
  getPositionsForDropdown,
  getOrganizationNodesForDropdown,
  getChildOrganizationNodes,
} from '@/services/position-history.service';
import { useDebounce } from '@/hooks/useDebounce';

interface Employee {
  id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  full_name: string;
  current_position_id?: string;
  organization_node_id?: string;
  positions?: { id: string; title: string };
  organization_nodes?: { id: string; name: string };
}

interface Position {
  id: string;
  title: string;
  code: string;
  is_managerial: boolean;
  is_executive: boolean;
  is_occupied: boolean;
  current_holder?: { id: string; full_name: string; employee_code: string } | null;
}

interface OrganizationNode {
  id: string;
  name: string;
  code?: string;
  parent_node_id?: string | null;
  hierarchy_level: number;
  has_children?: boolean;
  node_type?: { id: string; name: string; code: string };
}

interface ChangePositionModalProps {
  open: boolean;
  selectedEmployee?: Employee | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ChangePositionModal({
  open,
  selectedEmployee,
  onClose,
  onSuccess,
}: ChangePositionModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Employees state
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);
  const debouncedEmployeeSearch = useDebounce(employeeSearch, 300);

  // Positions state
  const [positions, setPositions] = useState<Position[]>([]);
  const [positionSearch, setPositionSearch] = useState('');
  const [showPositionDropdown, setShowPositionDropdown] = useState(false);
  const [isLoadingPositions, setIsLoadingPositions] = useState(false);
  const debouncedPositionSearch = useDebounce(positionSearch, 300);

  // Organization nodes state (hierarchical)
  const [functions, setFunctions] = useState<OrganizationNode[]>([]);
  const [departments, setDepartments] = useState<OrganizationNode[]>([]);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);

  // Form states
  const [employeeId, setEmployeeId] = useState('');
  const [newPositionId, setNewPositionId] = useState('');
  const [selectedFunctionId, setSelectedFunctionId] = useState('');
  const [newOrganizationNodeId, setNewOrganizationNodeId] = useState('');
  const [effectiveDate, setEffectiveDate] = useState('');
  const [changeType, setChangeType] = useState('');
  const [remarks, setRemarks] = useState('');

  // Current employee info
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);

  // Refs for dropdown click outside
  const employeeDropdownRef = useRef<HTMLDivElement>(null);
  const positionDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (employeeDropdownRef.current && !employeeDropdownRef.current.contains(event.target as Node)) {
        setShowEmployeeDropdown(false);
      }
      if (positionDropdownRef.current && !positionDropdownRef.current.contains(event.target as Node)) {
        setShowPositionDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Initial load
  useEffect(() => {
    if (open) {
      loadInitialData();

      if (selectedEmployee) {
        setEmployeeId(selectedEmployee.id);
        setCurrentEmployee(selectedEmployee);
        setEmployeeSearch(selectedEmployee.full_name || `${selectedEmployee.first_name} ${selectedEmployee.last_name}`);
      } else {
        resetForm();
      }
    }
  }, [open, selectedEmployee]);

  // Load employees when search changes
  useEffect(() => {
    if (open && !selectedEmployee) {
      loadEmployees(debouncedEmployeeSearch);
    }
  }, [debouncedEmployeeSearch, open, selectedEmployee]);

  // Load positions when search changes
  useEffect(() => {
    if (open) {
      loadPositions(debouncedPositionSearch);
    }
  }, [debouncedPositionSearch, open]);

  // Load departments when function changes
  useEffect(() => {
    if (selectedFunctionId) {
      loadDepartments(selectedFunctionId);
    } else {
      setDepartments([]);
      setNewOrganizationNodeId('');
    }
  }, [selectedFunctionId]);

  // Update current employee when selection changes
  useEffect(() => {
    if (employeeId && employees.length > 0) {
      const emp = employees.find((e) => e.id === employeeId);
      if (emp) {
        setCurrentEmployee(emp);
      }
    }
  }, [employeeId, employees]);

  const loadInitialData = async () => {
    setIsLoading(true);
    try {
      const [empData, posData, orgData] = await Promise.all([
        getEmployeesForPositionChange(),
        getPositionsForDropdown(),
        getOrganizationNodesForDropdown(), // Gets functions (node_type = FUNCTION)
      ]);
      setEmployees(empData || []);
      setPositions(posData || []);
      setFunctions(orgData || []);
    } catch (error) {
      console.error('Failed to load initial data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadEmployees = async (search?: string) => {
    setIsLoadingEmployees(true);
    try {
      const data = await getEmployeesForPositionChange(search);
      setEmployees(data || []);
    } catch (error) {
      console.error('Failed to load employees:', error);
    } finally {
      setIsLoadingEmployees(false);
    }
  };

  const loadPositions = async (search?: string) => {
    setIsLoadingPositions(true);
    try {
      const data = await getPositionsForDropdown(search);
      setPositions(data || []);
    } catch (error) {
      console.error('Failed to load positions:', error);
    } finally {
      setIsLoadingPositions(false);
    }
  };

  const loadDepartments = async (parentId: string) => {
    setIsLoadingDepartments(true);
    try {
      const data = await getChildOrganizationNodes(parentId);
      setDepartments(data || []);
      // If no child departments, use the function itself as the org node
      if (!data || data.length === 0) {
        setNewOrganizationNodeId(parentId);
      }
    } catch (error) {
      console.error('Failed to load departments:', error);
    } finally {
      setIsLoadingDepartments(false);
    }
  };

  const resetForm = () => {
    setEmployeeId('');
    setEmployeeSearch('');
    setNewPositionId('');
    setPositionSearch('');
    setSelectedFunctionId('');
    setNewOrganizationNodeId('');
    setEffectiveDate('');
    setChangeType('');
    setRemarks('');
    setCurrentEmployee(null);
    setSelectedPosition(null);
    setDepartments([]);
  };

  const handleEmployeeSelect = (emp: Employee) => {
    setEmployeeId(emp.id);
    setCurrentEmployee(emp);
    setEmployeeSearch(emp.full_name || `${emp.first_name} ${emp.last_name}`);
    setShowEmployeeDropdown(false);
  };

  const handlePositionSelect = (pos: Position) => {
    // Check if position is managerial/executive and occupied
    if ((pos.is_managerial || pos.is_executive) && pos.is_occupied) {
      return; // Don't allow selection
    }
    setNewPositionId(pos.id);
    setSelectedPosition(pos);
    setPositionSearch(pos.title);
    setShowPositionDropdown(false);
  };

  const handleFunctionChange = (functionId: string) => {
    setSelectedFunctionId(functionId);
    setNewOrganizationNodeId('');
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      // Use department if available, otherwise use function
      const orgNodeId = newOrganizationNodeId || selectedFunctionId;

      await changeEmployeePosition({
        employee_id: employeeId,
        new_position_id: newPositionId,
        new_organization_node_id: orgNodeId,
        effective_date: effectiveDate,
        change_type: changeType,
        remarks: remarks || undefined,
      });
      onSuccess();
    } catch (error: any) {
      console.error('Failed to change position:', error);
      alert(error?.response?.data?.message || 'Failed to change position. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open) return null;

  const isValid = employeeId && newPositionId && (newOrganizationNodeId || selectedFunctionId) && effectiveDate && changeType;

  // Primary button color matching table header (#0f172a)
  const primaryColor = '#0f172a';

  const inputStyle: React.CSSProperties = {
    width: '100%',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    padding: '10px 12px',
    fontSize: '13px',
    fontWeight: '500',
    color: '#000000',
    outline: 'none',
    backgroundColor: '#ffffff',
    boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '12px',
    fontWeight: '700',
    color: '#1e293b',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
    marginBottom: '8px',
  };

  const dropdownStyle: React.CSSProperties = {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
    maxHeight: '240px',
    overflowY: 'auto',
    zIndex: 50,
    marginTop: '4px',
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.4)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        width: '680px',
        maxWidth: '90%',
        maxHeight: '90vh',
        overflow: 'hidden',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '20px',
          borderBottom: '1px solid #e2e8f0',
          backgroundColor: primaryColor,
        }}>
          <h3 style={{
            fontSize: '18px',
            fontWeight: '800',
            color: '#ffffff',
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <Briefcase size={20} color="#ffffff" />
            Change Employee Position
          </h3>
          <button
            onClick={onClose}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.2)',
              backgroundColor: 'rgba(255,255,255,0.1)',
              cursor: 'pointer',
            }}
          >
            <X size={16} style={{ color: '#ffffff' }} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px', overflowY: 'auto', maxHeight: 'calc(90vh - 160px)' }}>
          {isLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px' }}>
              <Loader2 size={24} className="animate-spin" color="#64748b" />
            </div>
          ) : (
            <>
              {/* Employee Selection - Searchable */}
              {!selectedEmployee && (
                <div style={{ marginBottom: '20px', position: 'relative' }} ref={employeeDropdownRef}>
                  <label style={labelStyle}>Select Employee *</label>
                  <div style={{ position: 'relative' }}>
                    <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                      type="text"
                      placeholder="Search by name or employee code..."
                      value={employeeSearch}
                      onChange={(e) => {
                        setEmployeeSearch(e.target.value);
                        setShowEmployeeDropdown(true);
                        if (!e.target.value) {
                          setEmployeeId('');
                          setCurrentEmployee(null);
                        }
                      }}
                      onFocus={() => setShowEmployeeDropdown(true)}
                      style={{
                        ...inputStyle,
                        paddingLeft: '36px',
                        paddingRight: '36px',
                      }}
                    />
                    <ChevronDown size={16} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  </div>

                  {/* Employee Dropdown */}
                  {showEmployeeDropdown && (
                    <div style={dropdownStyle}>
                      {isLoadingEmployees ? (
                        <div style={{ padding: '16px', textAlign: 'center' }}>
                          <Loader2 size={20} className="animate-spin" color="#64748b" />
                        </div>
                      ) : employees.length === 0 ? (
                        <div style={{ padding: '16px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                          No employees found
                        </div>
                      ) : (
                        employees.map((emp) => (
                          <div
                            key={emp.id}
                            onClick={() => handleEmployeeSelect(emp)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              padding: '10px 14px',
                              cursor: 'pointer',
                              borderBottom: '1px solid #f1f5f9',
                              transition: 'background-color 0.15s',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                          >
                            <div style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: '#e2e8f0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '12px',
                              fontWeight: '700',
                              color: primaryColor,
                              flexShrink: 0,
                            }}>
                              {emp.first_name?.[0]}{emp.last_name?.[0]}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                                {emp.full_name || `${emp.first_name} ${emp.last_name}`}
                              </p>
                              <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#64748b' }}>
                                {emp.employee_code} • {emp.positions?.title || 'No position'}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Current Position Info */}
              {currentEmployee && (
                <div style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '16px',
                  marginBottom: '20px',
                }}>
                  <p style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    color: '#64748b',
                    textTransform: 'uppercase',
                    margin: '0 0 12px 0',
                  }}>
                    Current Assignment
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      backgroundColor: '#e2e8f0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '14px',
                      fontWeight: '700',
                      color: primaryColor,
                    }}>
                      {currentEmployee.first_name?.[0]}{currentEmployee.last_name?.[0]}
                    </div>
                    <div>
                      <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
                        {currentEmployee.full_name || `${currentEmployee.first_name} ${currentEmployee.last_name}`}
                      </p>
                      <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                        {currentEmployee.positions?.title || 'No position'} • {currentEmployee.organization_nodes?.name || 'No department'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Arrow indicator */}
              {currentEmployee && (
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 16px',
                    backgroundColor: '#e2e8f0',
                    borderRadius: '20px',
                  }}>
                    <ArrowRight size={16} color={primaryColor} />
                    <span style={{ fontSize: '12px', fontWeight: '600', color: primaryColor }}>
                      New Assignment
                    </span>
                  </div>
                </div>
              )}

              {/* New Position - Searchable with Occupancy */}
              <div style={{ marginBottom: '20px', position: 'relative' }} ref={positionDropdownRef}>
                <label style={labelStyle}>New Position *</label>
                <div style={{ position: 'relative' }}>
                  <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input
                    type="text"
                    placeholder="Search positions..."
                    value={positionSearch}
                    onChange={(e) => {
                      setPositionSearch(e.target.value);
                      setShowPositionDropdown(true);
                      if (!e.target.value) {
                        setNewPositionId('');
                        setSelectedPosition(null);
                      }
                    }}
                    onFocus={() => setShowPositionDropdown(true)}
                    style={{
                      ...inputStyle,
                      paddingLeft: '36px',
                      paddingRight: '36px',
                    }}
                  />
                  <ChevronDown size={16} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                </div>

                {/* Position Dropdown */}
                {showPositionDropdown && (
                  <div style={dropdownStyle}>
                    {isLoadingPositions ? (
                      <div style={{ padding: '16px', textAlign: 'center' }}>
                        <Loader2 size={20} className="animate-spin" color="#64748b" />
                      </div>
                    ) : positions.length === 0 ? (
                      <div style={{ padding: '16px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                        No positions found
                      </div>
                    ) : (
                      positions.map((pos) => {
                        const isOccupied = (pos.is_managerial || pos.is_executive) && pos.is_occupied;
                        const isCurrentEmployeePosition = currentEmployee?.current_position_id === pos.id;

                        return (
                          <div
                            key={pos.id}
                            onClick={() => !isOccupied && handlePositionSelect(pos)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '10px 14px',
                              cursor: isOccupied ? 'not-allowed' : 'pointer',
                              borderBottom: '1px solid #f1f5f9',
                              backgroundColor: isOccupied ? '#f8fafc' : 'transparent',
                              opacity: isOccupied ? 0.6 : 1,
                              transition: 'background-color 0.15s',
                            }}
                            onMouseEnter={(e) => { if (!isOccupied) e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                            onMouseLeave={(e) => { if (!isOccupied) e.currentTarget.style.backgroundColor = 'transparent'; }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
                              <Briefcase size={16} color={isOccupied ? '#94a3b8' : primaryColor} />
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span style={{ fontSize: '13px', fontWeight: '600', color: isOccupied ? '#94a3b8' : '#1f2937' }}>
                                    {pos.title}
                                  </span>
                                  {(pos.is_managerial || pos.is_executive) && (
                                    <span style={{
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      backgroundColor: pos.is_executive ? '#fef3c7' : '#dbeafe',
                                      color: pos.is_executive ? '#d97706' : '#2563eb',
                                      fontSize: '9px',
                                      fontWeight: '700',
                                      textTransform: 'uppercase',
                                    }}>
                                      {pos.is_executive ? 'Executive' : 'Managerial'}
                                    </span>
                                  )}
                                </div>
                                {pos.code && (
                                  <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#94a3b8' }}>
                                    {pos.code}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Occupied indicator */}
                            {isOccupied && (
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '4px 10px',
                                backgroundColor: '#fee2e2',
                                borderRadius: '6px',
                              }}>
                                <Lock size={12} color="#dc2626" />
                                <span style={{ fontSize: '11px', fontWeight: '700', color: '#dc2626' }}>
                                  Occupied
                                </span>
                              </div>
                            )}

                            {isCurrentEmployeePosition && !isOccupied && (
                              <span style={{
                                padding: '4px 8px',
                                backgroundColor: '#e2e8f0',
                                borderRadius: '4px',
                                fontSize: '10px',
                                fontWeight: '600',
                                color: primaryColor,
                              }}>
                                Current
                              </span>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Selected Position Info */}
              {selectedPosition && (selectedPosition.is_managerial || selectedPosition.is_executive) && (
                <div style={{
                  padding: '12px 16px',
                  backgroundColor: '#fef3c7',
                  border: '1px solid #fcd34d',
                  borderRadius: '8px',
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                }}>
                  <AlertCircle size={16} color="#d97706" style={{ flexShrink: 0, marginTop: '1px' }} />
                  <p style={{ margin: 0, fontSize: '12px', color: '#92400e' }}>
                    <strong>Note:</strong> This is a {selectedPosition.is_executive ? 'executive' : 'managerial'} position.
                    Only one employee can hold this position at a time.
                  </p>
                </div>
              )}

              {/* Organization Hierarchy Selection */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                {/* Function Selection */}
                <div>
                  <label style={labelStyle}>
                    <Building2 size={12} style={{ display: 'inline', marginRight: '4px' }} />
                    Function *
                  </label>
                  <select
                    value={selectedFunctionId}
                    onChange={(e) => handleFunctionChange(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">Select function</option>
                    {functions.map((func) => (
                      <option key={func.id} value={func.id}>
                        {func.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Department Selection (child nodes under function) */}
                <div>
                  <label style={labelStyle}>
                    <Building2 size={12} style={{ display: 'inline', marginRight: '4px' }} />
                    Department
                  </label>
                  {isLoadingDepartments ? (
                    <div style={{ ...inputStyle, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Loader2 size={16} className="animate-spin" color="#64748b" />
                    </div>
                  ) : departments.length === 0 ? (
                    <select
                      disabled
                      style={{ ...inputStyle, backgroundColor: '#f8fafc', cursor: 'not-allowed' }}
                    >
                      <option value="">
                        {selectedFunctionId ? 'No departments available' : 'Select function first'}
                      </option>
                    </select>
                  ) : (
                    <select
                      value={newOrganizationNodeId}
                      onChange={(e) => setNewOrganizationNodeId(e.target.value)}
                      style={inputStyle}
                    >
                      <option value="">Select department</option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Effective Date & Change Type */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={labelStyle}>Effective Date *</label>
                  <input
                    type="date"
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Change Type *</label>
                  <select
                    value={changeType}
                    onChange={(e) => setChangeType(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">Select type</option>
                    <option value="Promotion">Promotion</option>
                    <option value="Transfer">Transfer</option>
                    <option value="Demotion">Demotion</option>
                    <option value="Lateral Move">Lateral Move</option>
                    <option value="Restructuring">Restructuring</option>
                    <option value="New Hire">New Hire</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {/* Remarks */}
              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>Remarks</label>
                <textarea
                  placeholder="Add any notes or remarks..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={3}
                  style={{
                    ...inputStyle,
                    resize: 'vertical',
                  }}
                />
              </div>

              {/* Info Banner */}
              <div style={{
                padding: '12px 16px',
                backgroundColor: '#f1f5f9',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
              }}>
                <p style={{ margin: 0, fontSize: '12px', color: '#475569' }}>
                  <strong>Note:</strong> This will close the current position history record and create a new one. The employee's current position will be updated.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '12px',
          padding: '20px',
          borderTop: '1px solid #e2e8f0',
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: '#ffffff',
              color: '#1e293b',
              fontSize: '13px',
              fontWeight: '700',
              border: '1px solid #cbd5e1',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            disabled={isSubmitting || !isValid}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: isSubmitting || !isValid ? '#94a3b8' : primaryColor,
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: isSubmitting || !isValid ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {isSubmitting && <Loader2 size={14} className="animate-spin" />}
            Change Position
          </button>
        </div>
      </div>
    </div>
  );
}