import { SignIn } from '@clerk/clerk-react';

export default function LoginPage() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-slate-50 dark:bg-slate-900">
      <SignIn routing="hash" />
    </div>
  );
}