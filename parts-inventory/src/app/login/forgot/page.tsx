import { ForgotForm } from "./ForgotForm";

/** Step 1 of a password reset. ?expired=1 means a reset link didn't work and they need a new one. */
export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  return <ForgotForm expired={Boolean((await searchParams).expired)} />;
}
