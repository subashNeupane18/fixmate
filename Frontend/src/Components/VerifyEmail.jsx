import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

const VerifyEmail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const prefilledEmail = location.state?.email || "";

  const [email, setEmail] = useState(prefilledEmail);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => setResendCooldown((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!email.trim()) {
      setError("Email is required");
      return;
    }
    if (!otp.trim()) {
      setError("OTP is required");
      return;
    }
    setLoading(true);
    try {
      const resp = await fetch(
        "http://localhost:5000/api/users/verify-signup-otp",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, otp }),
        }
      );
      const data = await resp.json();
      if (!resp.ok)
        throw new Error(data.message || data.error || "Verification failed");
      setMessage("Email verified. You can now sign in.");
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      setError(err.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setError("");
    setMessage("");
    if (!email.trim()) {
      setError("Enter your email to resend OTP");
      return;
    }
    try {
      const resp = await fetch(
        "http://localhost:5000/api/users/resend-signup-otp",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        }
      );
      const data = await resp.json();
      if (!resp.ok)
        throw new Error(data.message || data.error || "Failed to resend OTP");
      setMessage("OTP resent to your email");
      setResendCooldown(30);
    } catch (err) {
      setError(err.message || "Failed to resend OTP");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="p-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
          <div className="bg-white p-6 md:p-8 rounded-xl">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                Verify Email
              </h1>
              <p className="text-gray-600">Enter the OTP sent to your email.</p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 rounded-xl border border-red-100 text-red-700">
                {error}
              </div>
            )}
            {message && (
              <div className="mb-6 p-4 bg-green-50 rounded-xl border border-green-100 text-green-700">
                {message}
              </div>
            )}

            <form onSubmit={handleVerify} className="space-y-5">
              <div>
                <label className="block text-gray-700 mb-2 font-medium">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  readOnly
                  placeholder="your@email.com"
                  className="w-full p-3 rounded-xl border border-gray-200 bg-gray-100 cursor-not-allowed text-gray-500"
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-2 font-medium">
                  OTP
                </label>
                <input
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="6-digit code"
                  className="w-full p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-300 focus:border-transparent tracking-widest text-center"
                  inputMode="numeric"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white py-3 rounded-xl font-semibold shadow-lg transition-all"
              >
                {loading ? "Verifying..." : "Verify Email"}
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between">
              <button
                type="button"
                onClick={handleResend}
                disabled={resendCooldown > 0}
                className="text-sm text-indigo-600 hover:underline disabled:opacity-60"
              >
                {resendCooldown > 0
                  ? `Resend in ${resendCooldown}s`
                  : "Resend OTP"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="text-sm text-gray-600 hover:underline"
              >
                Go to Login
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
