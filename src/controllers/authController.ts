import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";
import { ZodError } from "zod";
import { PrismaClient } from "@prisma/client";
import { generateToken } from "../utils/jwt.js";
import { createUser, findUserByEmail } from "../services/authService.js";
import { registerSchema, loginSchema } from "../validators/authValidator.js";
const prisma = new PrismaClient();

interface User {
  id: string;
  name: string;
  email: string;
  password: string;
}

// temporary in-memory storage (replace with DB later)
const users: User[] = [];

export const register = async (req: Request, res: Response) => {
  try {
    const validatedData = registerSchema.parse(req.body);
    console.log("validatedData", validatedData);
    const { name, email, password } = validatedData;

    // 1. Validate input
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required"
      });
    }

    // 2. Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(409).json({
        message: "User already exists with this email"
      });
    }

    // 3. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Insert user into database
    const user = await createUser(name, email, hashedPassword);


    console.log("user", user);
    // 5. Send response
    return res.status(201).json({
      message: "User registered successfully",
      user: user 
    });

  } catch (error: any) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: "Validation failed",
      errors: error.issues,
    });
  }

    return res.status(500).json({
      message: "Internal server error"
    });
  }
};



export const login = async (req: Request, res: Response) => {
  try {
    const validatedData = loginSchema.parse(req.body);
    console.log("validatedData", validatedData);
    const { email, password } = validatedData;

    // 1. Validate
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    // 2. Find user
    const user = await findUserByEmail(email);
    console.log("user", user);
    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // 3. Compare password
    const hashedPassword = await bcrypt.hash(password, 10);
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    // 4. Generate token
    const token = generateToken(user.id);

    // 5. Send response
    console.log(`user ${user.email} logged in successfully`);
    return res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        email: user.email,
      },
    });

  } catch (error) {
    return res.status(500).json({
      message: "Server error",
    });
  }
};