import type { Logger } from 'pino';
import type { Config } from '../shared/config.types.ts';
import type { Mailer } from '../shared/mail.types.ts';

/**
 * Stands in until a mail service is chosen: in development the link appears in the terminal. In
 * production it must not, because anyone who can read the log could take over the account.
 */
export function logMailer(logger: Logger, { production }: Pick<Config, 'production'>): Mailer {
  return {
    sendPasswordReset: (_to, link) => {
      if (production) {
        logger.error('A password reset was requested, but no mail service is set up');
      } else {
        logger.info(`Password reset link: ${link}`);
      }
      return Promise.resolve();
    },
  };
}
