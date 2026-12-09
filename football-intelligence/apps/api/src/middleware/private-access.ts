import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export function requirePrivateAccess(request: Request, response: Response, next: NextFunction): void {
  const expected = process.env.APP_ACCESS_KEY;
  if (!expected || expected.length < 32 || expected.startsWith("replace-with-")) {
    response.status(503).json({ error: "PRIVATE_ACCESS_NOT_CONFIGURED" });
    return;
  }
  const supplied = request.header("x-app-access-key") ?? "";
  const suppliedBuffer = Buffer.from(supplied);
  const expectedBuffer = Buffer.from(expected);
  if (suppliedBuffer.length !== expectedBuffer.length || !timingSafeEqual(suppliedBuffer, expectedBuffer)) {
    response.status(401).json({ error: "UNAUTHORIZED" });
    return;
  }
  next();
}
