import pino from 'pino';
import pretty from 'pino-pretty';
import config from 'config';
import fs from 'fs';
import path from 'path';

const instanceName: string = config.get('service.logger.instanceName');
const level: string = config.get('service.logger.level');

// const logsDir = path.resolve(__dirname, '../logs');

// if (!fs.existsSync(logsDir)) {
//   fs.mkdirSync(logsDir);
// }

const deployEnv = config.get('service.deployEnv');
const prettyFormattingEnabled: boolean = deployEnv === 'dev';

const stdoutStream = prettyFormattingEnabled
  ? pretty({
      colorize: true,
      translateTime: 'UTC:yyyy-mm-dd HH:MM:ss',
      ignore: 'hostname,pid',
      levelFirst: true,
    })
  : process.stdout;

const streams = [
  // { stream: fs.createWriteStream(`${logsDir}/logs.log`) },
  { stream: stdoutStream },
  // { level: 'error', stream: fs.createWriteStream(`${logsDir}/errors.log`) },
];

const logger = pino(
  {
    name: instanceName,
    level,
  },
  pino.multistream(streams)
);

export default logger;
