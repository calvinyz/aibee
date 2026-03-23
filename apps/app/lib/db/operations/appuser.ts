import { db } from "..";
import { appUser, User } from "../schema";
import { eq, and } from "drizzle-orm";
import bcrypt from "bcryptjs";

export interface AuthResult {
  user?: User;
  error?: string;
  isNewUser?: boolean;
}

// Find user by email
export async function findUserByEmail(email: string): Promise<User | null> {
  const [user] = await db
    .select()
    .from(appUser)
    .where(eq(appUser.email, email.toLowerCase()))
    .limit(1);

  return user || null;
}

// Find user by provider and provider ID
export async function findUserByProvider(
  provider: string,
  providerId: string
): Promise<User | null> {
  const [user] = await db
    .select()
    .from(appUser)
    .where(
      and(eq(appUser.provider, provider), eq(appUser.providerId, providerId))
    )
    .limit(1);

  return user || null;
}

// Create or update user from OAuth provider
export async function upsertOAuthUser(
  email: string,
  name: string | null,
  image: string | null,
  provider: string,
  providerId: string
): Promise<AuthResult> {
  try {
    // Check if user exists with this email
    const existingUser = await findUserByEmail(email);

    if (existingUser) {
      // Update user info and last login
      const [updatedUser] = await db
        .update(appUser)
        .set({
          name: name || existingUser.name,
          image: image || existingUser.image,
          lastLoginAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(appUser.id, existingUser.id))
        .returning();

      return { user: updatedUser, isNewUser: false };
    } else {
      // Create new user
      const [newUser] = await db
        .insert(appUser)
        .values({
          email: email.toLowerCase(),
          name,
          image,
          provider,
          providerId,
          emailVerified: true, // OAuth providers verify email
          lastLoginAt: new Date(),
        })
        .returning();

      return { user: newUser, isNewUser: true };
    }
  } catch (error) {
    console.error("Error upserting OAuth user:", error);
    return { error: "Failed to process authentication" };
  }
}

// Sign up with email and password
export async function signUpWithEmail(
  email: string,
  password: string,
  name?: string
): Promise<AuthResult> {
  try {
    // Check if user already exists
    const existingUser = await findUserByEmail(email);

    if (existingUser) {
      return {
        error:
          "An account with this email already exists. Please sign in instead.",
      };
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const [newUser] = await db
      .insert(appUser)
      .values({
        email: email.toLowerCase(),
        name,
        password: hashedPassword,
        provider: "email",
        emailVerified: false, // Email needs verification
      })
      .returning();

    return { user: newUser, isNewUser: true };
  } catch (error) {
    console.error("Error signing up user:", error);
    return { error: "Failed to create account" };
  }
}

// Sign in with email and password
export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthResult> {
  try {
    const user = await findUserByEmail(email);

    if (!user) {
      return { error: "No account found with this email" };
    }

    if (!user.password) {
      return {
        error:
          "This account uses social login. Please sign in with Google, Facebook, or Apple.",
      };
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return { error: "Invalid password" };
    }

    // Update last login
    const [updatedUser] = await db
      .update(appUser)
      .set({
        lastLoginAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(appUser.id, user.id))
      .returning();

    return { user: updatedUser, isNewUser: false };
  } catch (error) {
    console.error("Error signing in user:", error);
    return { error: "Failed to sign in" };
  }
}
