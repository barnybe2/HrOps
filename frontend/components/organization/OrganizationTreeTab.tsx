'use client';

import { useEffect, useState } from 'react';
import {
  getOrganizationTree,
  createOrganizationNode,
  updateOrganizationNode,
  toggleOrganizationNodeStatus,
} from '@/services/organization-node.service';
import { getNodeTypes } from '@/services/node-type.service';
import {
  Network,
  CheckCircle,
  XCircle,
  Plus,
  X,
  Pencil,
  Lock,
  Unlock,
  Loader2,
  ChevronRight,
  ChevronDown,
  FolderTree,
} from 'lucide-react';

interface TreeNode {
  id: string;
  name: string;
  code?: string;
  description?: string;
  hierarchy_level: number;
  is_active: boolean;
  parent_node_id?: string;
  node_type_id?: string;
  organization_node_types?: {
    name: string;
  };
  children: TreeNode[];
}

export default function OrganizationTreeTab() {
  const [nodes, setNodes] = useState<any[]>([]);
  const [treeData, setTreeData] = useState<TreeNode[]>([]);
  const [nodeTypes, setNodeTypes] = useState<any[]>([]);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [nodeTypeId, setNodeTypeId] = useState('');
  const [parentNodeId, setParentNodeId] = useState('');
  const [description, setDescription] = useState('');

  // Build tree structure from flat data
  const buildTree = (flatNodes: any[]): TreeNode[] => {
    const nodeMap = new Map<string, TreeNode>();
    const roots: TreeNode[] = [];

    // Create node map with empty children arrays
    flatNodes.forEach((node) => {
      nodeMap.set(node.id, { ...node, children: [] });
    });

    // Build parent-child relationships
    flatNodes.forEach((node) => {
      const treeNode = nodeMap.get(node.id)!;
      if (node.parent_node_id && nodeMap.has(node.parent_node_id)) {
        const parent = nodeMap.get(node.parent_node_id)!;
        parent.children.push(treeNode);
      } else {
        roots.push(treeNode);
      }
    });

    // Sort children alphabetically
    const sortChildren = (nodes: TreeNode[]) => {
      nodes.sort((a, b) => a.name.localeCompare(b.name));
      nodes.forEach((node) => sortChildren(node.children));
    };
    sortChildren(roots);

    return roots;
  };

  const loadNodes = async () => {
    try {
      const result = await getOrganizationTree();
      setNodes(result);
      const tree = buildTree(result);
      setTreeData(tree);
      
      // Expand all nodes by default
      const allIds = new Set<string>(result.map((n: any) => n.id));
      setExpandedNodes(allIds);
    } catch (error) {
      console.error('Failed to load organization nodes:', error);
    }
  };

  const loadNodeTypes = async () => {
    try {
      const result = await getNodeTypes();
      setNodeTypes(result.filter((nt: any) => nt.is_active));
    } catch (error) {
      console.error('Failed to load node types:', error);
    }
  };

  useEffect(() => {
    loadNodes();
    loadNodeTypes();
  }, []);

  const toggleExpand = (nodeId: string) => {
    setExpandedNodes((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId);
      } else {
        newSet.add(nodeId);
      }
      return newSet;
    });
  };

  const expandAll = () => {
    const allIds = new Set<string>(nodes.map((n) => n.id));
    setExpandedNodes(allIds);
  };

  const collapseAll = () => {
    setExpandedNodes(new Set());
  };

  const openCreateModal = (parentId?: string) => {
    setEditingItem(null);
    setName('');
    setCode('');
    setNodeTypeId('');
    setParentNodeId(parentId || '');
    setDescription('');
    setShowModal(true);
  };

  const openEditModal = (item: any) => {
    setEditingItem(item);
    setName(item.name);
    setCode(item.code || '');
    setNodeTypeId(item.node_type_id || '');
    setParentNodeId(item.parent_node_id || '');
    setDescription(item.description || '');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingItem(null);
    setName('');
    setCode('');
    setNodeTypeId('');
    setParentNodeId('');
    setDescription('');
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      const payload = {
        name,
        code,
        node_type_id: nodeTypeId || null,
        parent_node_id: parentNodeId || null,
        description,
      };

      if (editingItem) {
        await updateOrganizationNode(editingItem.id, payload);
      } else {
        await createOrganizationNode(payload);
      }

      await loadNodes();
      closeModal();
    } catch (error: any) {
      console.error('Failed to save:', error);
      alert(error?.response?.data?.message || 'Failed to save. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (node: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setLoadingId(node.id);
    try {
      await toggleOrganizationNodeStatus(node.id);
      await loadNodes();
    } catch (error) {
      console.error('Failed to toggle status:', error);
      alert('Failed to update status. Please try again.');
    } finally {
      setLoadingId(null);
    }
  };

  const activeCount = nodes.filter((n) => n.is_active).length;
  const inactiveCount = nodes.filter((n) => !n.is_active).length;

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
    width: '28px',
    height: '28px',
    borderRadius: '6px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  };

  // Render tree node recursively
  const renderTreeNode = (node: TreeNode, level: number = 0) => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedNodes.has(node.id);

    return (
      <div key={node.id}>
        {/* Node Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '12px 16px',
            paddingLeft: `${20 + level * 24}px`,
            borderBottom: '1px solid #f1f5f9',
            backgroundColor: level === 0 ? '#f8fafc' : '#ffffff',
            transition: 'background-color 0.2s ease',
            cursor: hasChildren ? 'pointer' : 'default',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#dbeafe';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = level === 0 ? '#f8fafc' : '#ffffff';
          }}
          onClick={() => hasChildren && toggleExpand(node.id)}
        >
          {/* Expand/Collapse Icon */}
          <div style={{ width: '24px', marginRight: '8px', flexShrink: 0 }}>
            {hasChildren ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpand(node.id);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '20px',
                  height: '20px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                {isExpanded ? (
                  <ChevronDown size={16} color="#64748b" />
                ) : (
                  <ChevronRight size={16} color="#64748b" />
                )}
              </button>
            ) : (
              <div style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  backgroundColor: '#cbd5e1',
                }} />
              </div>
            )}
          </div>

          {/* Tree Line Indicator */}
          {level > 0 && (
            <div style={{
              position: 'absolute',
              left: `${8 + (level - 1) * 24}px`,
              top: 0,
              bottom: 0,
              width: '1px',
              backgroundColor: '#e2e8f0',
            }} />
          )}

          {/* Node Icon */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            backgroundColor: level === 0 ? '#dbeafe' : '#f1f5f9',
            marginRight: '12px',
            flexShrink: 0,
          }}>
            <FolderTree size={16} color={level === 0 ? '#2563eb' : '#64748b'} />
          </div>

          {/* Node Name */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{
              fontSize: '14px',
              fontWeight: level === 0 ? '700' : '600',
              color: '#1f2937',
              margin: 0,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {node.name}
            </p>
            {node.code && (
              <p style={{
                fontSize: '11px',
                fontWeight: '500',
                color: '#94a3b8',
                margin: '2px 0 0 0',
              }}>
                {node.code}
              </p>
            )}
          </div>

          {/* Node Type Badge */}
          <div style={{ marginRight: '16px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              borderRadius: '9999px',
              backgroundColor: '#0c4a6e',
              padding: '4px 10px',
              fontSize: '10px',
              fontWeight: '700',
              color: '#ffffff',
            }}>
              {node.organization_node_types?.name || '-'}
            </span>
          </div>

          {/* Status Badge */}
          <div style={{ marginRight: '16px' }}>
            {node.is_active ? (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                borderRadius: '9999px',
                backgroundColor: '#059669',
                padding: '4px 10px',
                fontSize: '10px',
                fontWeight: '700',
                color: '#ffffff',
              }}>
                Active
              </span>
            ) : (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                borderRadius: '9999px',
                backgroundColor: '#dc2626',
                padding: '4px 10px',
                fontSize: '10px',
                fontWeight: '700',
                color: '#ffffff',
              }}>
                Inactive
              </span>
            )}
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={(e) => e.stopPropagation()}>
            {/* Add Child Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                openCreateModal(node.id);
              }}
              style={actionButtonStyle}
              title="Add Child Node"
            >
              <Plus size={14} color="#16a34a" />
            </button>

            {/* Edit Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                openEditModal(node);
              }}
              style={actionButtonStyle}
              title="Edit"
            >
              <Pencil size={14} color="#2563eb" />
            </button>

            {/* Toggle Status Button */}
            <button
              onClick={(e) => handleToggleStatus(node, e)}
              style={{
                ...actionButtonStyle,
                opacity: loadingId === node.id ? 0.6 : 1,
                cursor: loadingId === node.id ? 'not-allowed' : 'pointer',
              }}
              title={node.is_active ? 'Deactivate' : 'Activate'}
              disabled={loadingId === node.id}
            >
              {loadingId === node.id ? (
                <Loader2 size={14} color="#6b7280" className="animate-spin" />
              ) : node.is_active ? (
                <Lock size={14} color="#dc2626" />
              ) : (
                <Unlock size={14} color="#16a34a" />
              )}
            </button>
          </div>
        </div>

        {/* Children */}
        {hasChildren && isExpanded && (
          <div style={{ position: 'relative' }}>
            {node.children.map((child) => renderTreeNode(child, level + 1))}
          </div>
        )}
      </div>
    );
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
            Organization Structure
          </h1>
          <p style={{
            fontSize: '14px',
            color: '#334155',
            fontWeight: '500',
            marginTop: '4px',
            margin: '4px 0 0 0'
          }}>
            Manage organization hierarchy and structure.
          </p>
        </div>

        <button
          onClick={() => openCreateModal()}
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
          New Root Node
        </button>
      </div>

      {/* Summary Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr',
        gap: '16px',
        marginBottom: '20px'
      }}>
        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}>
            <Network size={22} style={{ color: '#2563eb' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Total Nodes</p>
            <h2 style={numberTextStyle}>{nodes.length}</h2>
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
      </div>

      {/* Tree View Container */}
      <div style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        backgroundColor: '#ffffff',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
      }}>
        {/* Tree Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '16px 20px',
          backgroundColor: '#0f172a',
          borderBottom: '1px solid #e2e8f0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <FolderTree size={18} color="#ffffff" />
            <span style={{
              fontSize: '13px',
              fontWeight: '700',
              color: '#ffffff',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}>
              Organization Hierarchy
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={expandAll}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                backgroundColor: '#1e293b',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: '600',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Expand All
            </button>
            <button
              onClick={collapseAll}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                backgroundColor: '#1e293b',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: '600',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Collapse All
            </button>
          </div>
        </div>

        {/* Tree Content */}
        <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
          {treeData.length === 0 ? (
            <div style={{
              padding: '48px 20px',
              textAlign: 'center',
              fontSize: '14px',
              fontWeight: '500',
              color: '#64748b'
            }}>
              No organization nodes found. Create a root node to get started.
            </div>
          ) : (
            treeData.map((node) => renderTreeNode(node, 0))
          )}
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
            width: '500px',
            maxWidth: '90%',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
          }}>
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
                margin: 0
              }}>
                {editingItem ? 'Edit Organization Node' : parentNodeId ? 'Create Child Node' : 'Create Root Node'}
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

            <div style={{ padding: '20px' }}>
              {/* Parent Node Info */}
              {parentNodeId && !editingItem && (
                <div style={{
                  marginBottom: '16px',
                  padding: '12px',
                  backgroundColor: '#f0f9ff',
                  borderRadius: '8px',
                  border: '1px solid #bae6fd'
                }}>
                  <p style={{
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#0369a1',
                    margin: 0
                  }}>
                    📁 Parent: {nodes.find(n => n.id === parentNodeId)?.name || 'Unknown'}
                  </p>
                </div>
              )}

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
                  Name *
                </label>
                <input
                  type="text"
                  placeholder="Enter name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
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
                  Code
                </label>
                <input
                  type="text"
                  placeholder="Enter code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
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
                  Node Type
                </label>
                <select
                  value={nodeTypeId}
                  onChange={(e) => setNodeTypeId(e.target.value)}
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
                >
                  <option value="">Select node type</option>
                  {nodeTypes.map((nt) => (
                    <option key={nt.id} value={nt.id}>{nt.name}</option>
                  ))}
                </select>
              </div>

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
                  Parent Node
                </label>
                <select
                  value={parentNodeId}
                  onChange={(e) => setParentNodeId(e.target.value)}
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
                >
                  <option value="">None (Root Node)</option>
                  {nodes.filter(n => n.id !== editingItem?.id).map((n) => (
                    <option key={n.id} value={n.id}>
                      {'—'.repeat(n.hierarchy_level - 1)} {n.name}
                    </option>
                  ))}
                </select>
              </div>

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
                  placeholder="Enter description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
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
              </div>
            </div>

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
                disabled={isSubmitting || !name}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: isSubmitting || !name ? '#94a3b8' : '#0a0f1a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: isSubmitting || !name ? 'not-allowed' : 'pointer',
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