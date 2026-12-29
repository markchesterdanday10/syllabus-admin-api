import config from 'config';
import { MongoClient } from 'mongodb';
import { Service } from 'typedi';
import logger from '@utils/logger.utils';

@Service()
export class MongoDBClient {
  private _client: MongoClient | null = null;

  constructor(private readonly uri: string = config.get('mongodb.uri')) {
    // placeholder
  }

  async connect(): Promise<MongoClient> {
    this._client = new MongoClient(this.uri);

    logger.info('MongoDB connected');
    return this._client;
  }

  async close(): Promise<void> {
    if (this._client) {
      await this._client.close();
      this._client = null;
      logger.info('MongoDB connection closed');
    }
  }

  async isConnected(): Promise<boolean> {
    if (!this._client) {
      return false;
    }

    let res;

    try {
      res = await this._client.db().admin().ping();
    } catch (_error) {
      logger.error(_error);
      return false;
    }

    return Object.prototype.hasOwnProperty.call(res, 'ok') && res.ok === 1;
  }
}
