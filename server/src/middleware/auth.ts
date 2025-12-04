// In its own "middleware" folder bc, this function is used
// across many routes.  (multipurpose)

import jwt from "jsonwebtoken";
import { ENV } from "../env.js";
import { Request, Response, NextFunction } from "express";

// requireAuth can take one, multiple, or 0 arguments
// ex. requireAuth()
// requireAuth("manager")
// requireAuth(["manager", "admin"])
export function requireAuth(roles?: string | string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] [AUTH] Checking authentication`);
    console.log(`  Path: ${req.path}`);
    console.log(`  Method: ${req.method}`);

    // Check cookie first, then Authorization header (for cross-origin on public suffix domains)
    let token = req.cookies?.[ENV.COOKIE_NAME];
    
    if (!token) {
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.slice(7);
        console.log(`  Token found in Authorization header`);
      }
    } else {
      console.log(`  Token found in cookies`);
    }

    if (!token) {
      console.log(`  No token found in cookies or Authorization header`);
      console.log(`  Cookie name expected: ${ENV.COOKIE_NAME}`);
      console.log(`  Cookies present:`, Object.keys(req.cookies || {}));
      return res.status(401).json({ error: "Not logged in" });
    }

    try {
      const decoded = jwt.verify(token, ENV.AUTH_SECRET) as any;
      console.log(`  Token verified successfully`);
      console.log(`  User ID: ${decoded.sub}`);
      console.log(`  User Role: ${decoded.role}`);
      console.log(`  User Email: ${decoded.email}`);

      (req as any).user = decoded; // "as any" bypasses TS error

      // turn roles into array
      const allowedRoles = Array.isArray(roles) ? roles : roles ? [roles] : [];

      // check if user role is in allowedRoles
      if (allowedRoles.length > 0) {
        console.log(`  Required roles: ${allowedRoles.join(", ")}`);

        if (!allowedRoles.includes(decoded.role)) {
          console.log(`  User role '${decoded.role}' not in allowed roles`);
          return res.status(403).json({ error: "Forbidden" });
        }

        console.log(`  User role authorized`);
      } else {
        console.log(`  No specific role required`);
      }

      next();
    } catch (error) {
      console.log(`  Token verification failed`);
      console.log(`  Error:`, error instanceof Error ? error.message : error);
      return res.status(401).json({ error: "Invalid token" });
    }
  };
}
