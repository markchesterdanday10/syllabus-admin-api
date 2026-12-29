import { Express, Router } from 'express';
import cors from 'cors';
import config from 'config';
import session from 'express-session';
// import { SyllabusRouter } from '@routes/syllabus.router';
// import { AccountsRouter } from '@routes/accounts.router';

// const DEPLOY_ENV: string = config.get('service.deployEnv');
const DEPLOY_ENV: string = 'dev';
// const whitelistedOrigins: string[] = [
//   config.get('whitelistedOrigins') as string,
//   config.get('whitelistedOrigins') as string,
//   config.get('whitelistedOrigins') as string,
//   config.get('whitelistedOrigins') as string,
//   config.get('whitelistedOrigins') as string,
//   config.get('whitelistedOrigins') as string,
// ].filter(Boolean);

export default (app: Express): Router => {
  app.use(
    cors({
      credentials: true,
      origin: '*', // TODO: update this with whitelisted origins
    })
  );
  // app.use(bodyParser.urlencoded({ extended: false }));

  app.use(
    session({
      name: `syllabus-management-session-${DEPLOY_ENV}`,
      secret: ['secret', 'secret'],
      // secret: [config.get<string>('session.secret'), config.get<string>('session.newSecret')],
      resave: false,
      saveUninitialized: false,
    })
  );

  // app.use('/api', new SyllabusRouter('/syllabus').router);
  // app.use('/api', new AccountsRouter('/accounts').router);
  return app;
};
