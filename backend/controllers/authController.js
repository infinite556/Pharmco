import { User } from "../models/userModel.js";
import { AuthToken } from "../models/authTokenModel.js";
import { AuthRateLimit } from "../models/authRateLimitModel.js";
import crypto from "node:crypto";
import validator from "validator";
import { enqueueEmail } from "../services/emailQueue.js";
import {
  clearAuthCookies,
  createRefreshSession,
  getCookie,
  publicUser,
  refreshCookieName,
  revokeAllRefreshSessions,
  revokeRefreshSession,
  rotateRefreshToken,
  setAuthCookies,
  signAccessToken,
  hashToken,
} from "../services/authServices.js";
import AppError from "../utils/appError.js";
import { catchAsync } from "../utils/catchAsync.js";

const sendCredentials = async (res, user) => {
  const { token: refreshToken } = await createRefreshSession(user._id);
  setAuthCookies(
    res,
    signAccessToken(user._id, user.tokenVersion),
    refreshToken,
  );
  res.status(200).json({ status: "success", data: { user: publicUser(user) } });
};

export const register = catchAsync(async (req, res, next) => {
  const { email, phone, password, passwordConfirm, name } = req.body;
  if (!email || !phone || !password || !passwordConfirm) {
    return next(
      new AppError(
        "Email, phone, password, and password confirmation are required.",
        400,
      ),
    );
  }
  const user = await User.create({
    email,
    phone,
    password,
    passwordConfirm,
    name,
  });
  if (!user) {
    return next(new AppError("Failed to create user.", 500));
  }
  await issueEmailVerification(user);
  await sendCredentials(res, user);
});

export const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password)
    return next(new AppError("Email and password are required.", 400));
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+password +tokenVersion",
  );
  if (!user || !(await user.correctPassword(password, user.password))) {
    return next(new AppError("Incorrect email or password.", 401));
  }
  await sendCredentials(res, user);
});

export const refresh = catchAsync(async (req, res) => {
  const token = getCookie(req, refreshCookieName());
  if (!token) throw new AppError("Refresh token is required.", 401);
  const result = await rotateRefreshToken(token);
  setAuthCookies(
    res,
    signAccessToken(result.user._id, result.user.tokenVersion),
    result.token,
  );
  res
    .status(200)
    .json({ status: "success", data: { user: publicUser(result.user) } });
});

export const logout = catchAsync(async (req, res) => {
  await revokeRefreshSession(getCookie(req, refreshCookieName()));
  clearAuthCookies(res);
  res
    .status(200)
    .json({ status: "success", message: "Logged out successfully." });
});

export const logoutAll = catchAsync(async (req, res) => {
  await revokeAllRefreshSessions(req.user._id);
  clearAuthCookies(res);
  res
    .status(200)
    .json({ status: "success", message: "Logged out from all devices." });
});

export const me = catchAsync(async (req, res) => {
  res
    .status(200)
    .json({ status: "success", data: { user: publicUser(req.user) } });
});

const genericForgotResponse = (res) =>
  res.status(200).json({
    status: "success",
    message:
      "If an account exists with this email, you will receive further instructions.",
  });
const rawToken = () => crypto.randomBytes(32).toString("base64url");
const validatePassword = (password) =>
  typeof password === "string" &&
  password.length >= 8 &&
  /[a-z]/.test(password) &&
  /[A-Z]/.test(password) &&
  /\d/.test(password) &&
  /[^A-Za-z0-9]/.test(password);
const rateLimit = async (req, email) => {
  const ip = req.ip || "unknown";
  const normalized = String(email || "")
    .trim()
    .toLowerCase();
  const key = hashToken(`${ip}:${normalized}`);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 60 * 60 * 1000);
  const record = await AuthRateLimit.findOneAndUpdate(
    {
      key,
      $or: [{ expiresAt: { $gt: now } }, { expiresAt: { $exists: false } }],
    },
    { $inc: { count: 1 } },
    { new: true },
  );
  if (record && record.count > 5) return false;
  if (!record) {
    try {
      await AuthRateLimit.create({ key, count: 1, expiresAt });
    } catch {
      return false;
    }
  }
  return true;
};
const issueToken = async (user, type, minutes = 15) => {
  const token = rawToken();
  await AuthToken.updateMany(
    { userId: user._id, type, used: false },
    { $set: { used: true, usedAt: new Date() } },
  );
  await AuthToken.create({
    userId: user._id,
    type,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + minutes * 60000),
  });
  return token;
};
const issueEmailVerification = async (user) => {
  const token = await issueToken(user, "email-verification", 24 * 60);
  await enqueueEmail("email-verification", {
    to: user.email,
    verificationUrl: `${process.env.APP_PUBLIC_URL.replace(/\/$/, "")}/verify-email?token=${encodeURIComponent(token)}`,
  });
};

