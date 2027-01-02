"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!/^[71]\d{8}$/.test(phone)) {
      setError("Enter 9 digits starting with 7 or 1.");
      return;
    }
    setBusy(true);
    if (process.env.NODE_ENV === "development") {
      const response = await fetch("/api/auth/dev-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      setBusy(false);
      if (!response.ok) {
        const body = await response.json();
        setError(body.error ?? "Unable to start development login.");
        return;
      }
      router.push(nextPath);
      router.refresh();
      return;
    }
    const response = await fetch("/api/auth/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    setBusy(false);
    if (!response.ok) {
      const body = await response.json();
      setError(body.error ?? "Unable to send a code.");
      return;
    }
    setStep("code");
  }

  async function verifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code.");
      return;
    }
    setBusy(true);
    const response = await fetch("/api/auth/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code }),
    });
    setBusy(false);
    if (!response.ok) {
      const body = await response.json();
      setError(body.error ?? "Unable to verify the code.");
      return;
    }
    router.push(nextPath);
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[transparent] px-4 py-10 text-[#17221b] sm:py-16">
      <div className="mx-auto max-w-md">
        <div className="mb-8 flex items-center justify-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#111111] text-lg font-bold text-white">
            LH
          </div>
          <div>
            <p className="text-xl font-bold tracking-tight">LearnHub</p>
            <p className="text-xs uppercase tracking-[0.18em] text-[#65736b]">
              Learn. Practice. Grow.
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-[#dce6df] bg-white p-6 shadow-[0_20px_60px_rgba(25,108,75,0.10)] sm:p-8">
          <p className="mb-2 text-sm font-semibold text-[#111111]">
            {step === "phone" ? "Welcome to LearnHub" : "Check your phone"}
          </p>
          <h1 className="text-2xl font-bold tracking-tight">
            {step === "phone" ? "Continue with your phone" : "Enter your code"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#65736b]">
            {step === "phone"
              ? "Use your Kenyan mobile number to receive a one-time code."
              : `We sent a 6-digit code to +254 ${phone}.`}
          </p>

          {step === "phone" ? (
            <form className="mt-7" onSubmit={sendOtp}>
              <label htmlFor="phone" className="text-sm font-semibold">
                Phone number
              </label>
              <div className="mt-2 flex overflow-hidden rounded-lg border border-[#bdc9c1] bg-white focus-within:border-[#111111] focus-within:ring-2 focus-within:ring-[#111111]/15">
                <span className="flex items-center border-r border-[#dce6df] bg-[transparent] px-3 text-sm font-semibold">
                  +254
                </span>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  pattern="[71][0-9]{8}"
                  maxLength={9}
                  required
                  value={phone}
                  onChange={(event) =>
                    setPhone(
                      event.target.value.replace(/\D/g, "").slice(0, 9),
                    )
                  }
                  placeholder="712345678"
                  className="min-w-0 flex-1 px-3 py-3 outline-none"
                />
              </div>
              <p className="mt-2 text-xs text-[#65736b]">
                9 digits, starting with 7 or 1.
              </p>
              <button
                type="submit"
                disabled={busy}
                className="mt-6 w-full rounded-lg bg-[#111111] px-4 py-3 font-semibold text-white transition hover:bg-[#000000] disabled:opacity-60"
              >
                {busy ? "Sending..." : "Send one-time code"}
              </button>
            </form>
          ) : (
            <form className="mt-7" onSubmit={verifyOtp}>
              <label htmlFor="code" className="text-sm font-semibold">
                6-digit code
              </label>
              <input
                id="code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="123456"
                className="mt-2 w-full rounded-lg border border-[#bdc9c1] px-3 py-3 text-center text-xl tracking-[0.35em] outline-none focus:border-[#111111] focus:ring-2 focus:ring-[#111111]/15"
              />
              <p className="mt-2 text-xs text-[#65736b]">
                The code expires in 5 minutes. You have 5 attempts.
              </p>
              <button
                type="submit"
                disabled={busy}
                className="mt-6 w-full rounded-lg bg-[#111111] px-4 py-3 font-semibold text-white transition hover:bg-[#000000] disabled:opacity-60"
              >
                {busy ? "Verifying..." : "Continue"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setCode("");
                  setError("");
                }}
                className="mt-3 w-full rounded-lg border border-[#bdc9c1] px-4 py-3 font-semibold text-[#111111]"
              >
                Change phone number
              </button>
            </form>
          )}

          {error ? (
            <p role="alert" className="mt-5 rounded-lg bg-[#fff1f0] px-3 py-3 text-sm text-[#9f2d24]">
              {error}
            </p>
          ) : null}
        </section>
      </div>
    </main>
  );
}
