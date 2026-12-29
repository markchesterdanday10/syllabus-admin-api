/* import { Request, Response } from 'express';
import Container from 'typedi';
import { ServiceRouter } from './service.router';
// import { asyncHandler } from '@utils/async.handler';
// import AccountService from '~/services/account.service';

export class AccountsRouter extends ServiceRouter {
  // private readonly accountService: AccountService;

  constructor(prefix: string) {
    super(prefix);
    this.accountService = Container.get(AccountService);

    // this.router.get('/get-accounts', asyncHandler(this.getUserAccounts.bind(this)));
  }

  private async getUserAccounts(_req: Request, res: Response): Promise<Response> {
    const userAccounts = await this.accountService.getAllAccounts();
    return res.status(200).json(userAccounts);
  }

    private getUserAccounts = asyncHandler(async (_req: Request, res: Response) => {
    try {
        const syllabi = await this.accountService.getAllAccounts();
        res.status(200).json(syllabi);
    } catch (error) {
        res.status(500).json({ error });
    }
  });
}
 */
