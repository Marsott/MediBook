import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import RegisterPage from "./pages/RegisterPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import PatientPage from "./pages/PatientPage.jsx";
import DoctorRegisterPage from "./pages/DoctorRegisterPage.jsx";
import DoctorPage from "./pages/DoctorPage.jsx";
import DoctorResultsPage from "./pages/DoctorResultsPage.jsx";
import DoctorBookingPage from "./pages/DoctorBookingPage.jsx";

const pages = {
  "/": App,
  "/register": RegisterPage,
  "/login": LoginPage,
  "/patient": PatientPage,
  "/doctor/register": DoctorRegisterPage,"/doctor/login": () => <LoginPage isDoctor />,
  "/doctor": DoctorPage,
  "/doctors": DoctorResultsPage,
  "/doctor-booking": DoctorBookingPage,
};

const Page = pages[window.location.pathname] ?? App;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
