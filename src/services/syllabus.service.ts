/* import { Service } from 'typedi';
// import { Workbook } from 'exceljs';
// import { getAuth, GetUsersResult, UserRecord } from 'firebase-admin/auth';
import logger from '@utils/logger.utils';

export interface CellData {
  row: number;
  column: number;
  value: string | number | boolean | null;
}

@Service()
export default class SyllabusService {
  // private readonly auth = getAuth();
  constructor() {}

  async getAllSyllabus(): Promise<GetUsersResult> {
    try {
      logger.info('Fetching syllabus ');
      const users = await getAuth().getUsers([{ uid: 'hwIsTdv2vgYDpW5Alsi6MnTEt483' }]);

      if (users) {
        logger.info('Successfully fetched syllabus data');
      }

      return users;
    } catch (error) {
      logger.error('Error occurred while fetching all syllabi.');
      throw error;
    }
  }

  async createUser(): Promise<UserRecord> {
    try {
      const newUser = await getAuth().createUser({
        email: 'user@example.com',
        emailVerified: false,
        phoneNumber: '+11234567890',
        password: 'secretPassword',
        displayName: 'John Doe',
        photoURL: 'http://www.example.com/12345678/photo.png',
        disabled: false,
      });

      if (newUser) {
        logger.info('Successfully created user with email %s', newUser.email);
      }

      return newUser;
    } catch (error) {
      logger.error('Error creating user');
      throw error;
    }
  }

  // async parseExcelBuffer(buffer: Buffer): Promise<CellData[][]> {
  //   logger.info('Parsing uploaded Excel file');

  //   const workbook = new Workbook();
  //   // eslint-disable-next-line @typescript-eslint/no-explicit-any
  //   await workbook.xlsx.load(buffer as Buffer);

  //   const worksheet = workbook.worksheets[0];

  //   if (!worksheet) {
  //     throw new Error('The uploaded file contains no worksheets.');
  //   }

  //   const MAX_ROWS = 5;
  //   const MAX_COLS = 5;
  //   const result: CellData[][] = [];

  //   for (let rowIndex = 1; rowIndex <= MAX_ROWS; rowIndex++) {
  //     const row = worksheet.getRow(rowIndex);
  //     const rowData: CellData[] = [];

  //     for (let colIndex = 1; colIndex <= MAX_COLS; colIndex++) {
  //       const cell = row.getCell(colIndex);
  //       let value: string | number | boolean | null = null;

  //       if (cell.value !== null && cell.value !== undefined) {
  //         if (typeof cell.value === 'object' && 'result' in cell.value) {
  //           value = cell.value.result as string | number | boolean | null;
  //         } else if (typeof cell.value === 'object' && 'richText' in cell.value) {
  //           value = (cell.value.richText as { text: string }[]).map((rt) => rt.text).join('');
  //         } else if (cell.value instanceof Date) {
  //           value = cell.value.toISOString();
  //         } else {
  //           value = cell.value as string | number | boolean;
  //         }
  //       }

  //       rowData.push({
  //         row: rowIndex,
  //         column: colIndex,
  //         value,
  //       });
  //     }

  //     result.push(rowData);
  //   }

  //   logger.info('Successfully parsed %d rows from Excel file', result.length);
  //   return result;
  // }
}
 */
