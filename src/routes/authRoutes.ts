import { Router } from "express";
import { register,login } from "../controllers/authController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = Router();

// POST /api/auth/register
router.post("/register", register);
router.post("/login", login);
router.get("/profile", authMiddleware, async (req, res) => {
  res.json({
    message: "Protected route accessed",
    userId: (req as any).userId,
  });
});

export default router;