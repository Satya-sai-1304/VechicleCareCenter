import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from "@/components/ui/card";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import Navbar from "@/components/Navbar";
import { toast } from "sonner";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState(1); // 1: Email, 2: OTP & New Password
  const [isLoading, setIsLoading] = useState(false);
  const { requestOTP, verifyOTPAndResetPassword } = useAuth();
  const navigate = useNavigate();

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your email address");
      return;
    }

    setIsLoading(true);
    const result = await requestOTP(email);
    setIsLoading(false);

    if (result.success) {
      toast.success("OTP sent to your email!");
      setStep(2);
    } else {
      toast.error(result.message || "Failed to send OTP");
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      toast.error("Please enter a valid 6-digit OTP");
      return;
    }
    if (!newPassword || !confirmPassword) {
      toast.error("Please fill in all password fields");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setIsLoading(true);
    const result = await verifyOTPAndResetPassword(email, otp, newPassword);
    setIsLoading(false);

    if (result.success) {
      toast.success("Password reset successfully! You can now login.");
      navigate("/login");
    } else {
      toast.error(result.message || "Failed to reset password");
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a]">
      <Navbar />
      <div className="flex items-center justify-center min-h-[calc(100vh-80px)] pt-20 px-4">
        <Card className="w-full max-w-md bg-[#1e293b] border-slate-700 shadow-xl">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-center text-orange-500">
              {step === 1 ? "Forgot Password" : "Reset Password"}
            </CardTitle>
            <CardDescription className="text-center text-slate-400">
              {step === 1 
                ? "Enter your email to receive a password reset OTP" 
                : "Enter the 6-digit OTP sent to your email and your new password"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {step === 1 ? (
              <form onSubmit={handleRequestOTP} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-slate-300">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                    required
                  />
                </div>
                <Button 
                  type="submit" 
                  className="w-full font-bold text-lg h-12 bg-orange-500 hover:bg-orange-600"
                  disabled={isLoading}
                >
                  {isLoading ? "Sending OTP..." : "Send OTP"}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-6">
                <div className="space-y-2 flex flex-col items-center">
                  <Label className="text-slate-300 self-start">Enter OTP</Label>
                  <InputOTP
                    maxLength={6}
                    value={otp}
                    onChange={(value) => setOtp(value)}
                    className="text-white"
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} className="bg-slate-800 border-slate-600 h-12 w-12" />
                      <InputOTPSlot index={1} className="bg-slate-800 border-slate-600 h-12 w-12" />
                      <InputOTPSlot index={2} className="bg-slate-800 border-slate-600 h-12 w-12" />
                      <InputOTPSlot index={3} className="bg-slate-800 border-slate-600 h-12 w-12" />
                      <InputOTPSlot index={4} className="bg-slate-800 border-slate-600 h-12 w-12" />
                      <InputOTPSlot index={5} className="bg-slate-800 border-slate-600 h-12 w-12" />
                    </InputOTPGroup>
                  </InputOTP>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="newPassword" className="text-slate-300">New Password</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-slate-300">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                    required
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full font-bold text-lg h-12 bg-orange-500 hover:bg-orange-600"
                  disabled={isLoading}
                >
                  {isLoading ? "Resetting..." : "Reset Password"}
                </Button>
                
                <button 
                  type="button" 
                  onClick={() => setStep(1)}
                  className="w-full text-slate-400 hover:text-white text-sm"
                >
                  Change Email
                </button>
              </form>
            )}
          </CardContent>
          <CardFooter className="justify-center">
            <p className="text-slate-400 text-sm">
              Remember your password?{" "}
              <Link to="/login" className="text-orange-500 hover:underline font-medium">
                Back to Login
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default ForgotPassword;
