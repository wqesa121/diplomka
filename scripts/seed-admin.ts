import { connectToDatabase } from "../src/lib/mongodb";
import { hashPassword } from "../src/lib/auth/password";
import User from "../src/models/User";

async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME ?? "NeuraCMS Admin";

  if (!email || !password) {
    throw new Error(
      "Missing SEED_ADMIN_EMAIL or SEED_ADMIN_PASSWORD in environment.",
    );
  }

  await connectToDatabase();

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail }).lean();

  if (existing) {
    console.log(`Admin already exists: ${normalizedEmail}`);
    process.exit(0);
  }

  const passwordHash = await hashPassword(password);

  await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role: "admin",
  });

  console.log(`Admin created: ${normalizedEmail}`);
}

seedAdmin()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
