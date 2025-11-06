import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import User from "../model/userModel.js";
import PendingSignup from "../model/pendingSignupModel.js";
import nodemailer from "nodemailer";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../.env") });

// Centralized email transporter with optional SMTP host override
const createEmailTransporter = () => {
  const host = process.env.SMTP_HOST;
  if (host) {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure =
      String(process.env.SMTP_SECURE || "false").toLowerCase() === "true";
    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

export const createUser = async (req, res) => {
  try {
    const { password, ...otherFields } = req.body;

    if (
      !password ||
      !otherFields.email ||
      !otherFields.name ||
      !otherFields.contact
    ) {
      return res.status(400).json({ error: "Required fields are missing" });
    }

    // Uniqueness checks across both users and pending signups
    const [existingUser, existingPending] = await Promise.all([
      User.findOne({
        $or: [{ email: otherFields.email }, { contact: otherFields.contact }],
      }),
      PendingSignup.findOne({
        $or: [{ email: otherFields.email }, { contact: otherFields.contact }],
      }),
    ]);
    if (existingUser || existingPending) {
      return res.status(409).json({ error: "Email or contact already in use" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    // Compose data; normalize worker extras
    let signupData = { ...otherFields, password: hashedPassword };
    if (otherFields.role === "worker") {
      let exp = req.body.experience;
      if (Array.isArray(exp)) exp = exp[0];
      signupData.experience = Number(exp);
      if (req.file) signupData.cv = req.file.filename;
    }

    // Generate OTP and stage record in PendingSignup
    const verificationOtp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();
    const verificationExpiry = new Date(Date.now() + 5 * 60 * 1000);

    const pending = new PendingSignup({
      ...signupData,
      emailVerificationOTP: verificationOtp,
      emailVerificationExpiry: verificationExpiry,
    });
    await pending.save();

    // Send email with OTP
    try {
      const transporter = createEmailTransporter();
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: pending.email,
        subject: "Verify your Sewamate account",
        text: `Your verification code is: ${verificationOtp}. It expires in 5 minutes.`,
      });
    } catch (mailErr) {
      console.error("Failed to send verification email:", mailErr);
    }

    return res.status(201).json({
      message: "OTP sent to your email. Please verify to complete signup.",
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!updatedUser)
      return res.status(404).json({ message: "User not found" });
    res.json(updatedUser);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);
    if (!deletedUser)
      return res.status(404).json({ message: "User not found" });
    res.json({ message: "User deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const findNearbyWorkers = async (req, res) => {
  try {
    const { lat, lng, maxDistance = 5000 } = req.query;

    const workers = await User.find({
      role: "worker",
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: parseInt(maxDistance),
        },
      },
    });

    res.json(workers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log("Received email:", email);
    console.log("Received password:", password);

    const user = await User.findOne({ email });
    if (!user) {
      console.log("User not found.");
      return res.status(404).json({ message: "User not found" });
    }

    console.log("User found:", user);

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log("Password does not match.");
      return res.status(400).json({ message: "Invalid credentials" });
    }

    if (!user.emailVerified) {
      return res
        .status(403)
        .json({ message: "Please verify your email to log in." });
    }

    console.log("Password matched.");

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      "iamnikesh", // Replace with your secret key in production
      { expiresIn: "1h" }
    );

    console.log("Token generated:", token);

    // Save location only if not already set
    if (
      !user.location ||
      !user.location.coordinates ||
      user.location.coordinates.length !== 2
    ) {
      // You may want to get lat/lng from req.body or req (e.g., req.body.lat, req.body.lng)
      // For now, let's assume you send lat/lng in login request
      const { lat, lng } = req.body;
      if (lat && lng) {
        user.location = {
          type: "Point",
          coordinates: [lng, lat],
        };
        await user.save();
      }
    }

    // Return token and user data (without password)
    res.json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        contact: user.contact,
        address: user.address,
        role: user.role,
        servicesOffered: user.servicesOffered,
        photo: user.photo,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Something went wrong during login." });
  }
};

// Verify signup email OTP
export const verifySignupOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    // Find pending signup first
    const pending = await PendingSignup.findOne({ email });
    if (!pending) {
      return res
        .status(404)
        .json({ message: "No pending signup found for this email" });
    }

    if (pending.emailVerificationExpiry < Date.now()) {
      await PendingSignup.deleteOne({ _id: pending._id });
      return res
        .status(400)
        .json({ message: "OTP has expired. Please sign up again." });
    }

    if (pending.emailVerificationOTP !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    // Move staged data into the real User collection
    const {
      name,
      contact,
      address,
      location,
      role,
      servicesOffered,
      status,
      experience,
      cv,
      password,
    } = pending;

    const user = new User({
      name,
      email,
      contact,
      address,
      location,
      role,
      servicesOffered,
      status,
      experience,
      cv,
      password,
      emailVerified: true,
    });
    await user.save();
    await PendingSignup.deleteOne({ _id: pending._id });

    return res.json({ message: "Signup completed and email verified" });
  } catch (error) {
    console.error("verifySignupOtp error:", error);
    return res.status(500).json({ error: error.message });
  }
};

// Resend signup email OTP
export const resendSignupOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    // Must exist in pending stage
    const pending = await PendingSignup.findOne({ email });
    if (!pending)
      return res
        .status(404)
        .json({ message: "No pending signup for this email" });

    const verificationOtp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();
    const verificationExpiry = new Date(Date.now() + 5 * 60 * 1000);
    pending.emailVerificationOTP = verificationOtp;
    pending.emailVerificationExpiry = verificationExpiry;
    await pending.save();

    try {
      const transporter = createEmailTransporter();
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: pending.email,
        subject: "Your new Sewamate verification code",
        text: `Your new verification code is: ${verificationOtp}. It expires in 5 minutes.`,
      });
    } catch (mailErr) {
      console.error("Failed to resend verification email:", mailErr);
      return res.status(500).json({ message: "Failed to send OTP email" });
    }

    return res.json({ message: "OTP resent to your email" });
  } catch (error) {
    console.error("resendSignupOtp error:", error);
    return res.status(500).json({ error: error.message });
  }
};

