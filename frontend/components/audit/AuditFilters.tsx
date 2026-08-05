'use client';

interface Props {
  search: string;
  action: string;

  onSearchChange: (value: string) => void;
  onActionChange: (value: string) => void;
}

export default function AuditFilters({
  search,
  action,
  onSearchChange,
  onActionChange,
}: Props) {
  return (
    <div className="flex gap-4 mb-6">

      <input
        className="border rounded px-3 py-2 w-80"
        placeholder="Search..."
        value={search}
        onChange={(e) =>
          onSearchChange(e.target.value)
        }
      />

      <select
        value={action}
        onChange={(e) =>
          onActionChange(e.target.value)
        }
        className="border rounded px-3 py-2"
      >
        <option value="">All Actions</option>

        <option value="CREATE_ROLE">
          Create Role
        </option>

        <option value="CREATE_PERMISSION">
          Create Permission
        </option>

        <option value="ASSIGN_ROLE">
          Assign Role
        </option>

        <option value="ASSIGN_PERMISSIONS">
          Assign Permissions
        </option>

        <option value="CREATE_EMPLOYEE">
          Create Employee
        </option>

        <option value="UPDATE_EMPLOYEE">
          Update Employee
        </option>
      </select>

    </div>
  );
}