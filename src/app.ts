import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Application, NextFunction, Request, Response } from 'express';
import httpStatus from 'http-status';
import swaggerUi from 'swagger-ui-express';
import globalErrorHandler from './app/middlewares/globalErrorHandler';
import routes from './app/routes';
import { AppTemgen } from './temgen.config';

const app: Application = express();

app.use(cors());
app.use(cookieParser());
// app.use(fileUpload());
//parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/v1', routes);

// console log every thing on app.use

// app.use((req: Request, res: Response, next: NextFunction) => {
//   console.log(req.method, req.url);
//   next();
// });
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(AppTemgen.generateOpenAPIDocs()));
app.get('/api-docs-json', (req, res) => {
  res.json(AppTemgen.generateOpenAPIDocs());
});

//global error handler middlewares
app.use(globalErrorHandler);

//handle not found
app.use((req: Request, res: Response, next: NextFunction) => {
  res.status(httpStatus.NOT_FOUND).json({
    success: false,
    message: 'Not Found',
    errorMessages: [
      {
        path: req.originalUrl,
        message: 'API Not Found',
      },
    ],
  });
  next();
});

export default app;