export const verifyworker = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.role !== "worker" || user.status !== "approved") {
      return res
        .status(403)
        .json({ message: "You are not an approved worker" });
    }
    res.json(user);
  } catch (error) {
    console.error("Error in verifyworker:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const approveWorker = async (req, res) => {
  try {
    const worker = await User.findById(req.params.id);
    if (!worker || worker.role !== "worker") {
      return res
        .status(404)
        .json({ message: "Worker not found or invalid role" });
    }
    worker.status = "approved";
    await worker.save();

    res.status(200).json({
      message: "Worker approved successfully",
      worker,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getWorkers = async (req, res) => {
  try {
    const pendingWorkers = await User.find({
      role: "worker",
      status: "pending",
    });
    res.status(200).json(pendingWorkers);
  } catch (err) {
    console.error("Error fetching pending workers:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) return res.status(404).json({ message: "User not found" });

    const otp = Math.floor(100000 + Math.random() * 900000);
    const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);

    user.resetOTP = otp;
    user.otpExpiry = otpExpiry;
    await user.save();

    const transporter = createEmailTransporter();

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Password Reset OTP",
      text: `Your OTP for password reset is: ${otp}. It is valid for 5 minutes.`,
    };

    await transporter.sendMail(mailOptions);

    console.log("OTP sent to email:", otp);
    res.json({ message: "OTP sent to your email" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
export const verifyOtp = async (req, res) => {
  const { email, otp, newPassword } = req.body;

  try {
    if (!email || !otp || !newPassword) {
      return res
        .status(400)
        .json({ message: "Email, OTP, and new password are required" });
    }

    const user = await User.findOne({ email });

    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.resetOTP !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (user.otpExpiry < Date.now()) {
      return res.status(400).json({ message: "OTP has expired" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.resetOTP = null;
    user.otpExpiry = null;
    await user.save();

    res.json({ message: "Password reset successful" });
  } catch (err) {
    console.error("verifyOtp error:", err);
    res.status(500).json({ error: err.message });
  }
};

export const getNearbyApprovedWorkers = async (req, res) => {
  try {
    const { service, lng, lat } = req.query;

    if (!service || !lng || !lat) {
      return res.status(400).json({ message: "Missing required parameters" });
    }

    const workers = await User.find({
      role: "worker",
      status: "approved",
      servicesOffered: { $in: [service] },
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: 100000,
        },
      },
    });

    res.status(200).json(workers);
  } catch (error) {
    console.error("Error fetching filtered workers:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

export const getApprovedWorkers = async (req, res) => {
  try {
    const approvedWorkers = await User.find({
      role: "worker",
      status: "approved",
    });

    res.status(200).json(approvedWorkers);
  } catch (error) {
    console.error("Error fetching approved workers:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

export const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateProfilePhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No photo uploaded" });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const photo = req.file.filename;

    user.photo = photo;
    await user.save();

    res.status(200).json({ message: "Profile photo updated", photo });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update photo" });
  }
};
export const getEmployeeProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.role !== "worker") {
      return res
        .status(403)
        .json({ message: "This user is not a service provider" });
    }

    res.status(200).json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
export const updateWorkerRate = async (req, res) => {
  try {
    const worker = await User.findById(req.params.id);
    if (!worker || worker.role !== "worker") {
      return res.status(404).json({ message: "Worker not found" });
    }
    worker.ratePerHour = req.body.ratePerHour;
    await worker.save();
    res.status(200).json({ message: "Rate updated", worker });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
