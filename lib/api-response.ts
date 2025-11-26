export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  statusCode: number;
}

export const successResponse = <T,>(data: T, message?: string): ApiResponse<T> => ({
  success: true,
  data,
  message,
  statusCode: 200,
});

export const errorResponse = (error: string, statusCode: number = 400): ApiResponse => ({
  success: false,
  error,
  statusCode,
});

export const createdResponse = <T,>(data: T, message?: string): ApiResponse<T> => ({
  success: true,
  data,
  message,
  statusCode: 201,
});
