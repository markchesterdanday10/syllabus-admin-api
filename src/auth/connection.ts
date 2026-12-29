import { Db, MongoClient, MongoClientOptions, ServerApiVersion } from 'mongodb';

export default class MongoDB {
  private _uri: string = `mongodb+srv://${process.env.USER}:${process.env.DB_PASSWORD}@${process.env.CLUSTER_ADDRESS}/?retryWrites=true&w=majority&appName=${process.env.CLUSTER_NAME}`;

  private _clientOptions: MongoClientOptions = {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
  };

  private _client: MongoClient = new MongoClient(this._uri, this._clientOptions);

  get client(): Db {
    return this._client.db(process.env.DB_NAME);
  }
}
