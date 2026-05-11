import { auth } from "@/auth";

export async function requireRole(roles: Array<"admin" | "editor">) {
  const session = await auth();

  if (!session?.user) {
    throw new Error("Unauthorized request.");
  }

  if (!roles.includes(session.user.role)) {
    throw new Error("Forbidden request.");
  }

  return session.user;
}
