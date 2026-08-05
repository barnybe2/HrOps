import { getUser } from './auth';

export function hasPermission(
  permission: string,
) {
  const user = getUser();

  if (!user) {
    return false;
  }

  return (
    user.permissions?.includes(
      permission,
    ) || false
  );
}