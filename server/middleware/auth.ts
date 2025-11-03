// In its own "middleware" folder bc, this function is used
// across many routes.  (multipurpose)

import jwt from "jsonwebtoken";
import { ENV } from "../src/env.js";
import {Request, Response, NextFunction} from "express";

// requireAuth can take one, multiple, or 0 arguments
// ex. requireAuth()
// requireAuth("manager")
// requireAuth(["manager", "admin"])
export function requireAuth(roles?: string | string[]) {
  return (req:Request, res:Response, next:NextFunction) => {
    const token = req.cookies?.[ENV.COOKIE_NAME];

    if (!token) return res.status(401).json({ error: "Not logged in" });

    try {
      const decoded = jwt.verify(token, ENV.AUTH_SECRET) as any;
      (req as any).user = decoded; // "as any" bypasses TS error
      
      // turn roles into array
      const allowedRoles = Array.isArray(roles) ? roles : roles ? [roles] : [];
      
      // check if user role is in allowedRoles
      if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
        return res.status(403).json({ error: "Forbidden" });
      }

      next();
    } catch {
      return res.status(401).json({ error: "Invalid token" });
    }
  };
}