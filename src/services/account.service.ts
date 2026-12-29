/* import { getAuth, UserRecord } from 'firebase-admin/auth';
import { Service } from 'typedi';
import logger from '~/utils/logger.utils';

@Service()
export default class AccountService {
  constructor() {}

  async createUser(): Promise<UserRecord> {
    try {
      const newUser = await getAuth().createUser({
        email: 'user@example.com',
        emailVerified: false,
        phoneNumber: '+11234567890',
        password: 'secretPassword',
        displayName: 'John Doe',
        photoURL: 'http://www.example.com/12345678/photo.png',
        disabled: false,
      });

      if (newUser) {
        logger.info('Successfully created user with email %s', newUser.email);
      }

      return newUser;
    } catch (error) {
      logger.error('Error creating user');
      throw error;
    }
  }

  async getAllAccounts(): Promise<UserRecord[]> {
    logger.info('Fetching user accounts');

    const userAccounts = await getAuth().listUsers();

    if (!userAccounts) {
      logger.info('No user accounts found');
      return [];
    }

    return userAccounts.users;
  }
}
 */
