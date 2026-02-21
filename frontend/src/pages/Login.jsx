import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import Navbar from "@/components/Navbar";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }

    const result = await login(email, password);
    if (result.success) {
      // Check if there was a redirected location
      const from = location.state?.from?.pathname;
      if (from) {
        navigate(from);
      } else {
        // Default role-based redirect
        if (result.role === 'admin') navigate('/dashboard/admin');
        else if (result.role === 'staff') navigate('/dashboard/staff');
        else if (result.role === 'merchant') navigate('/dashboard/merchant');
        else navigate('/dashboard/customer');
      }
    } else {
      setError(result.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a]">
      <Navbar />
      <div className="flex items-center justify-center min-h-[calc(100vh-80px)] pt-20 px-4">
        <Card className="w-full max-w-md bg-[#1e293b] border-slate-700 shadow-xl">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-center text-orange-500">Welcome Back</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-300">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-300">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                />
              </div>
              <div className="flex justify-end">
                <Link to="/forgot-password" name="forgot-password-link" className="text-sm text-orange-500 hover:underline">
                  Forgot password?
                </Link>
              </div>
              {error && <p className="text-red-500 text-sm font-medium">{error}</p>}
              <Button type="submit" className="w-full font-bold text-lg h-12 bg-orange-500 hover:bg-orange-600">
                Login
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-slate-700">
              <p className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Admin Access</p>
              <div className="bg-slate-800/50 p-3 rounded-lg text-xs text-slate-400 font-mono space-y-1">
                <p>Email: <span className="text-orange-400">admin@driveflow.com</span></p>
                <p>Password: <span className="text-orange-400">admin123</span></p>
              </div>
            </div>
          </CardContent>
          <CardFooter className="justify-center">
            <p className="text-slate-400 text-sm">
              Don't have an account?{" "}
              <Link to="/signup" className="text-orange-500 hover:underline font-medium">
                Sign up
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default Login;
