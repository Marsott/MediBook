import express from "express";
import { registerPatient } from "./routes/register.js";
import { loginDoctor, loginPatient } from "./routes/login.js";
import { requireDoctor, requirePatient, requireSignedIn } from "./middleware/requirePatient.js";
import {
  doctorSessionCookieName,
  sessionCookieName,
  sessionCookieOptions,
} from "./config/sessionCookie.js";
import { doctorRegistrationCatalogs, listAreas, listSpecialties } from "./routes/catalogs.js";
import { logoutDoctor, registerDoctor } from "./routes/doctorAuth.js";
import { getOfficeHours, putOfficeHours } from "./routes/doctorOfficeHours.js";
import { searchDoctors } from "./routes/doctors.js";
import {
  bookAppointment,
  cancelPatientAppointment,
  getDoctorAvailability,
  listPatientAppointments,
} from "./routes/appointments.js";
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
  response.clearCookie(doctorSessionCookieName, sessionCookieOptions);
  return response.status(204).end();
});

app.get("/api/doctor-auth/catalogs", doctorRegistrationCatalogs);
app.post("/api/doctor-auth/register", registerDoctor);
app.post("/api/doctor-auth/login", loginDoctor);
app.post("/api/doctor-auth/logout", logoutDoctor);
app.get("/api/doctor-auth/me", requireDoctor, (request, response) => {
  response.json({ doctorId: request.doctorId });
});

app.get("/api/doctor/office-hours", requireDoctor, getOfficeHours);
app.put("/api/doctor/office-hours", requireDoctor, putOfficeHours);

app.get("/api/specialties", requireSignedIn, listSpecialties);
app.get("/api/areas", requireSignedIn, listAreas);
app.get("/api/doctors", requireSignedIn, searchDoctors);
app.get("/api/doctors/:doctorId/availability", requireSignedIn, getDoctorAvailability);
app.get("/api/appointments", requirePatient, listPatientAppointments);
app.post("/api/appointments", requirePatient, bookAppointment);
app.patch("/api/appointments/:appointmentId/cancel", requirePatient, cancelPatientAppointment);

app.get("/api/auth/me", requirePatient, (request, response) => {
  response.status(200).json({ patientId: request.patientId });
});

app.get("/api/auth/session", requireSignedIn, (request, response) => {
  response.json({ role: request.accountRole });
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

