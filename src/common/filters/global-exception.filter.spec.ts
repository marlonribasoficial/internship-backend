import { ArgumentsHost, NotFoundException } from '@nestjs/common';
import mongoose from 'mongoose';
import { GlobalExceptionFilter } from './global-exception.filter';

describe('GlobalExceptionFilter', () => {
  const statusFor = (exception: unknown) => {
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    const host = {
      switchToHttp: () => ({ getResponse: () => response }),
    } as unknown as ArgumentsHost;

    new GlobalExceptionFilter().catch(exception, host);
    return (response.status.mock.calls as number[][])[0][0];
  };

  it('mantém o status de uma HttpException', () => {
    expect(statusFor(new NotFoundException())).toBe(404);
  });

  it('transforma chave duplicada do MongoDB em 409', () => {
    const error = new mongoose.mongo.MongoServerError({
      message: 'duplicate key',
      code: 11000,
    });
    expect(statusFor(error)).toBe(409);
  });

  it('transforma id malformado em 400', () => {
    const error = new mongoose.Error.CastError('ObjectId', 'abc', '_id');
    expect(statusFor(error)).toBe(400);
  });
});
