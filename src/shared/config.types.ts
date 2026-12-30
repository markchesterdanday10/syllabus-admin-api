export interface Config {
  production: boolean;
  host: string;
  port: number;
  /** How many proxies in front of the server may say who the client is. */
  trustedProxies: number;
  /** The frontend's address, for links in emails. */
  appUrl: string;
  databaseUri: string;
  logLevel: 'debug' | 'info' | 'warn' | 'error' | 'silent';
}
