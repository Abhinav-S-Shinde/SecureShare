import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FaArrowLeft } from "react-icons/fa";
import { registerUser } from "../redux/slice/auth/authThunk";

const Signup = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((state) => state.auth);

  const [formData, setFormData] = useState({
    email: "",
    fullname: "",
    password: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email || !formData.fullname || !formData.password) {
      toast.error("Please fill all the fields");
      return;
    }

    try {
      const result = await dispatch(registerUser(formData));
      if (result.error) {
        toast.error(result.payload);
      } else {
        toast.success("Registration successful");
        navigate("/dashboard");
      }
    } catch (err) {
      toast.error("Error During Registration");
    }
  };

  return (
    <div className="min-h-screen bg-[var(--primary-bg)] text-[var(--text-color)] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-[var(--secondary-text)] hover:text-[var(--primary-text)] mb-4 transition"
        >
          <FaArrowLeft className="w-3 h-3" /> Back to upload
        </Link>

        <div className="bg-[var(--bg-card)] rounded-xl shadow-sm border border-[var(--border-color)] p-8">
          <div className="text-center mb-7">
            <Link
              to="/"
              className="text-2xl font-extrabold tracking-tight text-[var(--primary-text)]"
            >
              SecureShare
            </Link>
            <h1 className="mt-3 text-lg font-semibold text-[var(--text-color)]">
              Create your account
            </h1>
            <p className="mt-1 text-sm text-[var(--secondary-text)]">
              Start sharing files securely in seconds
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="signup-fullname"
                className="block text-sm font-medium text-[var(--text-color)] mb-1"
              >
                Full Name
              </label>
              <input
                id="signup-fullname"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--primary-bg)] border border-[var(--border-color)] text-sm text-[var(--text-color)] focus:outline-none focus:border-[var(--primary-text)] transition"
                type="text"
                name="fullname"
                autoComplete="name"
                onChange={handleChange}
                value={formData.fullname}
                placeholder="Your full name (min 6 chars)"
                required
              />
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="block text-sm font-medium text-[var(--text-color)] mb-1"
              >
                Email
              </label>
              <input
                id="signup-email"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--primary-bg)] border border-[var(--border-color)] text-sm text-[var(--text-color)] focus:outline-none focus:border-[var(--primary-text)] transition"
                type="email"
                name="email"
                autoComplete="email"
                onChange={handleChange}
                value={formData.email}
                placeholder="you@example.com"
                required
              />
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="block text-sm font-medium text-[var(--text-color)] mb-1"
              >
                Password
              </label>
              <input
                id="signup-password"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--primary-bg)] border border-[var(--border-color)] text-sm text-[var(--text-color)] focus:outline-none focus:border-[var(--primary-text)] transition"
                type="password"
                name="password"
                autoComplete="new-password"
                onChange={handleChange}
                value={formData.password}
                placeholder="Min 6 characters"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg text-sm font-semibold bg-[var(--primary-text)] text-white hover:opacity-90 disabled:opacity-60 transition"
            >
              {loading ? "Signing up..." : "Sign Up"}
            </button>
          </form>

          <p className="mt-6 text-sm text-[var(--secondary-text)] text-center">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-[var(--primary-text)] hover:underline"
            >
              Log In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
