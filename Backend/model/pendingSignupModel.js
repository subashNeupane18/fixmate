import mongoose from "mongoose";

const pendingSignupSchema = new mongoose.Schema({
  // Core user fields to be created upon verification
  name: { type: String, required: true },
  email: {
    type: String,
    required: true,
    unique: true,
    match: [/^\S+@\S+\.\S+$/, "Please use a valid email address"],
  },
  contact: {
    type: String,
    required: true,
    unique: true,
    match: [/^\d{10}$/, "Please enter a valid 10-digit phone number"],
  },
  address: { type: String, required: true },
  location: {
    type: {
      type: String,
      enum: ["Point"],
      required: true,
    },
    coordinates: { type: [Number], required: true },
  },
  role: { type: String, enum: ["customer", "worker", "admin"], required: true },
  servicesOffered: { type: String, default: "" },
  status: { type: String, enum: ["pending", "approved"], default: "approved" },
  experience: { type: Number, default: null },
  cv: { type: String, default: "" },
  password: { type: String, required: true }, // already hashed

  // OTP for email verification
  emailVerificationOTP: { type: String, required: true },
  emailVerificationExpiry: { type: Date, required: true },

  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 }, // auto-clean after 24h
});

pendingSignupSchema.index({ location: "2dsphere" });

export default mongoose.model("SewaMatePendingSignup", pendingSignupSchema);
