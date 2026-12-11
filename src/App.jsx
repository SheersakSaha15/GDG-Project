import { Navigate, Route, Routes } from "react-router-dom";
import BackgroundOrbs from "./components/BackgroundOrbs";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Spinner from "./components/Spinner";
import { useAuth } from "./context/authContext";
import AdminPage from "./pages/AdminPage";
import AdminSummaryPage from "./pages/AdminSummaryPage";
import ApplyPage from "./pages/ApplyPage";
import CertificateGeneratorPage from "./pages/CertificateGeneratorPage";
import LoginPage from "./pages/LoginPage";
import ReviewDetailPage from "./pages/ReviewDetailPage";
import ReviewListPage from "./pages/ReviewListPage";
import RubricsPage from "./pages/RubricsPage";
import UnauthorizedPage from "./pages/UnauthorizedPage";
import { getHomePathForRole } from "./services/users";
import "./App.css";

function LoginRoute() {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <main className="container auth-screen">
        <Spinner label="Loading session..." />
      </main>
    );
  }

  if (user) {
    return <Navigate to={getHomePathForRole(role)} replace />;
  }

  return <LoginPage />;
}

function HomeRedirect() {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <main className="container auth-screen">
        <Spinner label="Loading session..." />
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getHomePathForRole(role)} replace />;
}

function App() {
  return (
    <>
      <BackgroundOrbs />
      <Navbar />
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginRoute />} />

        <Route
          path="/apply"
          element={
            <ProtectedRoute allowedRoles={["applicant"]}>
              <ApplyPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/review"
          element={
            <ProtectedRoute allowedRoles={["reviewer", "admin"]}>
              <ReviewListPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/review/:id"
          element={
            <ProtectedRoute allowedRoles={["reviewer", "admin"]}>
              <ReviewDetailPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/rubrics"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <RubricsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/summary"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminSummaryPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/summary/:id"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <ReviewDetailPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/certificates"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <CertificateGeneratorPage />
            </ProtectedRoute>
          }
        />

        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
      <Footer />
    </>
  );
}

export default App;
