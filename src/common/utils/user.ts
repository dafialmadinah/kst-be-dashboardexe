import type { GlobalRole, KstRole, UserStatus } from '@prisma/client';
import type { RoleMap } from './jwt';

interface UserLike {
  id: string;
  username: string;
  email?: string | null;
  name: string;
  pictureUri?: string | null;
  globalRole: GlobalRole;
  status?: UserStatus;
  createdAt?: Date;
  updatedAt?: Date;
  kstRoles?: Array<{
    kstId: string;
    role: KstRole;
  }>;
}

export function buildRoleMap(kstRoles: Array<{ kstId: string; role: KstRole }> = []): RoleMap {
  return kstRoles.reduce<RoleMap>((roles, item) => {
    roles[item.kstId] = roles[item.kstId] ?? [];
    roles[item.kstId].push(item.role);
    return roles;
  }, {});
}

export function sanitizeUser(user: UserLike) {
  return {
    id: user.id,
    username: user.username,
    email: user.email ?? null,
    name: user.name,
    pictureUri: user.pictureUri ?? null,
    globalRole: user.globalRole,
    ...(user.status ? { status: user.status } : {}),
    ...(user.createdAt ? { createdAt: user.createdAt } : {}),
    ...(user.updatedAt ? { updatedAt: user.updatedAt } : {}),
    roles: buildRoleMap(user.kstRoles),
  };
}
