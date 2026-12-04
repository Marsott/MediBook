import express from "express";
import { registerPatient } from "./routes/register.js";
import { loginPatient } from "./routes/login.js";
import { requirePatient } from "./middleware/requirePatient.js";
import { sessionCookieName, sessionCookieOptions } from "./config/sessionCookie.js";

export const app = express();


app.disable("x-powered-by");

app.use(express.json({ limit: "10kb" }));

app.post("/api/auth/register", registerPatient);
app.post("/api/auth/login", loginPatient);
app.post("/api/auth/logout", (request, response) => {
  if (!request.is("application/json")) {
    return response.status(415).end();
  }

  response.set("Cache-Control", "no-store");
  response.clearCookie(sessionCookieName, sessionCookieOptions);
  return response.status(204).end();
});

app.get("/api/auth/me", requirePatient, (request, response) => {
  response.status(200).json({ patientId: request.patientId });
});

app.get("/api/health", (_request, response) => {
  response.status(200).json({
    status: "ok",
    message: "MediBook API is running"
  });
});

app.use((_request, response) => {
  response.status(404).json({
    error: "Route not found"
  });
});

