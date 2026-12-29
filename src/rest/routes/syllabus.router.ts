// import { NextFunction, Request, Response } from 'express';
// import Container from 'typedi';
// import { MulterError } from 'multer';
// import SyllabusService from '@services/syllabus.service';
import { ServiceRouter } from './service.router';
// import { asyncHandler } from '@utils/async.handler';
// import { uploadSyllabusMulter } from '@utils/multer.config';
// import logger from '@utils/logger.utils';

export class SyllabusRouter extends ServiceRouter {
  // private readonly syllabusService: SyllabusService;

  constructor(prefix: string) {
    super(prefix);
    // this.syllabusService = Container.get(SyllabusService);
    // this.initializeRoutes();
  }

  // private initializeRoutes(): void {
  //   this.router.post(
  //     '/upload-syllabus',
  //     uploadSyllabusMulter.single('file'),
  //     asyncHandler(async (req: Request, res: Response) => {
  //       if (!req.file) {
  //         res.status(400).json({
  //           success: false,
  //           message: 'No file uploaded. Please attach an .xlsx file.',
  //         });
  //         return;
  //       }

  //       try {
  //         const cellData = await this.syllabusService.parseExcelBuffer(req.file.buffer);

  //         res.status(200).json({
  //           success: true,
  //           message: 'File uploaded and parsed successfully.',
  //           data: cellData,
  //         });
  //       } catch (error) {
  //         logger.error({ error }, 'Failed to parse uploaded Excel file');
  //         res.status(422).json({
  //           success: false,
  //           message: 'Failed to process the uploaded file. Ensure it is a valid .xlsx file.',
  //         });
  //       }
  //     })
  //   );

  //   // Multer error handler -- must be after the upload route
  //   this.router.use(
  //     '/upload-syllabus',
  //     (err: Error, _req: Request, res: Response, _next: NextFunction) => {
  //       if (err instanceof MulterError) {
  //         logger.warn({ code: err.code, field: err.field }, 'Multer upload error');
  //         if (err.code === 'LIMIT_FILE_SIZE') {
  //           res.status(413).json({
  //             success: false,
  //             message: 'File is too large. Maximum size is 5 MB.',
  //           });
  //           return;
  //         }
  //         res.status(400).json({
  //           success: false,
  //           message: 'File upload error.',
  //         });
  //         return;
  //       }

  //       if (err.message === 'Invalid file type. Only .xlsx files are allowed.') {
  //         logger.warn('Rejected upload: invalid file type');
  //         res.status(415).json({
  //           success: false,
  //           message: err.message,
  //         });
  //         return;
  //       }

  //       _next(err);
  //     }
  //   );

  //   this.router.get(
  //     '/get-all-syllabus',
  //     asyncHandler(async (_req: Request, res: Response) => {
  //       try {
  //         const syllabi = await this.syllabusService.getAllSyllabus();
  //         res.status(200).json(syllabi);
  //       } catch (error) {
  //         res.status(500).json({ error });
  //       }
  //     })
  //   );

  //   this.router.post(
  //     '/create-user',
  //     asyncHandler(async (_req: Request, res: Response) => {
  //       try {
  //         const newUser = await this.syllabusService.createUser();
  //         res.status(200).json(newUser);
  //       } catch (error) {
  //         res.status(500).json({ error });
  //       }
  //     })
  //   );
  // }
}
