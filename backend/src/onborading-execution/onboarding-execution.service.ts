import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ActivationTokenService } from '../auth/services/activation-token.service';
import { AssignOnboardingDto } from './dto/assign-onboarding.dto';
import { AdminTaskCompletionDto } from './dto/admin-task-completion.dto';
import { ITTaskCompletionDto } from './dto/it-task-completion.dto';
import { UsernameConfigDto } from './dto/username-config.dto';
import * as crypto from 'crypto';

const DEFAULT_USERNAME_PATTERNS = [
  { code: 'FIRST_DOT_LAST', label: 'firstname.lastname', pattern: '{firstName}.{lastName}', is_default: true },
  { code: 'FIRST_DOT_MIDDLE', label: 'firstname.middlename', pattern: '{firstName}.{middleName}', is_default: false },
  { code: 'FIRST_ONLY', label: 'firstname', pattern: '{firstName}', is_default: false },
  { code: 'F_DOT_LAST', label: 'f.lastname', pattern: '{f}.{lastName}', is_default: false },
  { code: 'FIRST_UNDER_LAST', label: 'firstname_lastname', pattern: '{firstName}_{lastName}', is_default: false },
  { code: 'FIRST_LAST_NO_SEP', label: 'firstnamelastname', pattern: '{firstName}{lastName}', is_default: false },
  { code: 'EMP_CODE', label: 'employee_code', pattern: '{employeeCode}', is_default: false },
  { code: 'EMAIL_PREFIX', label: 'email (before @)', pattern: '{emailPrefix}', is_default: false },
];

const ADMIN_ROLE_CODES = ['SUPER_ADMIN', 'ADMIN', 'SYSTEM_ADMIN', 'SYSADMIN'];
const ADMIN_ROLE_PATTERNS = ['ADMIN', 'ADMINISTRATOR', 'SYSTEM_ADMIN', 'SUPER_ADMIN', 'SYSADMIN'];
const IT_KEYWORDS = ['IT', 'ICT', 'ITSUPP', 'ITSUPPORT', 'INFORMATIONTECHNOLOGY'];
const DEPENDENCY_TYPE_LABELS: Record<string, string> = { FS: 'Finish-to-Start', SS: 'Start-to-Start', FF: 'Finish-to-Finish', SF: 'Start-to-Finish' };

export interface UsernameSuggestionsResult {
  employee: { firstName: string; middleName: string | null; lastName: string; employeeCode: string; email: string | null };
  suggestions: { code: string; label: string; username: string; is_default: boolean | undefined }[];
  defaultUsername: string;
  defaultPatternCode: string | undefined;
}

export interface DependencyCheckResult {
  allDependenciesMet: boolean;
  canStart: boolean;
  canComplete: boolean;
  isBlocked: boolean;
  incompleteDependencies: { taskName: string; taskCode?: string; status: string; taskId: string; dependencyType: string; dependencyTypeLabel: string; blocksStart: boolean; blocksCompletion: boolean; message: string }[];
  startBlockedBy: string[];
  completionBlockedBy: string[];
}

interface RawDependencyRow { dep_id: string; depends_on_program_task_id: string; dependency_type: string; dependency_reason: string | null; dep_task_type_name: string | null; dep_task_type_code: string | null }
interface DependentRow { onboarding_program_task_id: string; dependency_type: string }
interface PredecessorRow { depends_on_program_task_id: string; dependency_type: string }

