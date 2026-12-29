/* import config from 'config';
import { initializeApp, cert, type ServiceAccount } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { Database, DataSnapshot, getDatabase, Reference } from 'firebase-admin/database';
import logger from '@utils/logger.utils';
import serviceAccount from '~/service-account-keys/bulsu-acn-internship-project-firebase-adminsdk-fbsvc-59860ca009.json';

const firebaseServiceAccount = serviceAccount as ServiceAccount;

export const firebaseAdminApp = initializeApp({
  credential: cert(firebaseServiceAccount),
  databaseURL: config.get('firebase.databaseURL'),
});

export async function testFirebaseConnection(): Promise<boolean> {
  logger.info('Starting Firebase connection test.');

  try {
    const database: Database = getDatabase(firebaseAdminApp);
    const userRef: Reference = database.ref('users');
    const snapshot: DataSnapshot = await userRef.once('value');

    const connected: boolean = snapshot.exists() ? true : false;
    logger.info('🔥 Firebase connection test successful. Connected: %s');

    return connected === true;
  } catch {
    logger.error('⛔ Firebase connection test failed.');
    return false;
  }
}

export default firebaseAdminApp;
export { getAuth };
 */
