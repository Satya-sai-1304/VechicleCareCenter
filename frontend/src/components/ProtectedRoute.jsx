import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const ProtectedRoute = ({ children, allowedRoles, role }) => {
  const { user, loading, authLoading } = useAuth();
  const location = useLocation();
  const requiredRoles = allowedRoles || (role ? [role] : null);

  if (loading || authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0f172a]">
        <div className="flex flex-col items-center">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-slate-400 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  console.log("ProtectedRoute check:", {
    path: location.pathname,
    userRole: user?.role,
    requiredRoles
  });

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRoles && !requiredRoles.includes(user.role)) {
  return <Navigate to={`/dashboard/${user.role}`} replace />;
}

  return children;
};

export default ProtectedRoute;
