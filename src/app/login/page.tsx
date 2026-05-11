import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage() {
  const session = await auth();

  if (session?.user) {
    redirect("/admin");
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-b from-amber-50 via-white to-cyan-50 px-4 py-10">
      <div className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-cyan-200/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-amber-200/60 blur-3xl" />
      <div className="relative mx-auto flex min-h-[80vh] max-w-5xl items-center justify-center">
        <LoginForm />
      </div>
    </main>
  );
}
