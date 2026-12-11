import bcrypt from "bcryptjs";
import { Router } from "express";
import { type AuthenticatedRequest, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { validateBody } from "../middleware/validate";
import { RevokedToken } from "../models/RevokedToken";
import { type IUser, User } from "../models/User";
import { sendSuccess } from "../utils/apiResponse";
import { signAuthToken } from "../utils/jwt";
import {
  type LoginInput,
  loginSchema,
  type RegisterInput,
  registerSchema,
} from "../validators/auth.validator";

const router = Router();
const BCRYPT_ROUNDS = 12;

function serializeUser(user: IUser) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    preferredLanguage: user.preferredLanguage,
    village: user.village ?? null,
    district: user.district ?? null,
    state: user.state ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

router.post(
  "/register",
  validateBody(registerSchema),
  async (req, res, next) => {
    try {
      const body = req.body as RegisterInput;

      const existing = await User.findOne({ email: body.email });
      if (existing) {
        throw new AppError(
          409,
          "An account with this email already exists",
          "EMAIL_ALREADY_EXISTS"
        );
      }

      const passwordHash = await bcrypt.hash(body.password, BCRYPT_ROUNDS);
      const user = await User.create({
        fullName: body.fullName,
        email: body.email,
        passwordHash,
        preferredLanguage: body.preferredLanguage,
        village: body.village,
        district: body.district,
        state: body.state,
      });

      const { token, expiresAt } = signAuthToken(
        user._id.toString(),
        user.email
      );

      sendSuccess(res, 201, "Farmer registered successfully", {
        user: serializeUser(user),
        token,
        expiresAt: expiresAt.toISOString(),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post("/login", validateBody(loginSchema), async (req, res, next) => {
  try {
    const body = req.body as LoginInput;

    const user = await User.findOne({ email: body.email }).select(
      "+passwordHash"
    );
    if (!user) {
      throw new AppError(
        401,
        "Invalid email or password",
        "INVALID_CREDENTIALS"
      );
    }

    const passwordMatches = await bcrypt.compare(
      body.password,
      user.passwordHash
    );
    if (!passwordMatches) {
      throw new AppError(
        401,
        "Invalid email or password",
        "INVALID_CREDENTIALS"
      );
    }

    const { token, expiresAt } = signAuthToken(user._id.toString(), user.email);

    sendSuccess(res, 200, "Logged in successfully", {
      user: serializeUser(user),
      token,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, (req: AuthenticatedRequest, res) => {
  sendSuccess(res, 200, "Authenticated farmer profile retrieved", {
    user: serializeUser(req.user!),
  });
});

router.post(
  "/logout",
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const tokenMeta = req.authToken;
      if (tokenMeta && req.user) {
        const expiresAt = tokenMeta.exp
          ? new Date(tokenMeta.exp * 1000)
          : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        await RevokedToken.updateOne(
          { jti: tokenMeta.jti },
          {
            $setOnInsert: {
              jti: tokenMeta.jti,
              userId: req.user._id,
              expiresAt,
            },
          },
          { upsert: true }
        );
      }

      sendSuccess(res, 200, "Logged out successfully", { loggedOut: true });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
