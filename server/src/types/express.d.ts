export {};

declare global {
  namespace Express {
    interface Request {
      customer?: { id: number; role: string; email?: string; full_name?: string };
    }
  }
}