@Injectable()
export class OnboardingExecutionService {
  private readonly logger = new Logger(OnboardingExecutionService.name);
  private usernameConfig: UsernameConfigDto = { patterns: DEFAULT_USERNAME_PATTERNS, default_pattern_code: 'FIRST_DOT_LAST' };

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly activationTokenService: ActivationTokenService,
  ) {
    this.loadUsernameConfigFromDB();
  }

  private async findUserByEmployeeId(employeeId: string) {
    return this.prisma.users.findUnique({
      where: { employee_id: employeeId },
      select: { id: true, username: true, role_id: true, account_status: true },
    });
  }

  private async findUserByUsername(username: string) {
    return this.prisma.users.findUnique({ where: { username } });
  }

  private async findActiveRole(roleId: string) {
    return this.prisma.roles.findUnique({ where: { id: roleId }, select: { id: true, name: true, code: true, is_active: true } });
  }

  private async findValidStatus(code: string) {
    return this.prisma.task_statuses.findFirst({ where: { code, is_active: true } });
  }

  private async findAllActiveStatusCodes(): Promise<string[]> {
    const all = await this.prisma.task_statuses.findMany({ where: { is_active: true }, select: { code: true } });
    return all.map((s) => s.code);
  }

  private async findEmployeeTaskInstance(onboardingId: string, programTaskId: string) {
    return this.prisma.employee_onboarding_tasks.findFirst({
      where: { employee_onboarding_id: onboardingId, onboarding_program_task_id: programTaskId },
      select: { id: true, status: true, completion_percentage: true, is_blocked: true },
    });
  }

  private async findEmailConflict(email: string, excludeEmployeeId: string) {
    return this.prisma.employees.findFirst({ where: { email: email.toLowerCase().trim(), id: { not: excludeEmployeeId } } });
  }

  private async findActiveUserForEmployee(employeeId: string) {
    return this.prisma.users.findFirst({ where: { employee_id: employeeId, is_active: true }, select: { id: true } });
  }

  private async findDependenciesForTask(programTaskId: string): Promise<RawDependencyRow[]> {
    this.logger.debug(`findDependenciesForTask: programTaskId=${programTaskId}`);
    const results = await this.prisma.$queryRaw<RawDependencyRow[]>`
      SELECT d.id AS dep_id, d.depends_on_program_task_id, d.dependency_type, d.dependency_reason, tt.name AS dep_task_type_name, tt.code AS dep_task_type_code
      FROM onboarding.onboarding_program_task_dependencies d
      JOIN onboarding.onboarding_program_tasks pt ON pt.id = d.depends_on_program_task_id
      JOIN onboarding.onboarding_task_types tt ON tt.id = pt.task_type_id
      WHERE d.onboarding_program_task_id = ${programTaskId}::uuid`;
    this.logger.debug(`findDependenciesForTask: found ${results.length}`);
    return results;
  }

  private async findDependenciesForTaskFallback(programTaskId: string): Promise<RawDependencyRow[]> {
    this.logger.debug(`findDependenciesForTaskFallback: programTaskId=${programTaskId}`);
    const deps = await this.prisma.onboarding_program_task_dependencies.findMany({
      where: { onboarding_program_task_id: programTaskId },
      include: { onboarding_program_tasks_onboarding_program_task_dependencies_depends_on_program_task_idToonboarding_program_tasks: { include: { onboarding_task_types: { select: { name: true, code: true } } } } },
    });
    this.logger.debug(`findDependenciesForTaskFallback: found ${deps.length}`);
    return deps.map((d) => ({
      dep_id: d.id, depends_on_program_task_id: d.depends_on_program_task_id, dependency_type: d.dependency_type, dependency_reason: d.dependency_reason,
      dep_task_type_name: d.onboarding_program_tasks_onboarding_program_task_dependencies_depends_on_program_task_idToonboarding_program_tasks?.onboarding_task_types?.name || null,
      dep_task_type_code: d.onboarding_program_tasks_onboarding_program_task_dependencies_depends_on_program_task_idToonboarding_program_tasks?.onboarding_task_types?.code || null,
    }));
  }

  private async findTasksThatDependOn(programTaskId: string): Promise<DependentRow[]> {
    return this.prisma.$queryRaw<DependentRow[]>`SELECT onboarding_program_task_id, dependency_type FROM onboarding.onboarding_program_task_dependencies WHERE depends_on_program_task_id = ${programTaskId}::uuid`;
  }

  private async findPredecessorsInTx(tx: any, programTaskId: string): Promise<PredecessorRow[]> {
    return tx.$queryRaw<PredecessorRow[]>`SELECT depends_on_program_task_id, dependency_type FROM onboarding.onboarding_program_task_dependencies WHERE onboarding_program_task_id = ${programTaskId}::uuid`;
  }

  private async findDependentsInTx(tx: any, programTaskId: string): Promise<DependentRow[]> {
    return tx.$queryRaw<DependentRow[]>`SELECT onboarding_program_task_id, dependency_type FROM onboarding.onboarding_program_task_dependencies WHERE depends_on_program_task_id = ${programTaskId}::uuid`;
  }

  private async resolveActorEmployeeId(userId?: string): Promise<string | null> {
    if (!userId) return null;
    const user = await this.prisma.users.findUnique({ where: { id: userId }, select: { employee_id: true } });
    return user?.employee_id || null;
  }

  private addDays(date: Date, days: number): Date {
    const r = new Date(date); r.setDate(r.getDate() + days); return r;
  }

  private normalizeForMatch(value: string): string {
    return value.toUpperCase().replace(/[\s_\-]+/g, '');
  }

  private matchesPattern(value: string | null | undefined, patterns: string[]): boolean {
    if (!value) return false;
    const u = value.toUpperCase();
    return patterns.some((p) => u === p.toUpperCase() || u.includes(p.toUpperCase()));
  }

  private isExactAdminRole(roleCode: string | null | undefined): boolean {
    if (!roleCode) return false;
    return ADMIN_ROLE_CODES.some((c) => roleCode.toUpperCase().trim() === c);
  }

  private isITDepartmentNode(code: string | null | undefined, name: string | null | undefined): boolean {
    if (code) { const n = this.normalizeForMatch(code); if (n.startsWith('IT') || IT_KEYWORDS.some((k) => n === k || n.startsWith(k))) return true; }
    if (name) { const n = this.normalizeForMatch(name); if (n.startsWith('IT') || IT_KEYWORDS.some((k) => n === k || n.startsWith(k))) return true; }
    return false;
  }

  private async getITDepartmentNodeIds(): Promise<string[]> {
    const nodes = await this.prisma.organization_nodes.findMany({ where: { is_active: true }, select: { id: true, code: true, name: true } });
    return nodes.filter((n) => this.isITDepartmentNode(n.code, n.name)).map((n) => n.id);
  }

  private async getUserRoleCode(userId: string): Promise<string | null> {
    const user = await this.prisma.users.findUnique({ where: { id: userId }, select: { roles: { select: { code: true } } } });
    return user?.roles?.code || null;
  }

  private async isUserAdminOrIT(userId: string) {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      include: { roles: { select: { code: true, name: true, role_permissions: { include: { permissions: { select: { code: true } } } } } }, employees: { include: { organization_nodes: { select: { code: true, name: true } } } } },
    });
    if (!user) return { isAdmin: false, isITDepartment: false, hasAdminAccess: false, hasManageUsersPermission: false };
    const roleCode = user.roles?.code || '';
    const roleName = user.roles?.name || '';
    const isAdmin = this.matchesPattern(roleCode, ADMIN_ROLE_PATTERNS) || this.matchesPattern(roleName, ADMIN_ROLE_PATTERNS);
    const perms = user.roles?.role_permissions?.map((rp) => rp.permissions?.code) || [];
    const hasManageUsersPermission = perms.includes('MANAGE_USERS') || perms.includes('ADMIN') || perms.includes('MANAGE_ONBOARDING');
    const dc = user.employees?.organization_nodes?.code || '';
    const dn = user.employees?.organization_nodes?.name || '';
    const isITDepartment = this.isITDepartmentNode(dc, dn);
    return { isAdmin, isITDepartment, hasAdminAccess: isAdmin || hasManageUsersPermission || isITDepartment, hasManageUsersPermission, roleCode: user.roles?.code ?? undefined, roleName: user.roles?.name ?? undefined, departmentCode: dc || undefined, departmentName: dn || undefined };
  }

  private generateRandomPasswordHash(): string {
    const randomPassword = crypto.randomBytes(32).toString('hex');
    const bcrypt = require('bcrypt');
    return bcrypt.hashSync(randomPassword, 10);
  }

  private getDependencyTypeLabel(type: string): string {
    return DEPENDENCY_TYPE_LABELS[type] || type;
  }

  private evaluateDependency(depType: string, predecessorStatus: string): { blocksStart: boolean; blocksCompletion: boolean; message: string } {
    const isStarted = ['IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'SKIPPED'].includes(predecessorStatus);
    const isFinished = ['COMPLETED', 'SKIPPED'].includes(predecessorStatus);
    switch (depType) {
      case 'FS': return { blocksStart: !isFinished, blocksCompletion: !isFinished, message: isFinished ? 'Completed — proceed' : `"${predecessorStatus.replace(/_/g, ' ')}" — must finish first` };
      case 'SS': return { blocksStart: !isStarted, blocksCompletion: false, message: isStarted ? 'Started — you can start' : `"${predecessorStatus.replace(/_/g, ' ')}" — must start first` };
      case 'FF': return { blocksStart: false, blocksCompletion: !isFinished, message: isFinished ? 'Completed — you can complete' : `"${predecessorStatus.replace(/_/g, ' ')}" — must finish first` };
      case 'SF': return { blocksStart: false, blocksCompletion: !isStarted, message: isStarted ? 'Started — you can complete' : `"${predecessorStatus.replace(/_/g, ' ')}" — must start first` };
      default: return { blocksStart: !isFinished, blocksCompletion: !isFinished, message: `Unknown "${depType}" — treating as FS` };
    }
  }

  async checkTaskDependencies(onboardingId: string, programTaskId: string): Promise<DependencyCheckResult> {
    this.logger.debug(`checkTaskDependencies: onboardingId=${onboardingId}, programTaskId=${programTaskId}`);
    let rawDeps = await this.findDependenciesForTask(programTaskId);
    if (rawDeps.length === 0) rawDeps = await this.findDependenciesForTaskFallback(programTaskId);
    if (rawDeps.length === 0) {
      const taskCheck = await this.prisma.employee_onboarding_tasks.findUnique({ where: { id: programTaskId }, select: { id: true, onboarding_program_task_id: true } });
      if (taskCheck) {
        this.logger.warn(`WRONG ID: ${programTaskId} is employee task id, correct: ${taskCheck.onboarding_program_task_id}`);
        rawDeps = await this.findDependenciesForTask(taskCheck.onboarding_program_task_id);
        if (rawDeps.length === 0) rawDeps = await this.findDependenciesForTaskFallback(taskCheck.onboarding_program_task_id);
      }
    }
    if (rawDeps.length === 0) {
      return { allDependenciesMet: true, canStart: true, canComplete: true, isBlocked: false, incompleteDependencies: [], startBlockedBy: [], completionBlockedBy: [] };
    }
    const incompleteDependencies: DependencyCheckResult['incompleteDependencies'] = [];
    const startBlockedBy: string[] = [];
    const completionBlockedBy: string[] = [];
    for (const dep of rawDeps) {
      const depType = dep.dependency_type || 'FS';
      const taskName = dep.dep_task_type_name || 'Unknown Task';
      const taskCode = dep.dep_task_type_code || '';
      const predecessor = await this.findEmployeeTaskInstance(onboardingId, dep.depends_on_program_task_id);
      this.logger.debug(`  Predecessor "${taskName}": found=${!!predecessor}, status=${predecessor?.status || 'N/A'}, type=${depType}`);
      if (!predecessor) {
        incompleteDependencies.push({ taskName, taskCode, status: 'NOT_ASSIGNED', taskId: '', dependencyType: depType, dependencyTypeLabel: this.getDependencyTypeLabel(depType), blocksStart: true, blocksCompletion: true, message: `"${taskName}" not assigned yet` });
        startBlockedBy.push(taskName); completionBlockedBy.push(taskName); continue;
      }
      const ev = this.evaluateDependency(depType, predecessor.status);
      if (ev.blocksStart || ev.blocksCompletion) {
        incompleteDependencies.push({ taskName, taskCode, status: predecessor.status, taskId: predecessor.id, dependencyType: depType, dependencyTypeLabel: this.getDependencyTypeLabel(depType), blocksStart: ev.blocksStart, blocksCompletion: ev.blocksCompletion, message: ev.message });
        if (ev.blocksStart) startBlockedBy.push(taskName);
        if (ev.blocksCompletion) completionBlockedBy.push(taskName);
      }
    }
    const canStart = startBlockedBy.length === 0;
    const canComplete = completionBlockedBy.length === 0;
    const result: DependencyCheckResult = { allDependenciesMet: incompleteDependencies.length === 0, canStart, canComplete, isBlocked: !canStart, incompleteDependencies, startBlockedBy, completionBlockedBy };
    this.logger.debug(`checkTaskDependencies result: canStart=${canStart}, canComplete=${canComplete}, isBlocked=${!canStart}, deps=${incompleteDependencies.length}`);
    return result;
  }

    private async recalculateDependentsInTx(tx: any, onboardingId: string, changedProgramTaskId: string, now: Date, empName?: string) {
    const dependents = await this.findDependentsInTx(tx, changedProgramTaskId);
    if (dependents.length === 0) return;
    const depPtIds = dependents.map((d) => d.onboarding_program_task_id);
    const dependentTasks = await tx.employee_onboarding_tasks.findMany({
      where: { employee_onboarding_id: onboardingId, onboarding_program_task_id: { in: depPtIds }, status: { notIn: ['COMPLETED', 'SKIPPED'] } },
      include: { onboarding_program_tasks: { include: { onboarding_task_types: { select: { name: true, owner_node_id: true } } } } },
    });
    for (const dt of dependentTasks) {
      const allPredecessors = await this.findPredecessorsInTx(tx, dt.onboarding_program_task_id);
      let shouldBeBlocked = false;
      for (const pred of allPredecessors) {
        const predTask = await tx.employee_onboarding_tasks.findFirst({ where: { employee_onboarding_id: onboardingId, onboarding_program_task_id: pred.depends_on_program_task_id }, select: { status: true } });
        if (!predTask) { shouldBeBlocked = true; break; }
        const ev = this.evaluateDependency(pred.dependency_type || 'FS', predTask.status);
        if (ev.blocksStart) { shouldBeBlocked = true; break; }
      }
      const wasBlocked = dt.is_blocked;
      if (wasBlocked !== shouldBeBlocked) {
        await tx.employee_onboarding_tasks.update({ where: { id: dt.id }, data: { is_blocked: shouldBeBlocked, updated_at: now } });
        if (wasBlocked && !shouldBeBlocked) {
          const ownerNodeId = dt.onboarding_program_tasks?.onboarding_task_types?.owner_node_id;
          const taskName = dt.onboarding_program_tasks?.onboarding_task_types?.name || 'Task';
          if (ownerNodeId) {
            const nodeEmps = await tx.organization_node_roles.findMany({ where: { organization_node_id: ownerNodeId, is_active: true }, select: { employee_id: true } });
            const directEmps = await tx.employees.findMany({ where: { organization_node_id: ownerNodeId, is_active: true }, select: { id: true } });
            const allEmpIds = [...new Set([...nodeEmps.map((r: any) => r.employee_id), ...directEmps.map((e: any) => e.id)])];
            for (const eid of allEmpIds) {
              const user = await tx.users.findFirst({ where: { employee_id: eid, is_active: true }, select: { id: true } });
              if (user) {
                await tx.notifications.create({ data: { recipient_id: user.id, recipient_type: 'USER', title: `Task Unblocked: ${taskName}`, message: `"${taskName}"${empName ? ` for ${empName}` : ''} is now unblocked and ready to proceed.`, type: 'ACTION', link: '/dashboard/notification-center', entity_type: 'EMPLOYEE_ONBOARDING_TASK', entity_id: dt.id } });
              }
            }
          }
        }
      }
    }
  }



  private async checkAndCompleteOnboardingInTx(tx: any, onboardingId: string, now: Date, coordEmpId?: string, empName?: string) {
    const all = await tx.employee_onboarding_tasks.findMany({ where: { employee_onboarding_id: onboardingId }, select: { status: true } });
    if (!all.every((t: any) => t.status === 'COMPLETED' || t.status === 'SKIPPED')) return;
    await tx.employee_onboarding.update({ where: { id: onboardingId }, data: { status: 'COMPLETED', actual_completion_date: now, updated_at: now } });
    if (coordEmpId) {
      const cu = await tx.users.findFirst({ where: { employee_id: coordEmpId, is_active: true }, select: { id: true } });
      if (cu) await tx.notifications.create({ data: { recipient_id: cu.id, recipient_type: 'USER', title: `Onboarding Complete: ${empName || 'Employee'}`, message: `All tasks completed!`, type: 'SUCCESS', link: '/dashboard/notification-center', entity_type: 'EMPLOYEE_ONBOARDING', entity_id: onboardingId } });
    }
  }

  private async notifyEmployee(employeeId: string, title: string, message: string, type: string, entityId: string) {
    const u = await this.findActiveUserForEmployee(employeeId);
    if (!u) return;
    await this.prisma.notifications.create({ data: { recipient_id: u.id, recipient_type: 'USER', title, message, type, link: '/dashboard/notification-center', entity_type: 'EMPLOYEE_ONBOARDING', entity_id: entityId } });
  }

  private async notifyNodeEmployees(nodeId: string, title: string, message: string, type: string, entityId: string) {
    const re = await this.prisma.organization_node_roles.findMany({ where: { organization_node_id: nodeId, is_active: true }, select: { employee_id: true } });
    const de = await this.prisma.employees.findMany({ where: { organization_node_id: nodeId, is_active: true }, select: { id: true } });
    const ids = [...new Set([...re.map((r) => r.employee_id), ...de.map((e) => e.id)])];
    for (const id of ids) await this.notifyEmployee(id, title, message, type, entityId);
  }

  private async loadUsernameConfigFromDB() {
    try {
      const cl = await this.prisma.audit_logs.findFirst({ where: { action: 'USERNAME_CONFIG_SAVED', entity_type: 'SYSTEM_CONFIG' }, orderBy: { created_at: 'desc' } });
      if (cl?.new_values) { const s = cl.new_values as any; if (s.patterns && Array.isArray(s.patterns)) this.usernameConfig = s; }
    } catch { this.logger.warn('Could not load username config'); }
  }

  async getUsernameConfig() { return this.usernameConfig; }

  async saveUsernameConfig(dto: UsernameConfigDto, actor?: { userId?: string; username?: string }) {
    if (!dto.patterns?.length) throw new BadRequestException('At least one pattern required');
    const defs = dto.patterns.filter((p) => p.is_default);
    if (defs.length === 0) { (dto.patterns.find((p) => p.code === dto.default_pattern_code) || dto.patterns[0]).is_default = true; }
    else if (defs.length > 1) { const fi = dto.patterns.findIndex((x) => x.is_default); dto.patterns.forEach((p, i) => { p.is_default = i === fi; }); }
    dto.default_pattern_code = dto.patterns.find((p) => p.is_default)?.code || dto.patterns[0].code;
    this.usernameConfig = dto;
    await this.prisma.audit_logs.create({ data: { user_id: actor?.userId, username: actor?.username, action: 'USERNAME_CONFIG_SAVED', entity_type: 'SYSTEM_CONFIG', entity_id: null, new_values: dto as any } });
    return { success: true, config: dto };
  }

  async getUsernameSuggestions(employeeId: string): Promise<UsernameSuggestionsResult> {
    const emp = await this.prisma.employees.findUnique({ where: { id: employeeId }, select: { first_name: true, middle_name: true, last_name: true, employee_code: true, email: true } });
    if (!emp) throw new NotFoundException('Employee not found');
    const fn = (emp.first_name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const mn = (emp.middle_name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const ln = (emp.last_name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const ec = (emp.employee_code || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const ep = emp.email ? emp.email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '') : '';
    const sug = this.usernameConfig.patterns.map((p) => {
      let u = p.pattern.replace('{firstName}', fn).replace('{middleName}', mn).replace('{lastName}', ln).replace('{f}', fn.charAt(0)).replace('{m}', mn.charAt(0)).replace('{l}', ln.charAt(0)).replace('{employeeCode}', ec).replace('{emailPrefix}', ep);
      u = u.replace(/\.+/g, '.').replace(/_+/g, '_').replace(/^[._]+|[._]+$/g, '');
      return { code: p.code, label: p.label, username: u || fn || ec || 'user', is_default: p.is_default };
    }).filter((s) => s.username?.length >= 2);
    const def = sug.find((s) => s.is_default);
    return { employee: { firstName: emp.first_name, middleName: emp.middle_name, lastName: emp.last_name, employeeCode: emp.employee_code, email: emp.email }, suggestions: sug, defaultUsername: def?.username || sug[0]?.username || fn || ec, defaultPatternCode: this.usernameConfig.default_pattern_code };
  }

  async getTaskStatuses() { return this.prisma.task_statuses.findMany({ where: { is_active: true }, orderBy: { display_order: 'asc' } }); }

  async getAvailableRoles() { return this.prisma.roles.findMany({ where: { is_active: true }, select: { id: true, name: true, code: true, description: true, is_system_role: true }, orderBy: { name: 'asc' } }); }

  async getTaskDependencyStatus(taskId: string) {
    const task = await this.prisma.employee_onboarding_tasks.findUnique({ where: { id: taskId }, select: { id: true, employee_onboarding_id: true, onboarding_program_task_id: true, status: true, is_blocked: true } });
    if (!task) throw new NotFoundException('Task not found');
    const depCheck = await this.checkTaskDependencies(task.employee_onboarding_id, task.onboarding_program_task_id);
    if (task.is_blocked !== depCheck.isBlocked) await this.prisma.employee_onboarding_tasks.update({ where: { id: taskId }, data: { is_blocked: depCheck.isBlocked, updated_at: new Date() } });
    return { taskId, currentStatus: task.status, ...depCheck };
  }

  async getTaskEmployeeEmail(taskId: string) {
    const task = await this.prisma.employee_onboarding_tasks.findUnique({ where: { id: taskId }, include: { employee_onboarding: { include: { employees_employee_onboarding_employee_idToemployees: { select: { id: true, full_name: true, email: true, employee_code: true } } } } } });
    if (!task) throw new NotFoundException('Task not found');
    const employee = task.employee_onboarding?.employees_employee_onboarding_employee_idToemployees;
    const itTasks = await this.prisma.employee_onboarding_tasks.findMany({ where: { employee_onboarding_id: task.employee_onboarding_id, status: 'COMPLETED' }, include: { organization_nodes: { select: { id: true, code: true, name: true } }, onboarding_program_tasks: { include: { onboarding_task_types: { select: { name: true } } } } } });
    const completedIT = itTasks.find((t) => this.isITDepartmentNode(t.organization_nodes?.code, t.organization_nodes?.name));
    return { employee: employee ? { id: employee.id, fullName: employee.full_name, email: employee.email, employeeCode: employee.employee_code } : null, emailCreatedByIT: !!(completedIT && employee?.email), itTaskCompleted: !!completedIT, itTaskName: completedIT?.onboarding_program_tasks?.onboarding_task_types?.name };
  }

  async updateTaskStatus(taskId: string, statusCode: string, completionPercentage: number, remarks?: string, actor?: { userId?: string; username?: string }) {
    const task = await this.prisma.employee_onboarding_tasks.findUnique({
      where: { id: taskId },
      select: { id: true, employee_onboarding_id: true, onboarding_program_task_id: true, status: true, completion_percentage: true, actual_start_date: true, is_blocked: true, employee_onboarding: { select: { id: true, coordinator_employee_id: true, employees_employee_onboarding_employee_idToemployees: { select: { full_name: true } }, onboarding_programs: { select: { name: true } } } }, onboarding_program_tasks: { select: { onboarding_task_types: { select: { name: true, code: true, owner_node_id: true } } } } },
    });
    if (!task) throw new NotFoundException('Onboarding task not found');
    const validStatus = await this.findValidStatus(statusCode);
    if (!validStatus) { const codes = await this.findAllActiveStatusCodes(); throw new BadRequestException(`Invalid: ${statusCode}. Valid: ${codes.join(', ')}`); }
    const depCheck = await this.checkTaskDependencies(task.employee_onboarding_id, task.onboarding_program_task_id);
    if (statusCode === 'IN_PROGRESS' && !depCheck.canStart) { const b = depCheck.incompleteDependencies.filter((d) => d.blocksStart).map((d) => `"${d.taskName}" (${d.dependencyTypeLabel}: ${d.message})`).join('; '); throw new BadRequestException(`Cannot start. ${b}`); }
    if (statusCode === 'COMPLETED' && !depCheck.canComplete) { const b = depCheck.incompleteDependencies.filter((d) => d.blocksCompletion).map((d) => `"${d.taskName}" (${d.dependencyTypeLabel}: ${d.message})`).join('; '); throw new BadRequestException(`Cannot complete. ${b}`); }
    const actorEmpId = await this.resolveActorEmployeeId(actor?.userId);
    const now = new Date();
    const isDone = statusCode === 'COMPLETED';
    const pct = isDone ? 100 : Math.min(Math.max(completionPercentage, 0), 99);
    const oldStatus = task.status;
    const empName = task.employee_onboarding?.employees_employee_onboarding_employee_idToemployees?.full_name || 'Employee';
    const taskName = task.onboarding_program_tasks?.onboarding_task_types?.name || 'Task';
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.employee_onboarding_tasks.update({ where: { id: taskId }, data: { status: statusCode, completion_percentage: pct, completion_remarks: remarks || null, is_blocked: false, ...(statusCode === 'IN_PROGRESS' && !task.actual_start_date ? { actual_start_date: now } : {}), ...(isDone ? { completed_date: now, completed_by: actorEmpId } : {}), updated_at: now } });
      await this.recalculateDependentsInTx(tx, task.employee_onboarding_id, task.onboarding_program_task_id, now, empName);
      if (isDone) await this.checkAndCompleteOnboardingInTx(tx, task.employee_onboarding_id, now, task.employee_onboarding?.coordinator_employee_id ?? undefined, empName);
      return result;
    });
    if (task.employee_onboarding?.coordinator_employee_id) await this.notifyEmployee(task.employee_onboarding.coordinator_employee_id, `Task ${isDone ? 'Completed' : 'Updated'}: ${taskName}`, `${taskName} for ${empName} — ${isDone ? 'completed' : `${oldStatus} → ${statusCode} (${pct}%)`}`, isDone ? 'SUCCESS' : 'INFO', task.employee_onboarding_id);
    await this.auditService.log({ userId: actor?.userId, username: actor?.username, action: 'UPDATE_TASK_STATUS', entityType: 'EMPLOYEE_ONBOARDING_TASK', entityId: taskId, oldValues: { status: oldStatus, completion_percentage: task.completion_percentage }, newValues: { status: statusCode, completion_percentage: pct, remarks } });
    return updated;
  }

  async checkIfAdminTask(taskId: string, userId: string) {
    const task = await this.prisma.employee_onboarding_tasks.findUnique({
      where: { id: taskId },
      select: { id: true, employee_onboarding_id: true, onboarding_program_task_id: true, status: true, is_blocked: true, onboarding_program_tasks: { include: { onboarding_task_types: { select: { code: true, name: true, owner_node_id: true } } } }, organization_nodes: { select: { id: true, code: true, name: true } }, employee_onboarding: { include: { employees_employee_onboarding_employee_idToemployees: { select: { id: true, full_name: true, employee_code: true, email: true, first_name: true, middle_name: true, last_name: true } } } } },
    });
    if (!task) throw new NotFoundException('Task not found');
    this.logger.debug(`checkIfAdminTask: taskId=${taskId}, onboardingId=${task.employee_onboarding_id}, programTaskId=${task.onboarding_program_task_id}`);
    const userAccess = await this.isUserAdminOrIT(userId);
    const employee = task.employee_onboarding?.employees_employee_onboarding_employee_idToemployees;
    const existingUser = employee?.id ? await this.findUserByEmployeeId(employee.id) : null;
    const canPerformAdminAction = userAccess.hasAdminAccess && !existingUser;
    let usernameSuggestions: UsernameSuggestionsResult | null = null;
    if (employee?.id && canPerformAdminAction) { try { usernameSuggestions = await this.getUsernameSuggestions(employee.id); } catch { /* silent */ } }
    const dependencyCheck = await this.checkTaskDependencies(task.employee_onboarding_id, task.onboarding_program_task_id);
    if (task.is_blocked !== dependencyCheck.isBlocked) await this.prisma.employee_onboarding_tasks.update({ where: { id: taskId }, data: { is_blocked: dependencyCheck.isBlocked, updated_at: new Date() } });
    return {
      taskId, taskTypeCode: task.onboarding_program_tasks?.onboarding_task_types?.code, taskTypeName: task.onboarding_program_tasks?.onboarding_task_types?.name,
      ownerNodeId: task.organization_nodes?.id, ownerNodeCode: task.organization_nodes?.code, ownerNodeName: task.organization_nodes?.name,
      userAccess, canPerformAdminAction, dependencies: dependencyCheck,
      employee: employee ? { id: employee.id, fullName: employee.full_name, firstName: employee.first_name, middleName: employee.middle_name, lastName: employee.last_name, employeeCode: employee.employee_code, email: employee.email } : null,
      usernameSuggestions,
      existingUser: existingUser ? { id: existingUser.id, username: existingUser.username, accountStatus: existingUser.account_status, hasAccount: true } : { hasAccount: false },
    };
  }

  async adminCompleteTask(taskId: string, dto: AdminTaskCompletionDto, actor?: { userId?: string; username?: string; ipAddress?: string; userAgent?: string }) {
    const task = await this.prisma.employee_onboarding_tasks.findUnique({
      where: { id: taskId },
      select: {
        id: true, employee_onboarding_id: true, onboarding_program_task_id: true, status: true,
        employee_onboarding: {
          select: { id: true, coordinator_employee_id: true,
            employees_employee_onboarding_employee_idToemployees: { select: { id: true, full_name: true, first_name: true, employee_code: true, email: true, positions: { select: { title: true } }, organization_nodes: { select: { name: true } } } },
            onboarding_programs: { select: { name: true } },
          },
        },
        onboarding_program_tasks: { select: { onboarding_task_types: { select: { name: true, code: true, owner_node_id: true } } } },
      },
    });
    if (!task) throw new NotFoundException('Onboarding task not found');

    const depCheck = await this.checkTaskDependencies(task.employee_onboarding_id, task.onboarding_program_task_id);
    if (!depCheck.canComplete) { const b = depCheck.incompleteDependencies.filter((d) => d.blocksCompletion).map((d) => `"${d.taskName}"`).join(', '); throw new BadRequestException(`Blocked by: ${b}`); }

    if (actor?.userId) { const a = await this.isUserAdminOrIT(actor.userId); if (!a.hasAdminAccess) throw new ForbiddenException('No admin permission'); }

    const employee = task.employee_onboarding?.employees_employee_onboarding_employee_idToemployees;
    if (!employee) throw new BadRequestException('Employee not found');

    const ea = await this.findUserByEmployeeId(employee.id);
    if (ea) throw new ConflictException(`Account exists: ${ea.username}`);

    if (await this.findUserByUsername(dto.username)) throw new ConflictException(`Username "${dto.username}" taken`);

    if (dto.email) { const ec = await this.findEmailConflict(dto.email, employee.id); if (ec) throw new ConflictException(`Email "${dto.email}" assigned`); }

    const role = await this.findActiveRole(dto.role_id);
    if (!role) throw new NotFoundException('Role not found');
    if (!role.is_active) throw new BadRequestException('Role inactive');

    const actorEmpId = await this.resolveActorEmployeeId(actor?.userId);
    const now = new Date();
    const empName = employee.full_name || 'Employee';
    const empEmail = dto.email || employee.email;

    if (!empEmail) throw new BadRequestException('Employee email is required to send activation link');

    const pwHash = this.generateRandomPasswordHash();

    const result = await this.prisma.$transaction(async (tx) => {
      if (dto.email) { await tx.employees.update({ where: { id: employee.id }, data: { email: dto.email.toLowerCase().trim(), updated_at: now } }); }

      const newUser = await tx.users.create({
        data: { employee_id: employee.id, username: dto.username, password_hash: pwHash, role_id: dto.role_id, must_change_password: true, is_active: true, is_email_verified: false, login_attempt_count: 0, is_locked: false, account_status: 'INVITED' },
      });

      await tx.employee_onboarding_tasks.update({
        where: { id: taskId },
        data: { status: 'COMPLETED', completion_percentage: 100, completion_remarks: dto.remarks || `Account created: ${dto.username}, Role: ${role.name}. Activation email sent.`, completed_date: now, completed_by: actorEmpId, is_blocked: false, updated_at: now },
      });

      await this.recalculateDependentsInTx(tx, task.employee_onboarding_id, task.onboarding_program_task_id, now, empName);
      await this.checkAndCompleteOnboardingInTx(tx, task.employee_onboarding_id, now, task.employee_onboarding?.coordinator_employee_id ?? undefined, empName);

      await tx.audit_logs.create({
        data: { user_id: actor?.userId, username: actor?.username, action: 'ADMIN_CREATE_USER_ACCOUNT', entity_type: 'USER', entity_id: newUser.id, new_values: { employee_id: employee.id, employee_name: empName, username: dto.username, role_name: role.name, task_id: taskId, email: empEmail } },
      });

      return { newUser, empEmail };
    });

    const emailResult = await this.activationTokenService.sendActivationEmail(result.newUser.id, { userId: actor?.userId, username: actor?.username, ipAddress: actor?.ipAddress, userAgent: actor?.userAgent }, false);

    return {
      success: true,
      user: { id: result.newUser.id, username: result.newUser.username, role, email: result.empEmail, accountStatus: 'INVITED' },
      activation: { emailSent: emailResult.emailSent, message: emailResult.message, expiresAt: emailResult.expiresAt },
      message: emailResult.emailSent ? `Account created for ${empName}. Activation email sent to ${result.empEmail}.` : `Account created for ${empName}. ${emailResult.message}`,
    };
  }

  async itCompleteTask(taskId: string, dto: ITTaskCompletionDto, actor?: { userId?: string; username?: string }) {
    const task = await this.prisma.employee_onboarding_tasks.findUnique({
      where: { id: taskId },
      select: { id: true, employee_onboarding_id: true, onboarding_program_task_id: true, status: true, actual_start_date: true, employee_onboarding: { select: { id: true, coordinator_employee_id: true, employees_employee_onboarding_employee_idToemployees: { select: { id: true, full_name: true, employee_code: true, email: true } } } }, onboarding_program_tasks: { include: { onboarding_task_types: { include: { organization_nodes: { select: { id: true, code: true, name: true } } } } } }, organization_nodes: { select: { id: true, code: true, name: true } } },
    });
    if (!task) throw new NotFoundException('Onboarding task not found');
    const ton = task.organization_nodes;
    const tton = task.onboarding_program_tasks?.onboarding_task_types?.organization_nodes;
    const isIT = this.isITDepartmentNode(ton?.code, ton?.name) || this.isITDepartmentNode(tton?.code, tton?.name);
    if (actor?.userId) { const a = await this.isUserAdminOrIT(actor.userId); if (!isIT && !a.hasAdminAccess) throw new BadRequestException('For IT tasks or administrators only'); if (!a.hasAdminAccess && !a.isITDepartment) throw new ForbiddenException('No permission'); }
    const vs = await this.findValidStatus(dto.status);
    if (!vs) throw new BadRequestException(`Invalid status: ${dto.status}`);
    const dc = await this.checkTaskDependencies(task.employee_onboarding_id, task.onboarding_program_task_id);
    if (dto.status === 'IN_PROGRESS' && !dc.canStart) throw new BadRequestException(`Cannot start. Blocked: ${dc.startBlockedBy.join(', ')}`);
    if (dto.status === 'COMPLETED' && !dc.canComplete) throw new BadRequestException(`Cannot complete. Blocked: ${dc.completionBlockedBy.join(', ')}`);
    const employee = task.employee_onboarding?.employees_employee_onboarding_employee_idToemployees;
    if (!employee) throw new BadRequestException('Employee not found');
    const ec = await this.findEmailConflict(dto.email, employee.id);
    if (ec) throw new ConflictException(`Email "${dto.email}" assigned`);
    const actorEmpId = await this.resolveActorEmployeeId(actor?.userId);
    const now = new Date();
    const isDone = dto.status === 'COMPLETED';
    const pct = isDone ? 100 : Math.min(Math.max(dto.completion_percentage, 0), 99);
    const oldEmail = employee.email;
    const oldStatus = task.status;
    const empName = employee.full_name || 'Employee';
    const taskName = task.onboarding_program_tasks?.onboarding_task_types?.name || 'IT Task';
    return this.prisma.$transaction(async (tx) => {
      await tx.employees.update({ where: { id: employee.id }, data: { email: dto.email.toLowerCase().trim(), updated_at: now } });
      const updated = await tx.employee_onboarding_tasks.update({ where: { id: taskId }, data: { status: dto.status, completion_percentage: pct, completion_remarks: dto.remarks || `Email: ${dto.email}`, ...(dto.status === 'IN_PROGRESS' && !task.actual_start_date ? { actual_start_date: now } : {}), ...(isDone ? { completed_date: now, completed_by: actorEmpId, is_blocked: false } : {}), updated_at: now } });
      await this.recalculateDependentsInTx(tx, task.employee_onboarding_id, task.onboarding_program_task_id, now, empName);
      if (isDone) await this.checkAndCompleteOnboardingInTx(tx, task.employee_onboarding_id, now, task.employee_onboarding?.coordinator_employee_id ?? undefined, empName);
      if (task.employee_onboarding?.coordinator_employee_id) {
        const cu = await tx.users.findFirst({ where: { employee_id: task.employee_onboarding.coordinator_employee_id, is_active: true }, select: { id: true } });
        if (cu) await tx.notifications.create({ data: { recipient_id: cu.id, recipient_type: 'USER', title: `IT Task ${isDone ? 'Completed' : 'Updated'}: ${taskName}`, message: `Email "${dto.email}" for ${empName}. ${dto.status.replace(/_/g, ' ')} (${pct}%)`, type: isDone ? 'SUCCESS' : 'INFO', link: '/dashboard/notification-center', entity_type: 'EMPLOYEE_ONBOARDING', entity_id: task.employee_onboarding_id } });
      }
      await tx.audit_logs.create({ data: { user_id: actor?.userId, username: actor?.username, action: 'IT_CREATE_EMAIL_AND_UPDATE_TASK', entity_type: 'EMPLOYEE_ONBOARDING_TASK', entity_id: taskId, old_values: { email: oldEmail, status: oldStatus }, new_values: { email: dto.email, status: dto.status, completion_percentage: pct, employee_id: employee.id, employee_name: empName } } });
      return { success: true, task: updated, employee: { id: employee.id, full_name: empName, email: dto.email, previous_email: oldEmail }, message: `Email created for ${empName}` };
    });
  }

  async resendActivationEmail(userId: string, actor?: { userId?: string; username?: string; ipAddress?: string; userAgent?: string }) {
    return this.activationTokenService.resendActivationEmail(userId, actor);
  }

  async getActivationStatus(userId: string) {
    return this.activationTokenService.getActivationStatus(userId);
  }

  async getITDepartmentTasks(userId: string) {
    const ua = await this.isUserAdminOrIT(userId);
    if (!ua.hasAdminAccess) return { tasks: [], hasAccess: false, message: 'No access' };
    const itIds = await this.getITDepartmentNodeIds();
    if (itIds.length === 0) return { tasks: [], hasAccess: true, message: 'No IT nodes found' };
    const tasks = await this.prisma.employee_onboarding_tasks.findMany({
      where: { employee_onboarding: { status: { in: ['IN_PROGRESS', 'DRAFT'] } }, OR: [{ owner_node_id: { in: itIds } }, { onboarding_program_tasks: { onboarding_task_types: { owner_node_id: { in: itIds } } } }] },
      include: { employee_onboarding: { include: { employees_employee_onboarding_employee_idToemployees: { select: { id: true, full_name: true, employee_code: true, email: true, profile_image_url: true } }, onboarding_programs: { select: { id: true, name: true, code: true } } } }, onboarding_program_tasks: { include: { onboarding_task_types: { include: { organization_nodes: { select: { id: true, name: true, code: true } }, task_priorities: { select: { id: true, name: true, code: true, color: true } } } } } }, organization_nodes: { select: { id: true, name: true, code: true } }, employees_employee_onboarding_tasks_assigned_employee_idToemployees: { select: { id: true, full_name: true } } },
      orderBy: [{ status: 'asc' }, { due_date: 'asc' }],
    });
    const enriched: any[] = [];
    for (const t of tasks) {
      const dc = await this.checkTaskDependencies(t.employee_onboarding_id, t.onboarding_program_task_id);
      if (t.is_blocked !== dc.isBlocked) await this.prisma.employee_onboarding_tasks.update({ where: { id: t.id }, data: { is_blocked: dc.isBlocked, updated_at: new Date() } });
      const emp = t.employee_onboarding?.employees_employee_onboarding_employee_idToemployees;
      const eu = emp?.id ? await this.findUserByEmployeeId(emp.id) : null;
      enriched.push({ ...t, is_blocked: dc.isBlocked, dependencyCheck: dc, existingUser: eu ? { id: eu.id, username: eu.username, accountStatus: eu.account_status, hasAccount: true } : { hasAccount: false } });
    }
    return { tasks: enriched, hasAccess: true, totalCount: enriched.length, itNodeIds: itIds };
  }

  async getMyOnboardingTasks(userId: string) {
    const eid = await this.resolveActorEmployeeId(userId);
    if (!eid) return [];
    const rc = await this.getUserRoleCode(userId);
    const isSA = this.isExactAdminRole(rc);
    const emp = await this.prisma.employees.findUnique({ where: { id: eid }, select: { organization_node_id: true } });
    const nr = await this.prisma.organization_node_roles.findMany({ where: { employee_id: eid, is_active: true }, select: { organization_node_id: true } });
    const nids = [...new Set([...(emp?.organization_node_id ? [emp.organization_node_id] : []), ...nr.map((r) => r.organization_node_id)])];
    if (isSA) { const itIds = await this.getITDepartmentNodeIds(); for (const id of itIds) if (!nids.includes(id)) nids.push(id); }
    return this.prisma.employee_onboarding_tasks.findMany({
      where: { employee_onboarding: { status: { in: ['IN_PROGRESS', 'DRAFT'] } }, OR: [{ assigned_employee_id: eid }, { owner_node_id: { in: nids } }] },
      include: { employee_onboarding: { include: { employees_employee_onboarding_employee_idToemployees: { select: { id: true, full_name: true, employee_code: true, profile_image_url: true } }, onboarding_programs: { select: { id: true, name: true, code: true } } } }, onboarding_program_tasks: { include: { onboarding_task_types: { include: { organization_nodes: { select: { id: true, name: true, code: true } }, task_priorities: { select: { id: true, name: true, code: true, color: true } } } } } }, organization_nodes: { select: { id: true, name: true, code: true } }, employees_employee_onboarding_tasks_assigned_employee_idToemployees: { select: { id: true, full_name: true } } },
      orderBy: [{ status: 'asc' }, { is_blocked: 'asc' }, { due_date: 'asc' }],
    });
  }

  async debugMyTasks(userId: string) {
    const eid = await this.resolveActorEmployeeId(userId);
    if (!eid) return { error: 'No employee', userId };
    const emp = await this.prisma.employees.findUnique({ where: { id: eid }, select: { id: true, full_name: true, organization_node_id: true, organization_nodes: { select: { id: true, name: true, code: true } } } });
    const aa = await this.isUserAdminOrIT(userId);
    return { user_id: userId, employee: emp, admin_access: aa };
  }

  async getInvitedUsers() {
    const users = await this.prisma.users.findMany({
      where: { account_status: 'INVITED', is_active: true },
      select: {
        id: true, username: true,
        employees: { select: { full_name: true, email: true } },
        user_activation_tokens: { orderBy: { created_at: 'desc' }, take: 1, select: { created_at: true, expires_at: true, used_at: true, revoked_at: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    return users.map((u) => {
      const lastToken = u.user_activation_tokens?.[0];
      const tokenExpired = lastToken ? (lastToken.expires_at < new Date() && !lastToken.used_at) : true;
      return {
        id: u.id, username: u.username,
        email: u.employees?.email || null,
        employeeName: u.employees?.full_name || null,
        lastActivationSentAt: lastToken?.created_at?.toISOString() || null,
        tokenExpired,
      };
    });
  }

  async assignOnboarding(dto: AssignOnboardingDto, actor?: { userId?: string; username?: string }) {
    const employee = await this.prisma.employees.findUnique({ where: { id: dto.employee_id }, select: { id: true, full_name: true, employee_code: true, hire_date: true, organization_node_id: true, is_active: true } });
    if (!employee) throw new NotFoundException('Employee not found');
    if (!employee.is_active) throw new BadRequestException('Employee not active');
    const existing = await this.prisma.employee_onboarding.findFirst({ where: { employee_id: dto.employee_id, status: { notIn: ['COMPLETED', 'CANCELLED'] } } });
    if (existing) throw new ConflictException('Active onboarding exists');
    const program = await this.prisma.onboarding_programs.findUnique({
      where: { id: dto.onboarding_program_id },
      include: {
        onboarding_program_tasks: {
          include: {
            onboarding_task_types: { include: { organization_nodes: { select: { id: true, name: true } }, task_priorities: { select: { id: true, name: true, code: true, color: true } } } },
            onboarding_program_task_dependencies_onboarding_program_task_dependencies_onboarding_program_task_idToonboarding_program_tasks: { select: { depends_on_program_task_id: true, dependency_type: true } },
          },
          orderBy: { sequence_no: 'asc' },
        },
        onboarding_program_document_requirements: { include: { document_types: true } },
      },
    });
    if (!program) throw new NotFoundException('Program not found');
    if (!program.is_active) throw new BadRequestException('Program inactive');
    const createdBy = await this.resolveActorEmployeeId(actor?.userId);
    const startDate = dto.start_date ? new Date(dto.start_date) : new Date(employee.hire_date);
    const target = this.addDays(startDate, program.duration_days);
    const coordId = dto.coordinator_employee_id || program.onboarding_coordinator_employee_id || createdBy;

    return this.prisma.$transaction(async (tx) => {
      const onb = await tx.employee_onboarding.create({ data: { employee_id: dto.employee_id, onboarding_program_id: dto.onboarding_program_id, status: 'IN_PROGRESS', start_date: startDate, target_completion_date: target, coordinator_employee_id: coordId, created_by: createdBy } });

      // Create tasks
      for (const pt of program.onboarding_program_tasks) {
        const da = pt.due_after_days || program.duration_days;
        const dd = this.addDays(startDate, da);
        const tt = pt.onboarding_task_types;
        const deps = pt.onboarding_program_task_dependencies_onboarding_program_task_dependencies_onboarding_program_task_idToonboarding_program_tasks || [];
        let isBlocked = false;
        const blockers: string[] = [];
        for (const dep of deps) { const dt = dep.dependency_type || 'FS'; if (dt === 'FS' || dt === 'SS') { isBlocked = true; const pred = program.onboarding_program_tasks.find((t) => t.id === dep.depends_on_program_task_id); blockers.push(pred?.onboarding_task_types?.name || 'another task'); } }
        const ownerNodeId = tt?.owner_node_id || employee.organization_node_id;
        await tx.employee_onboarding_tasks.create({ data: { employee_onboarding_id: onb.id, onboarding_program_task_id: pt.id, owner_node_id: ownerNodeId, status: 'NOT_STARTED', is_blocked: isBlocked, planned_start_date: this.addDays(startDate, Math.max(0, da - (tt?.default_due_days || 1))), due_date: dd, completion_percentage: 0 } });
        if (ownerNodeId) {
          const tn = tt?.name || 'Task';
          let msg = `New task "${tn}" assigned for ${employee.full_name}.`;
          if (isBlocked) msg += ` BLOCKED — depends on: ${blockers.join(', ')}.`;
          const ne = await tx.organization_node_roles.findMany({ where: { organization_node_id: ownerNodeId, is_active: true }, select: { employee_id: true } });
          const de = await tx.employees.findMany({ where: { organization_node_id: ownerNodeId, is_active: true }, select: { id: true } });
          const ids = [...new Set([...ne.map((r: any) => r.employee_id), ...de.map((e: any) => e.id)])];
          for (const eid of ids) { const u = await tx.users.findFirst({ where: { employee_id: eid, is_active: true }, select: { id: true } }); if (u) await tx.notifications.create({ data: { recipient_id: u.id, recipient_type: 'USER', title: `New Task: ${tn}`, message: msg, type: isBlocked ? 'WARNING' : 'ACTION', link: '/dashboard/notification-center', entity_type: 'EMPLOYEE_ONBOARDING', entity_id: onb.id } }); }
        }
      }

      // Create documents
      for (const dr of program.onboarding_program_document_requirements) {
        await tx.employee_onboarding_documents.create({ data: { employee_onboarding_id: onb.id, onboarding_program_document_requirement_id: dr.id, status: 'PENDING' } });
      }

      // Create employee onboarding reviews from program review links
      const programReviewLinks = await tx.onboarding_program_review_links.findMany({
        where: { onboarding_program_id: dto.onboarding_program_id },
        include: {
          review_templates: {
            select: { id: true, name: true, trigger_after_days: true, trigger_type: true, is_mandatory: true, is_active: true },
          },
        },
      });

      for (const link of programReviewLinks) {
        const template = link.review_templates;
        if (!template || !template.is_active) continue;

        const reviewDueDate = this.addDays(startDate, template.trigger_after_days || 30);

        const existingReview = await tx.employee_onboarding_reviews.findFirst({
          where: { employee_onboarding_id: onb.id, review_template_id: template.id },
        });

        if (!existingReview) {
          await tx.employee_onboarding_reviews.create({
            data: {
              employee_onboarding_id: onb.id,
              review_template_id: template.id,
              due_date: reviewDueDate,
              status: 'NOT_STARTED',
            },
          });
          this.logger.log(`Created review "${template.name}" for onboarding ${onb.id}, due: ${reviewDueDate.toISOString()}`);
        }
      }

      // Fallback: Also check review_template_questions with responding_program_task_id
      const programTaskIds = program.onboarding_program_tasks.map((pt: any) => pt.id);
      if (programTaskIds.length > 0) {
        const linkedQuestions = await tx.review_template_questions.findMany({
          where: { responding_program_task_id: { in: programTaskIds } },
          select: { review_template_id: true },
        });

        const linkedTemplateIds = [...new Set(linkedQuestions.map((q: any) => q.review_template_id))];

        for (const templateId of linkedTemplateIds) {
          const existingReview = await tx.employee_onboarding_reviews.findFirst({
            where: { employee_onboarding_id: onb.id, review_template_id: templateId },
          });

          if (!existingReview) {
            const template = await tx.review_templates.findUnique({
              where: { id: templateId },
              select: { trigger_after_days: true, is_active: true, name: true },
            });

            if (template && template.is_active) {
              const reviewDueDate = this.addDays(startDate, template.trigger_after_days || 30);

              await tx.employee_onboarding_reviews.create({
                data: {
                  employee_onboarding_id: onb.id,
                  review_template_id: templateId,
                  due_date: reviewDueDate,
                  status: 'NOT_STARTED',
                },
              });
              this.logger.log(`Created review "${template.name}" (fallback) for onboarding ${onb.id}, due: ${reviewDueDate.toISOString()}`);
            }
          }
        }
      }

      // Audit log
      await tx.audit_logs.create({ data: { user_id: actor?.userId, username: actor?.username, action: 'ASSIGN_ONBOARDING', entity_type: 'EMPLOYEE_ONBOARDING', entity_id: onb.id, new_values: { employee_name: employee.full_name, program_name: program.name, tasks: program.onboarding_program_tasks.length } } });

      return tx.employee_onboarding.findUnique({
        where: { id: onb.id },
        include: {
          employees_employee_onboarding_employee_idToemployees: { select: { id: true, full_name: true, employee_code: true, email: true, hire_date: true } },
          onboarding_programs: { select: { id: true, code: true, name: true, duration_days: true, version_no: true } },
          employee_onboarding_tasks: { include: { onboarding_program_tasks: { include: { onboarding_task_types: true } } } },
          employee_onboarding_reviews: { include: { review_templates: { select: { id: true, name: true, trigger_after_days: true } } } },
        },
      });
    });
  }

  async findAllOnboardings(filters?: { status?: string; search?: string }) {
    const where: any = {};
    if (filters?.status && filters.status !== 'ALL') where.status = filters.status;
    if (filters?.search) { const me = await this.prisma.employees.findMany({ where: { OR: [{ full_name: { contains: filters.search, mode: 'insensitive' } }, { employee_code: { contains: filters.search, mode: 'insensitive' } }] }, select: { id: true } }); where.employee_id = { in: me.map((e) => e.id) }; }
    const obs = await this.prisma.employee_onboarding.findMany({ where, include: { employees_employee_onboarding_employee_idToemployees: { select: { id: true, full_name: true, employee_code: true, email: true, hire_date: true, profile_image_url: true } }, onboarding_programs: { select: { id: true, code: true, name: true, duration_days: true, version_no: true } }, employees_employee_onboarding_coordinator_employee_idToemployees: { select: { id: true, full_name: true, employee_code: true } }, employee_onboarding_tasks: { select: { id: true, status: true, completion_percentage: true, is_blocked: true } }, employee_onboarding_documents: { select: { id: true, status: true } }, employee_onboarding_reviews: { select: { id: true, status: true } } }, orderBy: { created_at: 'desc' } });
    return obs.map((ob) => { const ts = ob.employee_onboarding_tasks || []; const done = ts.filter((t) => t.status === 'COMPLETED').length; const pct = ts.length > 0 ? Math.round(ts.reduce((s, t) => s + Number(t.completion_percentage || 0), 0) / ts.length) : 0; return { ...ob, progress: { overall_percentage: pct, tasks: { total: ts.length, completed: done, blocked: ts.filter((t) => t.is_blocked).length, in_progress: ts.filter((t) => t.status === 'IN_PROGRESS').length }, documents: { total: ob.employee_onboarding_documents?.length || 0, completed: (ob.employee_onboarding_documents || []).filter((d) => ['VERIFIED', 'APPROVED', 'SUBMITTED'].includes(d.status)).length }, reviews: { total: ob.employee_onboarding_reviews?.length || 0, completed: (ob.employee_onboarding_reviews || []).filter((r) => r.status === 'COMPLETED').length } } }; });
  }

  async findOneOnboarding(id: string) {
    const ob = await this.prisma.employee_onboarding.findUnique({ where: { id }, include: { employees_employee_onboarding_employee_idToemployees: { select: { id: true, full_name: true, employee_code: true, email: true, hire_date: true, profile_image_url: true, phone_number: true, positions: { select: { title: true } }, organization_nodes: { select: { name: true } } } }, onboarding_programs: { select: { id: true, code: true, name: true, duration_days: true, version_no: true } }, employees_employee_onboarding_coordinator_employee_idToemployees: { select: { id: true, full_name: true, employee_code: true } }, employee_onboarding_tasks: { include: { onboarding_program_tasks: { include: { onboarding_task_types: { include: { organization_nodes: { select: { id: true, name: true } }, task_priorities: { select: { id: true, name: true, color: true } } } } } }, organization_nodes: { select: { id: true, name: true } }, employees_employee_onboarding_tasks_assigned_employee_idToemployees: { select: { id: true, full_name: true } } }, orderBy: { planned_start_date: 'asc' } }, employee_onboarding_documents: { include: { onboarding_program_document_requirements: { include: { document_types: true } }, employee_documents: true } }, employee_onboarding_reviews: { include: { review_templates: { include: { review_template_questions: { orderBy: { sequence_no: 'asc' } } } } } } } });
    if (!ob) throw new NotFoundException('Onboarding not found');
    const ts = ob.employee_onboarding_tasks || [];
    return { ...ob, overall_progress: ts.length > 0 ? Math.round(ts.reduce((s, t) => s + Number(t.completion_percentage || 0), 0) / ts.length) : 0 };
  }

  async getAvailablePrograms() {
    return this.prisma.onboarding_programs.findMany({ where: { is_active: true }, select: { id: true, code: true, name: true, version_no: true, duration_days: true, description: true, onboarding_program_tasks: { select: { id: true } }, onboarding_program_document_requirements: { select: { id: true } } }, orderBy: [{ code: 'asc' }, { version_no: 'desc' }] });
  }

  async checkOverdueTasks() {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const ot = await this.prisma.employee_onboarding_tasks.findMany({ where: { due_date: { lt: now }, status: { notIn: ['COMPLETED', 'SKIPPED'] }, employee_onboarding: { status: { in: ['IN_PROGRESS', 'DRAFT'] } } }, include: { employee_onboarding: { select: { id: true, employees_employee_onboarding_employee_idToemployees: { select: { full_name: true, employee_code: true } } } }, onboarding_program_tasks: { include: { onboarding_task_types: { select: { name: true } } } } } });
    return { overdue_count: ot.length, tasks: ot.map((t) => ({ id: t.id, task_name: t.onboarding_program_tasks?.onboarding_task_types?.name || 'Task', employee_name: t.employee_onboarding?.employees_employee_onboarding_employee_idToemployees?.full_name || '—', status: t.status, due_date: t.due_date, days_overdue: Math.floor((now.getTime() - new Date(t.due_date!).getTime()) / 86400000) })) };
  }
}