export {};

declare global {
  namespace Express {
    interface Request {
      /**
       * Authenticated customer metadata attached by the auth middleware.
       */
      customer?: { id: number; role: string; email?: string; full_name?: string };
    }
  }
}
