import type { NextFunction, Request, Response } from "express";

export function requirePrivateAccess(request: Request, response: Response, next: NextFunction): void {
  const expected = process.env.APP_ACCESS_KEY;
  if (!expected) {
    response.status(503).json({ error: "PRIVATE_ACCESS_NOT_CONFIGURED" });
    return;
  }
  const supplied = request.header("x-app-access-key");
  if (!supplied || supplied.length !== expected.length ||
      !Buffer.from(supplied).equals(Buffer.from(expected))) {
    response.status(401).json({ error: "UNAUTHORIZED" });
    return;
  }
  next();
}
