import { lazy, Suspense } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import AppLayout from "./components/AppLayout";
import { isLoggedIn } from "./utils/helpers";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Resume = lazy(() => import("./pages/Resume"));
const Coding = lazy(() => import("./pages/Coding"));
const Interview = lazy(() => import("./pages/Interview"));
const Learning = lazy(() => import("./pages/Learning"));
const Company = lazy(() => import("./pages/Company"));
const Aptitude = lazy(() => import("./pages/Aptitude"));
const Orchestrator = lazy(() => import("./pages/Orchestrator"));
const CodingWorkspace = lazy(() => import("./pages/CodingWorkspace"));
const Profile = lazy(() => import("./pages/Profile"));

function ProtectedLayout() {
  return isLoggedIn()
    ? <AppLayout />
    : <Navigate to="/" replace />;
}

function PageLoading() {
  return (
    <div
      className="placement-page-loading"
      role="status"
    >
      <div
        className="spinner-border text-primary"
        aria-hidden="true"
      />

      <p>Loading your workspace...</p>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoading />}>

        <Routes>

          <Route path="/" element={<Login />} />

          <Route
            path="/register"
            element={<Register />}
          />

          <Route element={<ProtectedLayout />}>

            <Route
              path="/dashboard"
              element={<Dashboard />}
            />

            <Route path="/resume" element={<Resume />} />
            <Route path="/coding" element={<Coding />} />
            <Route path="/interview" element={<Interview />} />
            <Route path="/learning" element={<Learning />} />
            <Route path="/company" element={<Company />} />
            <Route path="/aptitude" element={<Aptitude />} />

            <Route
              path="/orchestrator"
              element={<Orchestrator />}
            />

            <Route
              path="/coding-workspace"
              element={<CodingWorkspace />}
            />

            <Route
              path="/profile"
              element={<Profile />}
            />

          </Route>

          <Route
            path="*"
            element={
              <Navigate
                to={isLoggedIn() ? "/dashboard" : "/"}
                replace
              />
            }
          />

        </Routes>

      </Suspense>
    </BrowserRouter>
  );
}

export default App;
