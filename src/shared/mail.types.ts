export interface Mailer {
  sendPasswordReset: (to: string, link: string) => Promise<void>;
}
