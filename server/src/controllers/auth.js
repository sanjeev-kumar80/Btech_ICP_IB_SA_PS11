import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env.js";
import Owner from "../models/Owner.js";

const setupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(72),
  waNumber: z.string().trim().optional().default("")
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1)
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  businessName: z.string().trim().max(100).optional(),
  businessType: z.string().trim().max(60).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
  waNumber: z.string().trim().max(40).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one profile field is required");

const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: z.string().min(8).max(72),
}).strict().refine((value) => value.currentPassword !== value.newPassword, {
  path: ["newPassword"], message: "New password must differ from the current password",
});

const safeOwner = (owner) => ({
  id: owner._id,
  name: owner.name,
  businessName: owner.businessName || "",
  businessType: owner.businessType || "",
  email: owner.email,
  waNumber: owner.waNumber || "",
  createdAt: owner.createdAt,
});

const signToken = (owner) => jwt.sign(
  { ownerId: owner._id.toString(), email: owner.email, version: owner.authVersion || 0 },
  env.AUTH_JWT_SECRET,
  { expiresIn: "7d" }
);

export const setup = async (req, res) => {
  const input = setupSchema.parse(req.body);
  if (await Owner.exists()) {
    return res.status(409).json({
      success: false,
      error: { code: "SETUP_COMPLETE", message: "Owner setup has already been completed" }
    });
  }
  const passwordHash = await bcrypt.hash(input.password, 12);
  let owner;
  try {
    owner = await Owner.create({
      name: input.name,
      email: input.email,
      passwordHash,
      waNumber: input.waNumber,
      whitelist: input.waNumber ? [{ number: input.waNumber, role: "owner", requiresApproval: false }] : []
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.instanceKey) {
      return res.status(409).json({
        success: false,
        error: { code: "SETUP_COMPLETE", message: "Owner setup has already been completed" }
      });
    }
    throw error;
  }
  res.status(201).json({
    success: true,
    data: { accessToken: signToken(owner), owner: safeOwner(owner) },
    message: "Owner setup completed"
  });
};

export const login = async (req, res) => {
  const input = loginSchema.parse(req.body);
  const owner = await Owner.findOne({ email: input.email });
  if (!owner || !(await bcrypt.compare(input.password, owner.passwordHash))) {
    return res.status(401).json({
      success: false,
      error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" }
    });
  }
  res.json({
    success: true,
    data: { accessToken: signToken(owner), owner: safeOwner(owner) },
    message: "Login successful"
  });
};

export const getProfile = async (req, res) => {
  return res.json({ success: true, data: safeOwner(req.owner), message: "Owner profile fetched" });
};

export const updateProfile = async (req, res) => {
  const input = profileSchema.parse(req.body);
  if (input.email && input.email !== req.owner.email) {
    const duplicate = await Owner.exists({ email: input.email, _id: { $ne: req.owner._id } });
    if (duplicate) return res.status(409).json({ success: false, error: { code: "EMAIL_EXISTS", message: "This email is already linked to an account" } });
  }
  if (Object.hasOwn(input, "waNumber")) {
    req.owner.waNumber = input.waNumber;
    const staff = req.owner.whitelist.filter((item) => item.role === "staff");
    req.owner.whitelist = input.waNumber ? [{ number: input.waNumber, role: "owner", requiresApproval: false }, ...staff] : staff;
  }
  for (const [key, value] of Object.entries(input)) {
    if (key !== "waNumber") req.owner.set(key, value);
  }
  await req.owner.save();
  return res.json({ success: true, data: safeOwner(req.owner), message: "Owner profile updated" });
};

export const changePassword = async (req, res) => {
  const input = passwordSchema.parse(req.body);
  if (!(await bcrypt.compare(input.currentPassword, req.owner.passwordHash))) {
    return res.status(400).json({ success: false, error: { code: "CURRENT_PASSWORD_INVALID", message: "Current password is incorrect" } });
  }
  req.owner.passwordHash = await bcrypt.hash(input.newPassword, 12);
  req.owner.authVersion = (req.owner.authVersion || 0) + 1;
  await req.owner.save();
  return res.json({ success: true, data: { accessToken: signToken(req.owner), owner: safeOwner(req.owner) }, message: "Password changed; other sessions have been signed out" });
};
