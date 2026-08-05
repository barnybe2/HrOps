// =========================
// ROLE TYPES
// =========================
export interface RoleRecord {
  id: string;
  name: string;
  code: string;
  description: string | null;
  is_system_role: boolean;
  is_active: boolean;
  created_at: string;
  user_count: number;
}

export interface RoleDetailRecord extends RoleRecord {
  permissions: {
    id: string;
    name: string;
    code: string;
    module_name: string;
  }[];
}

export interface ActorInfo {
  userId?: string;
  username?: string;
}
