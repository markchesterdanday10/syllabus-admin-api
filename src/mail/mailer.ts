import type { Logger } from 'pino';
import type { Config } from '../shared/config.types.ts';
import type { Mailer } from '../shared/mail.types.ts';

/**
 * Stands in until a mail service is chosen: in development the link appears in the terminal. In
 * production it must not, because anyone who can read the log could take over the account.
 */
export class LogMailer implements Mailer {
  readonly #logger: Logger;
  readonly #production: boolean;

  constructor(logger: Logger, { production }: Pick<Config, 'production'>) {
    this.#logger = logger;
    this.#production = production;
  }

  sendPasswordReset(_to: string, link: string): Promise<void> {
    if (this.#production) {
      this.#logger.error('A password reset was requested, but no mail service is set up');
    } else {
      this.#logger.info(`Password reset link: ${link}`);
    }
    return Promise.resolve();
  }
}
