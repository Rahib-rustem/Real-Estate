import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    console.error('Unhandled exception:', exception);
    if (exception instanceof Error) {
      console.error('Exception stack:', exception.stack);
    }

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : exception instanceof Error
        ? exception.message
        : 'Internal server error';

    // Extract message and messageAz from the exception response
    let messageText: string;
    let messageAz: string | undefined;
    
    if (typeof message === 'string') {
      messageText = message;
    } else if (message && typeof message === 'object') {
      const messageObj = message as any;
      messageText = messageObj.message || messageObj.messageAz || JSON.stringify(message);
      messageAz = messageObj.messageAz;
    } else {
      messageText = JSON.stringify(message);
    }

    const responseBody: any = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: messageText,
      error: exception instanceof Error ? exception.name : 'Error',
    };

    // Include messageAz if it exists
    if (messageAz) {
      responseBody.messageAz = messageAz;
    }

    response.status(status).json(responseBody);
  }
}

