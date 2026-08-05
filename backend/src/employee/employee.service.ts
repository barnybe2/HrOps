import * as XLSX from 'xlsx';
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { BulkUploadRowDto } from './dto/bulk-upload-row.dto';

export interface BulkUploadValidationError {
  row: number;
  field?: string;
  message: string;
  type: 'ERROR' | 'WARNING';
}

export interface BulkUploadValidationRow {
  row: number;
  data: BulkUploadRowDto;
  isValid: boolean;
  errors: BulkUploadValidationError[];
}

export interface BulkUploadValidationResult {
  total: number;
  valid: number;
  invalid: number;
  rows: BulkUploadValidationRow[];
}

export interface BulkUploadCommitResult {
  total: number;
  imported: number;
  failed: number;
  details: {
    success: { row: number; employee_code: string; name: string }[];
    failed: { row: number; name: string; error: string }[];
  };
}

@Injectable()
export class EmployeeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private static readonly EXCLUDED_CODES = [
    'SUPER_ADMIN',
    'SYS_ADMIN',
    'SYSTEM_ADMINISTRATOR',
    'ADMIN',
  ];

  private static readonly ALLOWED_GENDERS = ['MALE', 'FEMALE', 'OTHER'];
  private static readonly ALLOWED_HIRE_TYPES = [
    'NEW HIRE',
    'TRANSFER',
    'REHIRE',
    'CONTRACT',
  ];

  private async resolveActiveEmployeeStatusId() {
    const s = await this.prisma.employee_statuses.findFirst({
      where: { is_active: true },
      orderBy: { created_at: 'asc' },
    });
    if (!s) throw new NotFoundException('No active employee status found');
    return s.id;
  }

  private async buildOrganizationPath(nodeId: string) {
    const path: any[] = [];
    let currentId: string | null = nodeId;
    while (currentId) {
      const node = await this.prisma.organization_nodes.findUnique({
        where: { id: currentId },
        include: {
          organization_node_types: {
            select: { id: true, name: true, hierarchy_order: true },
          },
        },
      });
      if (!node) break;
      path.unshift({
        id: node.id,
        name: node.name,
        code: node.code,
        node_type: node.organization_node_types?.name || '-',
        node_type_id: node.organization_node_types?.id || '',
        hierarchy_level: node.hierarchy_level,
        hierarchy_order: node.organization_node_types?.hierarchy_order ?? 999,
      });
      currentId = node.parent_node_id;
    }
    return path;
  }

  private async getSubordinateIds(employeeId: string): Promise<string[]> {
    const ids: string[] = [];
    const directs = await this.prisma.employees.findMany({
      where: { supervisor_employee_id: employeeId, is_active: true },
      select: { id: true },
    });
    for (const d of directs) {
      ids.push(d.id);
      ids.push(...(await this.getSubordinateIds(d.id)));
    }
    return ids;
  }

  /**
   * Safely normalize a value coming from Excel into a YYYY-MM-DD string.
   * Excel may return a Date object, a serial number, or a string.
   */
  private normalizeDate(value: unknown): string | null {
    if (value === undefined || value === null || value === '') return null;

    // Native Date object
    if (value instanceof Date) {
      if (isNaN(value.getTime())) return null;
      const y = value.getFullYear();
      const m = String(value.getMonth() + 1).padStart(2, '0');
      const d = String(value.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    // Excel serial number
    if (typeof value === 'number' && !isNaN(value)) {
      const parsed = XLSX.SSF.parse_date_code(value);
      if (!parsed) return null;
      const y = parsed.y;
      const m = String(parsed.m).padStart(2, '0');
      const d = String(parsed.d).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    // String
    const str = String(value).trim();
    if (!str) return null;

    // Try ISO / locale / common formats
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      // Reject implausible years caused by bad serial/string parsing
      if (y < 1900 || y > 2100) return null;
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${dd}`;
    }

    return null;
  }

  private toDbDate(dateStr: string | null | undefined): Date | null {
    if (!dateStr) return null;
    return new Date(`${dateStr}T00:00:00.000Z`);
  }

  async create(
    dto: CreateEmployeeDto,
    actor?: { userId?: string; username?: string },
  ) {
    if (dto.email) {
      const dup = await this.prisma.employees.findUnique({
        where: { email: dto.email },
      });
      if (dup)
        throw new ConflictException('Employee with this email already exists');
    }
    if (dto.manual_employee_code) {
      const dup = await this.prisma.employees.findUnique({
        where: { manual_employee_code: dto.manual_employee_code },
      });
      if (dup)
        throw new ConflictException(
          'Employee with this manual code already exists',
        );
    }

    const orgNode = await this.prisma.organization_nodes.findUnique({
      where: { id: dto.organization_node_id },
    });
    if (!orgNode) throw new NotFoundException('Organization node not found');

    const roleType = await this.prisma.organization_role_types.findUnique({
      where: { id: dto.organization_role_type_id },
    });
    if (!roleType)
      throw new NotFoundException('Organization role type not found');

    const position = await this.prisma.positions.findUnique({
      where: { id: dto.current_position_id },
    });
    if (!position) throw new NotFoundException('Position not found');

    const employeeStatusId =
      dto.employee_status_id || (await this.resolveActiveEmployeeStatusId());

    let approvedBy: string | null = null;
    if (actor?.userId) {
      const u = await this.prisma.users.findUnique({
        where: { id: actor.userId },
        select: { employee_id: true },
      });
      approvedBy = u?.employee_id || null;
    }

    return this.prisma.$transaction(async (tx) => {
      const employeeCode = `EMP-${Date.now()}`;
      const hireDate = this.toDbDate(dto.hire_date);
      if (!hireDate) throw new BadRequestException('Invalid hire_date');

      const employee = await tx.employees.create({
        data: {
          employee_code: employeeCode,
          manual_employee_code: dto.manual_employee_code || null,
          first_name: dto.first_name,
          middle_name: dto.middle_name || null,
          last_name: dto.last_name,
          gender: dto.gender || null,
          birth_date: this.toDbDate(dto.birth_date),
          email: dto.email || null,
          phone_number: dto.phone_number || null,
          national_id: dto.national_id || null,
          address: dto.address || null,
          emergency_contact_name: dto.emergency_contact_name || null,
          emergency_contact_phone: dto.emergency_contact_phone || null,
          hire_date: hireDate,
          probation_end_date: this.toDbDate(dto.probation_end_date),
          employee_status_id: employeeStatusId,
          organization_node_id: dto.organization_node_id,
          current_position_id: dto.current_position_id,
          supervisor_employee_id: dto.supervisor_employee_id || null,
          profile_image_url: dto.profile_image_url || null,
          hire_type: dto.hire_type || null,
          tin_number: dto.tin_number || null,
          pension_number: dto.pension_number || null,
          is_active: true,
        },
      });

      await tx.employee_position_history.create({
        data: {
          employee_id: employee.id,
          position_id: dto.current_position_id,
          organization_node_id: dto.organization_node_id,
          start_date: hireDate,
          end_date: null,
          change_type: 'INITIAL',
          remarks: 'Initial position assignment',
          approved_by_employee_id: approvedBy,
        },
      });

      await tx.organization_node_roles.create({
        data: {
          employee_id: employee.id,
          organization_node_id: dto.organization_node_id,
          role_type_id: dto.organization_role_type_id,
          is_primary: true,
          start_date: hireDate,
          is_active: true,
        },
      });

      await tx.audit_logs.create({
        data: {
          user_id: actor?.userId,
          username: actor?.username,
          action: 'CREATE_EMPLOYEE',
          entity_type: 'EMPLOYEE',
          entity_id: employee.id,
          new_values: {
            employee_code: employee.employee_code,
            first_name: employee.first_name,
            last_name: employee.last_name,
          },
        },
      });

      return { employee };
    });
  }

  async findAll() {
    const employees = await this.prisma.employees.findMany({
      where: { NOT: { users: { is: { roles: { code: 'SUPER_ADMIN' } } } } },
      include: {
        positions: true,
        employee_statuses: true,
        organization_nodes: {
          include: {
            organization_node_types: true,
            organization_nodes: {
              select: {
                id: true,
                name: true,
                organization_node_types: { select: { name: true } },
              },
            },
          },
        },
        organization_node_roles: {
          where: { is_active: true },
          include: {
            organization_nodes: { include: { organization_node_types: true } },
            organization_role_types: true,
          },
          orderBy: { is_primary: 'desc' },
        },
        users: { include: { roles: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    const result = await Promise.all(
      employees.map(async (emp) => {
        const path = await this.buildOrganizationPath(emp.organization_node_id);
        return {
          ...emp,
          organization_path: path,
          organization_path_display: path.map((p) => p.name).join(' > '),
        };
      }),
    );

    return result;
  }

  async findOne(id: string) {
    const employee = await this.prisma.employees.findUnique({
      where: { id },
      include: {
        positions: true,
        employee_statuses: true,
        organization_nodes: { include: { organization_node_types: true } },
        organization_node_roles: {
          where: { is_active: true },
          include: {
            organization_nodes: { include: { organization_node_types: true } },
            organization_role_types: true,
          },
          orderBy: { is_primary: 'desc' },
        },
        employee_position_history_employee_position_history_employee_idToemployees:
          {
            include: { positions: true, organization_nodes: true },
            orderBy: { start_date: 'desc' },
          },
        employees: {
          select: { id: true, full_name: true, employee_code: true },
        },
        users: { include: { roles: true } },
      },
    });
    if (!employee) throw new NotFoundException('Employee not found');

    const primaryOrgRole = employee.organization_node_roles?.find(
      (r) => r.is_primary && r.is_active,
    );
    let organization_path: any[] = [];
    if (primaryOrgRole?.organization_node_id) {
      organization_path = await this.buildOrganizationPath(
        primaryOrgRole.organization_node_id,
      );
    }

    let supervisor_info: any = null;
    if (employee.employees) {
      const supRole = await this.prisma.organization_node_roles.findFirst({
        where: {
          employee_id: employee.employees.id,
          is_active: true,
          is_primary: true,
        },
        include: {
          organization_role_types: true,
          organization_nodes: { include: { organization_node_types: true } },
        },
      });
      supervisor_info = {
        id: employee.employees.id,
        full_name: employee.employees.full_name,
        employee_code: employee.employees.employee_code,
        role_type: supRole?.organization_role_types?.name || '-',
        node_name: supRole?.organization_nodes?.name || '-',
      };
    }

    const position_history =
      employee.employee_position_history_employee_position_history_employee_idToemployees?.map(
        (h) => ({
          id: h.id,
          position_title: h.positions?.title || '-',
          position_code: h.positions?.code || '-',
          department: h.organization_nodes?.name || '-',
          start_date: h.start_date,
          end_date: h.end_date,
          change_type: h.change_type,
          remarks: h.remarks,
          is_current: !h.end_date,
        }),
      ) || [];

    return {
      ...employee,
      organization_path,
      supervisor_info,
      position_history,
      organization_path_display: organization_path
        .map((p) => p.name)
        .join(' > '),
      has_account: !!employee.users,
    };
  }

  async update(
    id: string,
    dto: UpdateEmployeeDto,
    actor?: { userId?: string; username?: string },
  ) {
    const existing = await this.prisma.employees.findUnique({
      where: { id },
      include: {
        organization_node_roles: {
          where: { is_active: true, is_primary: true },
        },
        positions: true,
      },
    });
    if (!existing) throw new NotFoundException('Employee not found');

    if (dto.email && dto.email !== existing.email) {
      const dup = await this.prisma.employees.findUnique({
        where: { email: dto.email },
      });
      if (dup) throw new ConflictException('Email already exists');
    }
    if (
      dto.manual_employee_code &&
      dto.manual_employee_code !== existing.manual_employee_code
    ) {
      const dup = await this.prisma.employees.findUnique({
        where: { manual_employee_code: dto.manual_employee_code },
      });
      if (dup) throw new ConflictException('Manual code already exists');
    }

    const posChanged =
      dto.current_position_id &&
      dto.current_position_id !== existing.current_position_id;
    const deptChanged =
      dto.organization_node_id &&
      dto.organization_node_id !== existing.organization_node_id;
    const needsHistory = posChanged || deptChanged;

    let approvedBy: string | null = null;
    if (actor?.userId) {
      const u = await this.prisma.users.findUnique({
        where: { id: actor.userId },
        select: { employee_id: true },
      });
      approvedBy = u?.employee_id || null;
    }

    const changeType =
      posChanged && deptChanged
        ? 'TRANSFER'
        : deptChanged
          ? 'TRANSFER'
          : 'REASSIGNMENT';

    return this.prisma.$transaction(async (tx) => {
      const today = new Date();
      if (needsHistory) {
        const current = await tx.employee_position_history.findFirst({
          where: { employee_id: id, end_date: null },
          orderBy: { start_date: 'desc' },
        });
        if (current)
          await tx.employee_position_history.update({
            where: { id: current.id },
            data: { end_date: today },
          });
        await tx.employee_position_history.create({
          data: {
            employee_id: id,
            position_id:
              dto.current_position_id || existing.current_position_id,
            organization_node_id:
              dto.organization_node_id || existing.organization_node_id,
            start_date: today,
            end_date: null,
            change_type: changeType,
            remarks: 'Updated via edit',
            approved_by_employee_id: approvedBy,
          },
        });
      }

      const updated = await tx.employees.update({
        where: { id },
        data: {
          ...(dto.first_name !== undefined && { first_name: dto.first_name }),
          ...(dto.middle_name !== undefined && {
            middle_name: dto.middle_name || null,
          }),
          ...(dto.last_name !== undefined && { last_name: dto.last_name }),
          ...(dto.gender !== undefined && { gender: dto.gender || null }),
          ...(dto.birth_date !== undefined && {
            birth_date: dto.birth_date ? new Date(`${dto.birth_date}T00:00:00.000Z`) : null,
          }),
          ...(dto.email !== undefined && { email: dto.email || null }),
          ...(dto.phone_number !== undefined && {
            phone_number: dto.phone_number || null,
          }),
          ...(dto.national_id !== undefined && {
            national_id: dto.national_id || null,
          }),
          ...(dto.address !== undefined && { address: dto.address || null }),
          ...(dto.emergency_contact_name !== undefined && {
            emergency_contact_name: dto.emergency_contact_name || null,
          }),
          ...(dto.emergency_contact_phone !== undefined && {
            emergency_contact_phone: dto.emergency_contact_phone || null,
          }),
          ...(dto.hire_date !== undefined && {
            hire_date: new Date(`${dto.hire_date}T00:00:00.000Z`),
          }),
          ...(dto.probation_end_date !== undefined && {
            probation_end_date: dto.probation_end_date
              ? new Date(`${dto.probation_end_date}T00:00:00.000Z`)
              : null,
          }),
          ...(dto.employee_status_id !== undefined && {
            employee_status_id: dto.employee_status_id,
          }),
          ...(dto.organization_node_id !== undefined && {
            organization_node_id: dto.organization_node_id,
          }),
          ...(dto.current_position_id !== undefined && {
            current_position_id: dto.current_position_id,
          }),
          ...(dto.supervisor_employee_id !== undefined && {
            supervisor_employee_id: dto.supervisor_employee_id || null,
          }),
          ...(dto.manual_employee_code !== undefined && {
            manual_employee_code: dto.manual_employee_code || null,
          }),
          ...(dto.profile_image_url !== undefined && {
            profile_image_url: dto.profile_image_url || null,
          }),
          ...(dto.hire_type !== undefined && {
            hire_type: dto.hire_type || null,
          }),
          ...(dto.termination_date !== undefined && {
            termination_date: dto.termination_date
              ? new Date(`${dto.termination_date}T00:00:00.000Z`)
              : null,
          }),
          ...(dto.resignation_date !== undefined && {
            resignation_date: dto.resignation_date
              ? new Date(`${dto.resignation_date}T00:00:00.000Z`)
              : null,
          }),
          ...(dto.tin_number !== undefined && {
            tin_number: dto.tin_number || null,
          }),
          ...(dto.pension_number !== undefined && {
            pension_number: dto.pension_number || null,
          }),
          updated_at: new Date(),
        },
      });

      if (dto.organization_node_id && dto.organization_role_type_id) {
        const existingRole = existing.organization_node_roles?.[0];
        if (existingRole) {
          await tx.organization_node_roles.update({
            where: { id: existingRole.id },
            data: {
              organization_node_id: dto.organization_node_id,
              role_type_id: dto.organization_role_type_id,
              updated_at: new Date(),
            },
          });
        } else {
          await tx.organization_node_roles.create({
            data: {
              employee_id: id,
              organization_node_id: dto.organization_node_id,
              role_type_id: dto.organization_role_type_id,
              is_primary: true,
              start_date: new Date(),
              is_active: true,
            },
          });
        }
      }

      await this.auditService.log({
        userId: actor?.userId,
        username: actor?.username,
        action: 'UPDATE_EMPLOYEE',
        entityType: 'EMPLOYEE',
        entityId: updated.id,
        oldValues: existing,
        newValues: updated,
      });
      return updated;
    });
  }

  async activate(id: string, actor?: { userId?: string; username?: string }) {
    const emp = await this.prisma.employees.findUnique({ where: { id } });
    if (!emp) throw new NotFoundException('Employee not found');
    return this.prisma.$transaction(async (tx) => {
      const u = await tx.employees.update({
        where: { id },
        data: { is_active: true, updated_at: new Date() },
      });
      await tx.users.updateMany({
        where: { employee_id: id },
        data: { is_active: true },
      });
      await tx.organization_node_roles.updateMany({
        where: { employee_id: id },
        data: { is_active: true },
      });
      await tx.audit_logs.create({
        data: {
          user_id: actor?.userId,
          username: actor?.username,
          action: 'ACTIVATE_EMPLOYEE',
          entity_type: 'EMPLOYEE',
          entity_id: id,
          old_values: { is_active: false },
          new_values: { is_active: true },
        },
      });
      return u;
    });
  }

  async deactivate(id: string, actor?: { userId?: string; username?: string }) {
    const emp = await this.prisma.employees.findUnique({ where: { id } });
    if (!emp) throw new NotFoundException('Employee not found');
    return this.prisma.$transaction(async (tx) => {
      const today = new Date();
      await tx.employee_position_history.updateMany({
        where: { employee_id: id, end_date: null },
        data: { end_date: today },
      });
      const u = await tx.employees.update({
        where: { id },
        data: { is_active: false, updated_at: today },
      });
      await tx.users.updateMany({
        where: { employee_id: id },
        data: { is_active: false },
      });
      await tx.organization_node_roles.updateMany({
        where: { employee_id: id },
        data: { is_active: false },
      });
      await tx.audit_logs.create({
        data: {
          user_id: actor?.userId,
          username: actor?.username,
          action: 'DEACTIVATE_EMPLOYEE',
          entity_type: 'EMPLOYEE',
          entity_id: id,
          old_values: { is_active: true },
          new_values: { is_active: false },
        },
      });
      return u;
    });
  }

  async getOrganizationRoleTypes() {
    return this.prisma.organization_role_types.findMany({
      where: { is_active: true },
      orderBy: { hierarchy_rank: 'asc' },
    });
  }

  async getNodeTypesForRole(roleTypeId: string) {
    const roleType = await this.prisma.organization_role_types.findUnique({
      where: { id: roleTypeId },
      select: { hierarchy_rank: true, name: true, code: true },
    });
    if (!roleType) throw new NotFoundException('Role type not found');

    const allNodeTypes = await this.prisma.organization_node_types.findMany({
      where: {
        is_active: true,
        code: { notIn: EmployeeService.EXCLUDED_CODES },
      },
      orderBy: { hierarchy_order: 'asc' },
    });

    if (roleType.hierarchy_rank != null) {
      return {
        role: roleType,
        nodeTypes: allNodeTypes.filter(
          (nt) => nt.hierarchy_order <= roleType.hierarchy_rank!,
        ),
        maxDepth: roleType.hierarchy_rank,
      };
    }
    return { role: roleType, nodeTypes: allNodeTypes, maxDepth: null };
  }

  async getRootNodeTypes() {
    const allNodeTypes = await this.prisma.organization_node_types.findMany({
      where: {
        is_active: true,
        code: { notIn: EmployeeService.EXCLUDED_CODES },
      },
      orderBy: { hierarchy_order: 'asc' },
    });
    const rootNodes = await this.prisma.organization_nodes.findMany({
      where: {
        is_active: true,
        parent_node_id: null,
        code: { notIn: EmployeeService.EXCLUDED_CODES },
      },
      select: { node_type_id: true },
      distinct: ['node_type_id'],
    });
    const rootTypeIds = new Set(rootNodes.map((n) => n.node_type_id));
    return allNodeTypes.filter((nt) => rootTypeIds.has(nt.id));
  }

  async getNodesByType(nodeTypeId: string, parentNodeId?: string) {
    return this.prisma.organization_nodes.findMany({
      where: {
        is_active: true,
        node_type_id: nodeTypeId,
        code: { notIn: EmployeeService.EXCLUDED_CODES },
        ...(parentNodeId
          ? { parent_node_id: parentNodeId }
          : { parent_node_id: null }),
      },
      include: {
        organization_node_types: {
          select: { id: true, name: true, code: true, hierarchy_order: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async getChildNodeTypes(parentNodeId: string) {
    const childNodes = await this.prisma.organization_nodes.findMany({
      where: {
        is_active: true,
        parent_node_id: parentNodeId,
        code: { notIn: EmployeeService.EXCLUDED_CODES },
      },
      select: { node_type_id: true },
      distinct: ['node_type_id'],
    });
    if (childNodes.length === 0) return [];
    return this.prisma.organization_node_types.findMany({
      where: {
        id: { in: childNodes.map((n) => n.node_type_id) },
        is_active: true,
        code: { notIn: EmployeeService.EXCLUDED_CODES },
      },
      orderBy: { hierarchy_order: 'asc' },
    });
  }

  async getOrganizationOptions() {
    const nodeTypes = await this.prisma.organization_node_types.findMany({
      where: {
        is_active: true,
        code: { notIn: EmployeeService.EXCLUDED_CODES },
      },
      orderBy: { hierarchy_order: 'asc' },
    });
    const nodes = await this.prisma.organization_nodes.findMany({
      where: {
        is_active: true,
        code: { notIn: EmployeeService.EXCLUDED_CODES },
      },
      include: { organization_node_types: true },
      orderBy: [{ hierarchy_level: 'asc' }, { name: 'asc' }],
    });
    return { nodeTypes, nodes };
  }

  async getOrganizationTree() {
    const nodes = await this.prisma.organization_nodes.findMany({
      where: {
        is_active: true,
        code: { notIn: EmployeeService.EXCLUDED_CODES },
      },
      include: {
        organization_node_types: {
          select: { id: true, name: true, code: true, hierarchy_order: true },
        },
        organization_node_roles: {
          where: { is_active: true },
          include: {
            employees: {
              select: {
                id: true,
                full_name: true,
                employee_code: true,
                is_active: true,
              },
            },
            organization_role_types: {
              select: {
                id: true,
                name: true,
                code: true,
                hierarchy_rank: true,
              },
            },
          },
        },
      },
      orderBy: [{ hierarchy_level: 'asc' }, { name: 'asc' }],
    });
    const nodeMap = new Map<string, any>();
    nodes.forEach((n) => nodeMap.set(n.id, { ...n, children: [] }));
    const roots: any[] = [];
    nodes.forEach((n) => {
      const current = nodeMap.get(n.id);
      if (!n.parent_node_id || !nodeMap.has(n.parent_node_id))
        roots.push(current);
      else nodeMap.get(n.parent_node_id)?.children.push(current);
    });
    return roots;
  }

  async getSupervisorsByNode(
    organizationNodeId: string,
    organizationRoleTypeId?: string,
    employeeId?: string,
  ) {
    if (!organizationNodeId) return [];

    const selectedNode = await this.prisma.organization_nodes.findUnique({
      where: { id: organizationNodeId },
      select: {
        id: true,
        name: true,
        parent_node_id: true,
        hierarchy_level: true,
      },
    });
    if (!selectedNode) return [];

    let selectedRoleRank: number | null = null;
    if (organizationRoleTypeId) {
      const roleType = await this.prisma.organization_role_types.findUnique({
        where: { id: organizationRoleTypeId },
        select: { hierarchy_rank: true },
      });
      if (roleType) selectedRoleRank = roleType.hierarchy_rank;
    }

    const topRole = await this.prisma.organization_role_types.findFirst({
      where: { is_active: true, hierarchy_rank: { not: null } },
      orderBy: { hierarchy_rank: 'asc' },
      select: { hierarchy_rank: true },
    });
    const isTopRole =
      selectedRoleRank !== null &&
      topRole !== null &&
      selectedRoleRank === topRole.hierarchy_rank;
    if (isTopRole && !selectedNode.parent_node_id) return [];

    const eligibleNodeIds: string[] = [selectedNode.id];
    const ancestorInfo = new Map<string, { name: string; level: number }>();

    let walkId: string | null = selectedNode.parent_node_id;
    while (walkId) {
      const ancestor = await this.prisma.organization_nodes.findUnique({
        where: { id: walkId },
        select: {
          id: true,
          name: true,
          hierarchy_level: true,
          parent_node_id: true,
        },
      });
      if (!ancestor) break;
      eligibleNodeIds.push(ancestor.id);
      ancestorInfo.set(ancestor.id, {
        name: ancestor.name,
        level: ancestor.hierarchy_level,
      });
      walkId = ancestor.parent_node_id;
    }

    const excludeIds: string[] = [];
    if (employeeId) {
      excludeIds.push(employeeId);
      excludeIds.push(...(await this.getSubordinateIds(employeeId)));
    }

    const orgNodeRoles = await this.prisma.organization_node_roles.findMany({
      where: {
        organization_node_id: { in: eligibleNodeIds },
        is_active: true,
        ...(excludeIds.length > 0
          ? { employee_id: { notIn: excludeIds } }
          : {}),
      },
      include: {
        employees: {
          select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            full_name: true,
            is_active: true,
          },
        },
        organization_role_types: {
          select: { id: true, name: true, code: true, hierarchy_rank: true },
        },
        organization_nodes: {
          select: { id: true, name: true, hierarchy_level: true },
        },
      },
    });

    const myRank = selectedRoleRank ?? 999;

    const results = orgNodeRoles
      .filter((r) => {
        if (!r.employees.is_active) return false;
        const theirNodeId = r.organization_nodes?.id;
        if (!theirNodeId) return false;
        const isSameNode = theirNodeId === selectedNode.id;
        const isAncestor = ancestorInfo.has(theirNodeId);
        if (isSameNode) {
          const theirRank = r.organization_role_types?.hierarchy_rank ?? 999;
          return theirRank < myRank;
        }
        return isAncestor;
      })
      .map((r) => {
        const theirNodeId = r.organization_nodes?.id || '';
        const isSameNode = theirNodeId === selectedNode.id;
        const ancestor = ancestorInfo.get(theirNodeId);

        let groupLabel: string;
        if (isSameNode) {
          groupLabel = `Same Node — ${r.organization_nodes?.name || ''}`;
        } else if (ancestor) {
          const levelsUp = selectedNode.hierarchy_level - ancestor.level;
          const desc =
            levelsUp === 1
              ? 'Direct Parent'
              : levelsUp === 2
                ? 'Grandparent'
                : `${levelsUp} levels up`;
          groupLabel = `${r.organization_nodes?.name || ''} (${desc})`;
        } else {
          groupLabel = r.organization_nodes?.name || 'Unknown';
        }

        return {
          employee_id: r.employees.id,
          employee_code: r.employees.employee_code,
          full_name:
            r.employees.full_name ||
            `${r.employees.first_name} ${r.employees.last_name}`,
          role_type: r.organization_role_types?.name || '-',
          role_type_code: r.organization_role_types?.code || '-',
          role_rank: r.organization_role_types?.hierarchy_rank ?? 999,
          node_name: r.organization_nodes?.name || '-',
          node_id: theirNodeId,
          hierarchy_level: r.organization_nodes?.hierarchy_level ?? 999,
          is_same_node: isSameNode,
          is_ancestor_node: !isSameNode,
          group_label: groupLabel,
        };
      });

    const unique = results.filter(
      (s, i, self) =>
        i === self.findIndex((t) => t.employee_id === s.employee_id),
    );
    unique.sort((a, b) => {
      if (a.is_same_node && !b.is_same_node) return 1;
      if (!a.is_same_node && b.is_same_node) return -1;
      if (a.hierarchy_level !== b.hierarchy_level)
        return a.hierarchy_level - b.hierarchy_level;
      if (a.role_rank !== b.role_rank) return a.role_rank - b.role_rank;
      return a.full_name.localeCompare(b.full_name);
    });

    return unique;
  }

  async generateBulkUploadTemplate(): Promise<Buffer> {
    const [nodes, nodeTypes, roleTypes, positions, statuses] =
      await Promise.all([
        this.prisma.organization_nodes.findMany({
          where: {
            is_active: true,
            code: { notIn: EmployeeService.EXCLUDED_CODES },
          },
          include: {
            organization_node_types: { select: { name: true } },
            organization_nodes: { select: { name: true } },
          },
          orderBy: [{ hierarchy_level: 'asc' }, { name: 'asc' }],
        }),
        this.prisma.organization_node_types.findMany({
          where: {
            is_active: true,
            code: { notIn: EmployeeService.EXCLUDED_CODES },
          },
          orderBy: { hierarchy_order: 'asc' },
        }),
        this.prisma.organization_role_types.findMany({
          where: { is_active: true },
          orderBy: { hierarchy_rank: 'asc' },
        }),
        this.prisma.positions.findMany({
          where: { is_active: true },
          orderBy: { title: 'asc' },
        }),
        this.prisma.employee_statuses.findMany({
          where: { is_active: true },
          orderBy: { name: 'asc' },
        }),
      ]);

    const employees = await this.prisma.employees.findMany({
      where: { is_active: true },
      include: {
        organization_nodes: { select: { name: true } },
        organization_node_roles: {
          where: { is_active: true, is_primary: true },
          include: { organization_role_types: { select: { name: true } } },
        },
      },
      orderBy: { full_name: 'asc' },
    });

    const wb = XLSX.utils.book_new();

    // Sheet 1: Employee Data
    const mainHeaders = [
      'First Name',
      'Middle Name',
      'Last Name',
      'Gender',
      'Birth Date',
      'Email',
      'Phone',
      'National ID',
      'Address',
      'Emergency Contact Name',
      'Emergency Contact Phone',
      'Hire Date',
      'Probation End Date',
      'Organization Node ID',
      'Role Type ID',
      'Position ID',
      'Supervisor ID',
      'Employee Status ID',
      'Manual Code',
      'Hire Type',
      'TIN Number',
      'Pension Number',
    ];
    const mainInstructions = [
      'REQUIRED',
      'Optional',
      'REQUIRED',
      'Male/Female',
      'YYYY-MM-DD',
      'Optional',
      'Optional',
      'Optional',
      'Optional',
      'Optional',
      'Optional',
      'REQUIRED (YYYY-MM-DD)',
      'YYYY-MM-DD',
      'REQUIRED — See "Org Nodes" sheet',
      'REQUIRED — See "Role Types" sheet',
      'REQUIRED — See "Positions" sheet',
      'Optional — See "Employees" sheet',
      'Optional — See "Statuses" sheet',
      'Optional',
      'New Hire/Transfer/Rehire/Contract',
      'Optional',
      'Optional',
    ];
    const mainSample = [
      'John',
      'Michael',
      'Doe',
      'Male',
      '1990-01-15',
      'john.doe@example.com',
      '+251911000000',
      'ID-12345',
      'Addis Ababa',
      'Jane Doe',
      '+251922000000',
      '2025-01-01',
      '2025-04-01',
      '<paste from Org Nodes>',
      '<paste from Role Types>',
      '<paste from Positions>',
      '<paste from Employees or leave empty>',
      '<paste from Statuses or leave empty>',
      'MAN-001',
      'New Hire',
      'TIN-000001',
      'PEN-000001',
    ];
    const mainWs = XLSX.utils.aoa_to_sheet([
      mainHeaders,
      mainInstructions,
      mainSample,
    ]);
    mainWs['!cols'] = mainHeaders.map((h) => ({
      wch: Math.max(h.length + 5, 22),
    }));
    XLSX.utils.book_append_sheet(wb, mainWs, 'Employee Data');

    // Sheet 2: Org Nodes
    const nodeHeaders = [
      'Node ID (copy this)',
      'Node Name',
      'Node Type',
      'Parent Node',
      'Hierarchy Level',
    ];
    const nodeRows = nodes.map((n) => [
      n.id,
      n.name,
      n.organization_node_types?.name || '—',
      n.organization_nodes?.name || '(Root)',
      n.hierarchy_level,
    ]);
    const nodeWs = XLSX.utils.aoa_to_sheet([
      [
        'ORGANIZATION NODES LOOKUP — Copy the Node ID into the Employee Data sheet',
      ],
      [],
      nodeHeaders,
      ...nodeRows,
    ]);
    nodeWs['!cols'] = [
      { wch: 40 },
      { wch: 30 },
      { wch: 20 },
      { wch: 30 },
      { wch: 15 },
    ];
    XLSX.utils.book_append_sheet(wb, nodeWs, 'Org Nodes');

    // Sheet 3: Role Types
    const roleHeaders = [
      'Role Type ID (copy this)',
      'Role Name',
      'Role Code',
      'Hierarchy Rank',
      'Description',
    ];
    const roleRows = roleTypes.map((r) => [
      r.id,
      r.name,
      r.code,
      r.hierarchy_rank ?? '—',
      r.description || '',
    ]);
    const roleWs = XLSX.utils.aoa_to_sheet([
      [
        'ROLE TYPES LOOKUP — Copy the Role Type ID into the Employee Data sheet',
      ],
      [],
      roleHeaders,
      ...roleRows,
    ]);
    roleWs['!cols'] = [
      { wch: 40 },
      { wch: 25 },
      { wch: 25 },
      { wch: 15 },
      { wch: 40 },
    ];
    XLSX.utils.book_append_sheet(wb, roleWs, 'Role Types');

    // Sheet 4: Positions
    const posHeaders = [
      'Position ID (copy this)',
      'Title',
      'Code',
      'Grade Level',
      'Is Managerial',
    ];
    const posRows = positions.map((p) => [
      p.id,
      p.title,
      p.code || '—',
      p.grade_level || '—',
      p.is_managerial ? 'Yes' : 'No',
    ]);
    const posWs = XLSX.utils.aoa_to_sheet([
      ['POSITIONS LOOKUP — Copy the Position ID into the Employee Data sheet'],
      [],
      posHeaders,
      ...posRows,
    ]);
    posWs['!cols'] = [
      { wch: 40 },
      { wch: 30 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
    ];
    XLSX.utils.book_append_sheet(wb, posWs, 'Positions');

    // Sheet 5: Employees (for Supervisor)
    const empHeaders = [
      'Employee ID (copy this)',
      'Full Name',
      'Employee Code',
      'Organization',
      'Role',
    ];
    const empRows = employees.map((e) => [
      e.id,
      e.full_name || `${e.first_name} ${e.last_name}`,
      e.employee_code,
      e.organization_nodes?.name || '—',
      e.organization_node_roles?.[0]?.organization_role_types?.name || '—',
    ]);
    const empWs = XLSX.utils.aoa_to_sheet([
      ['EMPLOYEES LOOKUP — Copy the Employee ID into the Supervisor ID column'],
      [],
      empHeaders,
      ...empRows,
    ]);
    empWs['!cols'] = [
      { wch: 40 },
      { wch: 30 },
      { wch: 15 },
      { wch: 25 },
      { wch: 20 },
    ];
    XLSX.utils.book_append_sheet(wb, empWs, 'Employees');

    // Sheet 6: Statuses
    const statusHeaders = [
      'Status ID (copy this)',
      'Status Name',
      'Status Code',
      'Description',
    ];
    const statusRows = statuses.map((s) => [
      s.id,
      s.name,
      s.code,
      s.description || '',
    ]);
    const statusWs = XLSX.utils.aoa_to_sheet([
      ['EMPLOYEE STATUSES LOOKUP — Copy the Status ID (optional)'],
      [],
      statusHeaders,
      ...statusRows,
    ]);
    statusWs['!cols'] = [{ wch: 40 }, { wch: 20 }, { wch: 20 }, { wch: 40 }];
    XLSX.utils.book_append_sheet(wb, statusWs, 'Statuses');

    // Sheet 7: Node Types Reference
    const ntHeaders = [
      'Node Type Name',
      'Code',
      'Hierarchy Order',
      'Description',
    ];
    const ntRows = nodeTypes.map((nt) => [
      nt.name,
      nt.code,
      nt.hierarchy_order,
      nt.description || '',
    ]);
    const ntWs = XLSX.utils.aoa_to_sheet([
      ['NODE TYPES REFERENCE — Organization hierarchy levels'],
      [],
      ntHeaders,
      ...ntRows,
    ]);
    ntWs['!cols'] = [{ wch: 25 }, { wch: 25 }, { wch: 15 }, { wch: 40 }];
    XLSX.utils.book_append_sheet(wb, ntWs, 'Node Types');

    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }

  /**
   * Parse an uploaded Excel file into raw row objects.
   */
  private parseBulkUploadFile(file: Express.Multer.File): any[] {
    if (!file?.buffer) throw new BadRequestException('No file uploaded');
    const wb = XLSX.read(file.buffer, { type: 'buffer', cellDates: true });
    const sn = wb.SheetNames[0];
    if (!sn) throw new BadRequestException('No sheets found in workbook');
    // Skip header row
    const rows: any[] = XLSX.utils.sheet_to_json(wb.Sheets[sn]);
    if (!rows.length) throw new BadRequestException('No data rows found');
    return rows;
  }

  /**
   * Build a BulkUploadRowDto from one Excel row with safe date normalization.
   */
  private rowToDto(row: any): BulkUploadRowDto {
    const getStr = (key: string) => {
      const v = row[key];
      if (v === undefined || v === null) return undefined;
      return String(v).trim();
    };

    const statusId = getStr('Employee Status ID');

    return {
      first_name: getStr('First Name') || '',
      last_name: getStr('Last Name') || '',
      middle_name: getStr('Middle Name'),
      gender: getStr('Gender'),
      birth_date: this.normalizeDate(row['Birth Date']) || undefined,
      email: getStr('Email'),
      phone_number: getStr('Phone'),
      national_id: getStr('National ID'),
      address: getStr('Address'),
      emergency_contact_name: getStr('Emergency Contact Name'),
      emergency_contact_phone: getStr('Emergency Contact Phone'),
      hire_date: this.normalizeDate(row['Hire Date']) || '',
      probation_end_date:
        this.normalizeDate(row['Probation End Date']) || undefined,
      employee_status_id: statusId,
      organization_node_id: getStr('Organization Node ID') || '',
      organization_role_type_id: getStr('Role Type ID') || '',
      current_position_id: getStr('Position ID') || '',
      supervisor_employee_id: getStr('Supervisor ID'),
      manual_employee_code: getStr('Manual Code'),
      profile_image_url: getStr('Profile Image URL'),
      hire_type: getStr('Hire Type'),
      tin_number: getStr('TIN Number'),
      pension_number: getStr('Pension Number'),
    };
  }

  /**
   * Helper / validator: scan uploaded file, cross-check against Prisma model
   * and database, and return per-row errors and warnings.
   */
  async validateBulkUpload(
    file: Express.Multer.File,
  ): Promise<BulkUploadValidationResult> {
    const rows = this.parseBulkUploadFile(file);

    // Load reference data once for cross-checking
    const [
      nodes,
      roleTypes,
      positions,
      statuses,
      employees,
      existingEmails,
      existingManualCodes,
    ] = await Promise.all([
      this.prisma.organization_nodes.findMany({
        where: { is_active: true },
        select: { id: true },
      }),
      this.prisma.organization_role_types.findMany({
        where: { is_active: true },
        select: { id: true },
      }),
      this.prisma.positions.findMany({
        where: { is_active: true },
        select: { id: true },
      }),
      this.prisma.employee_statuses.findMany({
        where: { is_active: true },
        select: { id: true },
      }),
      this.prisma.employees.findMany({
        where: { is_active: true },
        select: { id: true, email: true, manual_employee_code: true },
      }),
      this.prisma.employees.findMany({
        where: { email: { not: null } },
        select: { email: true },
      }),
      this.prisma.employees.findMany({
        where: { manual_employee_code: { not: null } },
        select: { manual_employee_code: true },
      }),
    ]);

    const nodeIds = new Set(nodes.map((n) => n.id));
    const roleTypeIds = new Set(roleTypes.map((r) => r.id));
    const positionIds = new Set(positions.map((p) => p.id));
    const statusIds = new Set(statuses.map((s) => s.id));
    const employeeIds = new Set(employees.map((e) => e.id));
    const emailSet = new Set(existingEmails.map((e) => e.email?.toLowerCase()));
    const manualCodeSet = new Set(
      existingManualCodes.map((m) => m.manual_employee_code?.toLowerCase()),
    );

    const resultRows: BulkUploadValidationRow[] = rows.map((rawRow, idx) => {
      const rowNumber = idx + 2; // Excel row 1 is header
      const errors: BulkUploadValidationError[] = [];
      const dto = this.rowToDto(rawRow);

      // Required fields
      const requiredFields: { key: keyof BulkUploadRowDto; label: string }[] = [
        { key: 'first_name', label: 'First Name' },
        { key: 'last_name', label: 'Last Name' },
        { key: 'hire_date', label: 'Hire Date' },
        { key: 'organization_node_id', label: 'Organization Node ID' },
        { key: 'organization_role_type_id', label: 'Role Type ID' },
        { key: 'current_position_id', label: 'Position ID' },
      ];

      for (const { key, label } of requiredFields) {
        if (!dto[key]) {
          errors.push({
            row: rowNumber,
            field: label,
            message: `${label} is required`,
            type: 'ERROR',
          });
        }
      }

      // Date validations
      if (dto.hire_date && !this.normalizeDate(dto.hire_date)) {
        errors.push({
          row: rowNumber,
          field: 'Hire Date',
          message: 'Hire Date is not a valid date',
          type: 'ERROR',
        });
      }

      if (dto.birth_date && !this.normalizeDate(dto.birth_date)) {
        errors.push({
          row: rowNumber,
          field: 'Birth Date',
          message: 'Birth Date is not a valid date',
          type: 'ERROR',
        });
      }

      if (dto.probation_end_date && !this.normalizeDate(dto.probation_end_date)) {
        errors.push({
          row: rowNumber,
          field: 'Probation End Date',
          message: 'Probation End Date is not a valid date',
          type: 'ERROR',
        });
      }

      if (
        dto.birth_date &&
        dto.hire_date &&
        new Date(dto.birth_date) >= new Date(dto.hire_date)
      ) {
        errors.push({
          row: rowNumber,
          field: 'Birth Date / Hire Date',
          message: 'Birth Date must be before Hire Date',
          type: 'ERROR',
        });
      }

      if (
        dto.probation_end_date &&
        dto.hire_date &&
        new Date(dto.probation_end_date) <= new Date(dto.hire_date)
      ) {
        errors.push({
          row: rowNumber,
          field: 'Probation End Date',
          message: 'Probation End Date must be after Hire Date',
          type: 'ERROR',
        });
      }

      // Email format and uniqueness
      if (dto.email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(dto.email)) {
          errors.push({
            row: rowNumber,
            field: 'Email',
            message: 'Email format is invalid',
            type: 'ERROR',
          });
        } else if (emailSet.has(dto.email.toLowerCase())) {
          errors.push({
            row: rowNumber,
            field: 'Email',
            message: 'Email already exists in the system',
            type: 'ERROR',
          });
        }
      }

      // Manual code uniqueness
      if (dto.manual_employee_code) {
        if (
          manualCodeSet.has(dto.manual_employee_code.toLowerCase())
        ) {
          errors.push({
            row: rowNumber,
            field: 'Manual Code',
            message: 'Manual employee code already exists',
            type: 'ERROR',
          });
        }
      }

      // Cross-check IDs against database
      if (
        dto.organization_node_id &&
        !nodeIds.has(dto.organization_node_id)
      ) {
        errors.push({
          row: rowNumber,
          field: 'Organization Node ID',
          message: 'Organization Node ID does not exist',
          type: 'ERROR',
        });
      }

      if (
        dto.organization_role_type_id &&
        !roleTypeIds.has(dto.organization_role_type_id)
      ) {
        errors.push({
          row: rowNumber,
          field: 'Role Type ID',
          message: 'Role Type ID does not exist',
          type: 'ERROR',
        });
      }

      if (
        dto.current_position_id &&
        !positionIds.has(dto.current_position_id)
      ) {
        errors.push({
          row: rowNumber,
          field: 'Position ID',
          message: 'Position ID does not exist',
          type: 'ERROR',
        });
      }

      if (
        dto.supervisor_employee_id &&
        !employeeIds.has(dto.supervisor_employee_id)
      ) {
        errors.push({
          row: rowNumber,
          field: 'Supervisor ID',
          message: 'Supervisor ID does not exist',
          type: 'ERROR',
        });
      }

      if (
        dto.employee_status_id &&
        !statusIds.has(dto.employee_status_id)
      ) {
        errors.push({
          row: rowNumber,
          field: 'Employee Status ID',
          message: 'Employee Status ID does not exist',
          type: 'ERROR',
        });
      }

      // Enum-like validations
      if (
        dto.gender &&
        !EmployeeService.ALLOWED_GENDERS.includes(dto.gender.toUpperCase())
      ) {
        errors.push({
          row: rowNumber,
          field: 'Gender',
          message: `Gender must be one of: ${EmployeeService.ALLOWED_GENDERS.join(', ')}`,
          type: 'ERROR',
        });
      }

      if (
        dto.hire_type &&
        !EmployeeService.ALLOWED_HIRE_TYPES.includes(dto.hire_type.toUpperCase())
      ) {
        errors.push({
          row: rowNumber,
          field: 'Hire Type',
          message: `Hire Type must be one of: ${EmployeeService.ALLOWED_HIRE_TYPES.join(', ')}`,
          type: 'ERROR',
        });
      }

      // Warnings
      if (!dto.employee_status_id) {
        errors.push({
          row: rowNumber,
          field: 'Employee Status ID',
          message: 'No status provided; system default will be used',
          type: 'WARNING',
        });
      }

      if (!dto.email) {
        errors.push({
          row: rowNumber,
          field: 'Email',
          message: 'No email provided; user account cannot be auto-created',
          type: 'WARNING',
        });
      }

      return {
        row: rowNumber,
        data: dto,
        isValid: !errors.some((e) => e.type === 'ERROR'),
        errors,
      };
    });

    const valid = resultRows.filter((r) => r.isValid).length;
    const invalid = resultRows.length - valid;

    return {
      total: resultRows.length,
      valid,
      invalid,
      rows: resultRows,
    };
  }

  /**
   * Commit pre-validated rows after the HR admin has edited them in the UI.
   */
  async commitBulkUpload(
    rows: BulkUploadRowDto[],
    actor?: { userId?: string; username?: string },
  ): Promise<BulkUploadCommitResult> {
    if (!rows || rows.length === 0) {
      throw new BadRequestException('No rows to import');
    }

    const result: BulkUploadCommitResult = {
      total: rows.length,
      imported: 0,
      failed: 0,
      details: {
        success: [],
        failed: [],
      },
    };

    for (let i = 0; i < rows.length; i++) {
      const dto = rows[i];
      try {
        const created = await this.create(dto, actor);
        result.imported++;
        result.details.success.push({
          row: i + 2,
          employee_code: created.employee.employee_code,
          name: `${dto.first_name} ${dto.last_name}`.trim(),
        });
      } catch (e: any) {
        result.failed++;
        result.details.failed.push({
          row: i + 2,
          name: `${dto.first_name || ''} ${dto.last_name || ''}`.trim(),
          error: e.message || 'Unknown error',
        });
      }
    }

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'BULK_UPLOAD_COMMIT',
      entityType: 'EMPLOYEE',
      newValues: {
        total: result.total,
        imported: result.imported,
        failed: result.failed,
      },
    });

    return result;
  }

  async bulkUpload(
    file: Express.Multer.File,
    actor?: { userId?: string; username?: string },
  ) {
    const rows = this.parseBulkUploadFile(file);
    const statusId = await this.resolveActiveEmployeeStatusId();
    const results: { success: any[]; failed: any[] } = {
      success: [],
      failed: [],
    };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rn = i + 2;
      try {
        const dto: CreateEmployeeDto = {
          first_name: String(row['First Name'] || '').trim(),
          last_name: String(row['Last Name'] || '').trim(),
          hire_date: this.normalizeDate(row['Hire Date']) || '',
          organization_node_id: String(
            row['Organization Node ID'] || '',
          ).trim(),
          organization_role_type_id: String(
            row['Role Type ID'] || '',
          ).trim(),
          current_position_id: String(row['Position ID'] || '').trim(),
          middle_name: row['Middle Name']
            ? String(row['Middle Name']).trim()
            : undefined,
          gender: row['Gender'] ? String(row['Gender']).trim() : undefined,
          birth_date: this.normalizeDate(row['Birth Date']) || undefined,
          email: row['Email'] ? String(row['Email']).trim() : undefined,
          phone_number: row['Phone']
            ? String(row['Phone']).trim()
            : undefined,
          national_id: row['National ID']
            ? String(row['National ID']).trim()
            : undefined,
          address: row['Address'] ? String(row['Address']).trim() : undefined,
          emergency_contact_name: row['Emergency Contact Name']
            ? String(row['Emergency Contact Name']).trim()
            : undefined,
          emergency_contact_phone: row['Emergency Contact Phone']
            ? String(row['Emergency Contact Phone']).trim()
            : undefined,
          probation_end_date:
            this.normalizeDate(row['Probation End Date']) || undefined,
          employee_status_id: row['Employee Status ID']
            ? String(row['Employee Status ID']).trim()
            : statusId,
          supervisor_employee_id: row['Supervisor ID']
            ? String(row['Supervisor ID']).trim()
            : undefined,
          manual_employee_code: row['Manual Code']
            ? String(row['Manual Code']).trim()
            : undefined,
          hire_type: row['Hire Type']
            ? String(row['Hire Type']).trim()
            : undefined,
          tin_number: row['TIN Number']
            ? String(row['TIN Number']).trim()
            : undefined,
          pension_number: row['Pension Number']
            ? String(row['Pension Number']).trim()
            : undefined,
        };

        if (
          !dto.first_name ||
          !dto.last_name ||
          !dto.hire_date ||
          !dto.organization_node_id ||
          !dto.organization_role_type_id ||
          !dto.current_position_id
        ) {
          throw new Error('Missing required fields');
        }

        const created = await this.create(dto, actor);
        results.success.push({
          row: rn,
          employee_code: created.employee.employee_code,
          name: `${dto.first_name} ${dto.last_name}`,
        });
      } catch (e: any) {
        results.failed.push({
          row: rn,
          name: `${row['First Name'] || ''} ${row['Last Name'] || ''}`.trim(),
          error: e.message || 'Unknown',
        });
      }
    }

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'BULK_UPLOAD',
      entityType: 'EMPLOYEE',
      newValues: {
        total: rows.length,
        success: results.success.length,
        failed: results.failed.length,
      },
    });
    return {
      total: rows.length,
      imported: results.success.length,
      failed: results.failed.length,
      details: results,
    };
  }
}
