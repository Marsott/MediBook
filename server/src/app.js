import express from "express";
import { registerPatient } from "./routes/register.js";
import { loginPatient } from "./routes/login.js";

export const app = express();


app.disable("x-powered-by");

app.use(express.json({ limit: "10kb" }));

app.post("/api/auth/register", registerPatient);
app.post("/api/auth/login", loginPatient);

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

