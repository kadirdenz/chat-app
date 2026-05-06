import { ClientTypeMiddleware } from './client-type.middleware.js';
import { Request, Response } from 'express';

describe('ClientTypeMiddleware', () => {
  let middleware: ClientTypeMiddleware;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: jest.Mock;

  beforeEach(() => {
    middleware = new ClientTypeMiddleware();
    mockReq = { headers: {} };
    mockRes = {};
    mockNext = jest.fn();
  });

  it('should set clientType to "web" when header is missing', () => {
    middleware.use(mockReq as Request, mockRes as Response, mockNext);

    expect((mockReq as any).clientType).toBe('web');
    expect(mockNext).toHaveBeenCalled();
  });

  it('should set clientType to "mobile" when header is "mobile"', () => {
    mockReq.headers = { 'x-client-type': 'mobile' };

    middleware.use(mockReq as Request, mockRes as Response, mockNext);

    expect((mockReq as any).clientType).toBe('mobile');
  });

  it('should set clientType to "desktop" when header is "desktop"', () => {
    mockReq.headers = { 'x-client-type': 'desktop' };

    middleware.use(mockReq as Request, mockRes as Response, mockNext);

    expect((mockReq as any).clientType).toBe('desktop');
  });

  it('should default to "web" when header has invalid value', () => {
    mockReq.headers = { 'x-client-type': 'tablet' };

    middleware.use(mockReq as Request, mockRes as Response, mockNext);

    expect((mockReq as any).clientType).toBe('web');
  });

  it('should call next()', () => {
    middleware.use(mockReq as Request, mockRes as Response, mockNext);

    expect(mockNext).toHaveBeenCalledTimes(1);
  });
});
