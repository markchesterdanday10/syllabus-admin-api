import { isDuplicate } from './database.utils.ts';
import { conflict } from './errors.utils.ts';
import type { StoredUser, UniqueValues, User, UsersRepository } from './users.types.ts';

const MESSAGES: Record<keyof UniqueValues, string> = {
  email: 'This email is already in use.',
  employeeId: 'This employee ID is already in use.',
};

/** Runs `save`, or throws one 409 that names every value another account already uses. */
export async function saveUniqueUser<T>(
  users: UsersRepository,
  values: UniqueValues,
  save: () => Promise<T>,
  exceptId?: string,
): Promise<T> {
  await requireUnused(users, values, exceptId);
  try {
    return await save();
  } catch (error) {
    // Another request took a value after the check, and the unique index refused the second one.
    if (isDuplicate(error)) {
      await requireUnused(users, values, exceptId);
    }
    throw error;
  }
}

/**
 * A super admin is known only by their email, so taking it would make someone else one. This also
 * protects the email while that person has no account yet.
 */
export function requireNotSuperAdmin(email: string, superAdmins: string[]): void {
  if (superAdmins.includes(email)) {
    throw conflict('Another account already uses these details.', { email: MESSAGES.email });
  }
}

async function requireUnused(
  users: UsersRepository,
  values: UniqueValues,
  exceptId?: string,
): Promise<void> {
  const taken = await users.findTaken(values, exceptId);
  if (taken.length > 0) {
    throw conflict(
      'Another account already uses these details.',
      Object.fromEntries(taken.map((field) => [field, MESSAGES[field]])),
    );
  }
}

export function toUser({
  _id,
  employeeId,
  name,
  email,
  department,
  role,
  createdAt,
}: StoredUser): User {
  return {
    id: _id,
    employeeId,
    name,
    email,
    department,
    role,
    createdAt: createdAt.toISOString(),
  };
}