export const forgotPassword = catchAsync(async (req, res) => {
  const email =
    typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  const allowed = await rateLimit(req, email);
  if (!allowed || !validator.isEmail(email)) return genericForgotResponse(res);
  const user = await User.findOne({ email, isActive: true });
  if (user) {
    try {
      const token = await issueToken(user, "password-reset");
      await enqueueEmail("password-reset", {
        to: user.email,
        resetUrl: `${process.env.APP_PUBLIC_URL.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(token)}`,
      });
    } catch (error) {
      console.error(
        "Failed to enqueue password reset email for user",
        error.message,
      );
    }
  }
  return genericForgotResponse(res);
});

export const resetPassword = catchAsync(async (req, res, next) => {
  const { token, newPassword } = req.body;
  if (
    typeof token !== "string" ||
    token.length < 40 ||
    !validatePassword(newPassword)
  )
    return next(new AppError("Invalid or expired reset request.", 400));
  const now = new Date();
  const tokenHash = hashToken(token);
  const session = await User.startSession();
  try {
    let succeeded = false;
    await session.withTransaction(async () => {
      const reset = await AuthToken.findOneAndUpdate(
        {
          tokenHash,
          type: "password-reset",
          used: false,
          expiresAt: { $gt: now },
        },
        { $set: { used: true, usedAt: now } },
        { new: true, session },
      ).select("+tokenHash");
      if (!reset) return;
      const user = await User.findById(reset.userId)
        .session(session)
        .select("+password +tokenVersion");
      if (!user) return;
      user.password = newPassword;
      user.passwordConfirm = newPassword;
      user.tokenVersion += 1;
      await user.save({ session });
      await AuthToken.updateMany(
        { userId: user._id, type: "password-reset", used: false },
        { $set: { used: true, usedAt: now } },
        { session },
      );
      await revokeAllRefreshSessions(user._id, session);
      succeeded = true;
    });
    if (!succeeded)
      return next(new AppError("Invalid or expired reset request.", 400));
  } finally {
    await session.endSession();
  }
  return res.status(200).json({
    status: "success",
    message: "Password reset successfully. Please login again.",
  });
});

export const verifyEmail = catchAsync(async (req, res, next) => {
  const { token } = req.body;
  if (typeof token !== "string" || token.length < 40)
    return next(new AppError("Invalid or expired verification link.", 400));
  const now = new Date();
  let succeeded = false;
  const session = await User.startSession();
  try {
    await session.withTransaction(async () => {
      const verified = await AuthToken.findOneAndUpdate(
        {
          tokenHash: hashToken(token),
          type: "email-verification",
          used: false,
          expiresAt: { $gt: now },
        },
        { $set: { used: true, usedAt: now } },
        { new: true, session },
      );
      if (!verified) return;
      const user = await User.findByIdAndUpdate(
        verified.userId,
        { $set: { emailVerified: true } },
        { new: true, session },
      );
      if (user) succeeded = true;
    });
  } finally {
    await session.endSession();
  }
  if (!succeeded)
    return next(new AppError("Invalid or expired verification link.", 400));
  return res
    .status(200)
    .json({ status: "success", message: "Email verified." });
});

export const resendVerification = catchAsync(async (req, res) => {
  const email =
    typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  if ((await rateLimit(req, email)) && validator.isEmail(email)) {
    const user = await User.findOne({
      email,
      isActive: true,
      emailVerified: false,
    });
    if (user) await issueEmailVerification(user);
  }
  return res.status(200).json({
    status: "success",
    message:
      "If an eligible account exists, you will receive further instructions.",
  });
});
