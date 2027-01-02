import { isDuplicate } from '../../shared/database.utils.ts';
import { conflict } from '../../shared/errors.utils.ts';
import type { UniqueValues, UsersStore } from '../../shared/users.types.ts';

const MESSAGES: Record<keyof UniqueValues, string> = {
  email: 'This email is already in use.',
  employeeId: 'This employee ID is already in use.',
};

/** Keeps two accounts from sharing an email or employee ID. */
export class UniqueUsers {
  readonly #users: UsersStore;
  readonly #superAdmins: string[];

  constructor(users: UsersStore, superAdmins: string[]) {
    this.#users = users;
    this.#superAdmins = superAdmins;
  }

  /** Runs `save`, or throws one 409 that names every value another account already uses. */
  async save<T>(values: UniqueValues, save: () => Promise<T>, exceptId?: string): Promise<T> {
    await this.#requireUnused(values, exceptId);
    try {
      return await save();
    } catch (error) {
      // Another request took a value after the check, and the unique index refused the second one.
      if (isDuplicate(error)) {
        await this.#requireUnused(values, exceptId);
      }
      throw error;
    }
  }

  /**
   * A super admin is known only by their email, so taking it would make someone else one. This also
   * protects the email while that person has no account yet.
   */
  requireNotSuperAdmin(email: string): void {
    if (this.#superAdmins.includes(email)) {
      throw conflict('Another account already uses these details.', { email: MESSAGES.email });
    }
  }

  async #requireUnused(values: UniqueValues, exceptId?: string): Promise<void> {
    const taken = await this.#users.findTaken(values, exceptId);
    if (taken.length > 0) {
      throw conflict(
        'Another account already uses these details.',
        Object.fromEntries(taken.map((field) => [field, MESSAGES[field]])),
      );
    }
  }
}
