import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import RegisterPage from "./pages/RegisterPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import PatientPage from "./pages/PatientPage.jsx";

const pages = {
  "/": App,
  "/register": RegisterPage,
  "/login": LoginPage,
  "/patient": PatientPage,

};

const Page = pages[window.location.pathname] ?? App;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
