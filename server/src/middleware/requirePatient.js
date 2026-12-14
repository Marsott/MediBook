import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import {
  doctorSessionAudience,
  doctorSessionCookieName,
  patientSessionAudience,
  sessionCookieName,
} from "../config/sessionCookie.js";

const patientSession = {
  role: "patient",
  cookieName: sessionCookieName,
  audience: patientSessionAudience,
  acceptLegacy: true,
};

const doctorSession = {
  role: "doctor",
  cookieName: doctorSessionCookieName,
  audience: doctorSessionAudience,
};

function readSessionId(request, { cookieName, audience, acceptLegacy = false }) {
  const prefix = `${cookieName}=`;
  const cookie = (request.get("Cookie") ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));

  if (!cookie) return null;

  try {
    const payload = jwt.verify(cookie.slice(prefix.length), env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    const matchesAudience =
      payload.aud === audience || (acceptLegacy && payload.aud === undefined);

    if (
      matchesAudience &&
      typeof payload.sub === "string" &&
      /^[1-9][0-9]*$/.test(payload.sub) &&
      Number.isSafeInteger(payload.exp)
    ) {
      return payload.sub;
    }
  } catch {
    return null;
  }

  return null;
}

function unauthorized(response) {
  return response.status(401).json({ error: "Χρειάζεται να συνδεθείς." });
}

function requireSession(session, idField) {
  return function checkSession(request, response, next) {
    response.set("Cache-Control", "no-store");

    const id = readSessionId(request, session);
    if (id === null) return unauthorized(response);

    request[idField] = id;
    next();
  };
}

export const requirePatient = requireSession(patientSession, "patientId");
export const requireDoctor = requireSession(doctorSession, "doctorId");

export function requireSignedIn(request, response, next) {
  response.set("Cache-Control", "no-store");

  const session = [doctorSession, patientSession].find(
    (candidate) => readSessionId(request, candidate) !== null,
  );

  if (!session) return unauthorized(response);

  request.accountRole = session.role;
  next();
}