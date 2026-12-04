import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { sessionCookieName } from "../config/sessionCookie.js";

const cookiePrefix = `${sessionCookieName}=`;

export function requirePatient(request, response, next) {
  response.set("Cache-Control", "no-store");

  const cookie = (request.get("Cookie") ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(cookiePrefix));

  const token = cookie?.slice(cookiePrefix.length);
  let payload;

  try {
    payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });

    if (
      typeof payload.sub !== "string" ||
      !/^[1-9][0-9]*$/.test(payload.sub) ||
      !Number.isSafeInteger(payload.exp)
    ) {
      throw new Error("Invalid session claims");
    }
  } catch {
    return response.status(401).json({
      error: "Χρειάζεται να συνδεθείς.",
    });
  }

  request.patientId = payload.sub;
  next();
}