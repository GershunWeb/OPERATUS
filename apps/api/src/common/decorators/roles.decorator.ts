import { SetMetadata } from "@nestjs/common";

type Role = "OWNER" | "MANAGER" | "EMPLOYEE";

export const ROLES_KEY = "roles";
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
