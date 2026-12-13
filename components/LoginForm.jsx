"use client";
import { useState, useEffect } from "react";
import { SendHorizontal } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { CircleCheckBig } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import Spinner from "./Spinner";
import React from "react";

const LoginForm = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [success, setSuccess] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [message, setMessage] = useState("");
  const [loginMessage, setLoginMessage] = useState("");
  const [countDown, setCountDown] = useState(60);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();

  const t = useTranslations("auth");

  //Persist counter on page refresh
  useEffect(() => {
    const restoreLock = async () => {
      const savedEmail = localStorage.getItem("lastAttemptedEmail");
      if (!savedEmail) return;

      try {
        const res = await fetch(`/api/lock-ttl?email=${savedEmail}`);
        if (!res.ok) return;

        const data = await res.json();
        if (data.ttl > 0) {
          setDisabled(true);
          setCountDown(data.ttl);
          setMessage("Account tijdelijk geblokkeerd."); // ✅ restore the message
        }
      } catch (err) {
        console.error("Failed to restore lock:", err);
      }
    };

    restoreLock();
  }, []); // run once on mount

  useEffect(() => {
    if (countDown <= 0) return;

    const timer = setInterval(() => {
      setCountDown((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [countDown]);

  useEffect(() => {
    if (countDown === 0) {
      setDisabled(false);
      setMessage("");
      localStorage.removeItem("lastAttemptedEmail");
    }
  }, [countDown]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    if (disabled) return;

    try {
      setSuccess(false);
      setLoginMessage("");
      setMessage("");

      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      const errorString = res?.code ?? res?.error;

      if (res?.error || errorString) {
        const [errorType, value] = (errorString ?? "").split(":");

        if (errorType === "ACCOUNT_LOCKED") {
          const ttl = Number(value) || 60;
          //Store email to persist the locked account state across a page refresh
          localStorage.setItem("lastAttemptedEmail", email);
          setDisabled(true);
          setCountDown(ttl);
          setMessage("Account tijdelijk geblokkeerd.");
        } else if (errorType === "INVALID_CREDENTIALS") {
          setLoginMessage(`Ongeldige inloggegevens! Nog ${value} pogingen.`);
          setTimeout(() => setLoginMessage(""), 3000);
        } else if (errorType === "RATE_LIMIT_IP") {
          setMessage("Te veel pogingen. Probeer later opnieuw.");
        } else if (errorType === "INVALID_EMAIL_FORMAT") {
          setLoginMessage(`Ongeldige email! Nog ${value} pogingen.`);
          setTimeout(() => setLoginMessage(""), 3000);
        }
      } else if (res?.ok) {
        setSuccess(true);
        setEmail("");
        localStorage.removeItem("lastAttemptedEmail");
        setTimeout(() => router.push("/"), 1000);
      }
    } catch (error) {
      console.error("Unexpected client error:", error);
      setLoginMessage("Er ging iets mis. Probeer opnieuw.");
    } finally {
      setPassword("");
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto mt-6 w-full px-4 max-xsm:px-2">
      <div className="mx-auto max-w-[620px] rounded-2xl bg-white p-6 shadow-md">
        <div className="mb-4 flex justify-center border-b-2 border-dotted border-green-900 pb-4 text-xl font-bold">
          Log in
        </div>

        <form onSubmit={handleSubmit} className="text-black">
          <div className="mb-4">
            <label className="text-md mb-2 block font-bold" htmlFor="email">
              Email:
            </label>
            <input
              className="focus:shadow-outline w-full appearance-none rounded border px-3 py-2 leading-tight shadow focus:outline-none"
              id="email"
              type="email"
              autoComplete="off"
              placeholder="Enter your email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="mb-4">
            <label className="text-md mb-2 block font-bold" htmlFor="password">
              Password:
            </label>
            <input
              className="focus:shadow-outline w-full appearance-none rounded border px-3 py-2 leading-tight shadow focus:outline-none"
              id="password"
              type="password"
              autoComplete="off"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {loginMessage && (
            <div className="flex w-full flex-row items-center rounded-md bg-red-100 px-4 py-3">
              <span className="text-red-800">{loginMessage}</span>
            </div>
          )}

          {success && (
            <div className="mb-2 flex w-full flex-row items-center rounded-md bg-green-100 px-4 py-2">
              <CircleCheckBig size={20} color="green" className="mr-2" />
              <span className="text-green-600">Je bent ingelogd!</span>
            </div>
          )}

          {message && (
            <div className="flex w-full flex-row items-center rounded-md bg-red-100 px-4 py-3">
              <span className="text-red-800">
                {message} Wacht {countDown} sec en probeer opnieuw.
              </span>
            </div>
          )}

          <div className="mb-4 mt-4">
            <button
              disabled={disabled}
              className={`text-md flex w-full items-center justify-center rounded-lg py-4 text-white ${
                disabled
                  ? "cursor-not-allowed bg-gray-400"
                  : "bg-gradient-to-r from-red-950 via-yellow-700 to-red-950"
              }`}
              type="submit"
            >
              {isLoading ? (
                <Spinner loading={isLoading} height={24} width={24} />
              ) : (
                <>
                  <SendHorizontal className="mr-2" /> Log in
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: "/" })}
            className="mt-4 flex w-full items-center justify-center rounded-lg border-2 border-gray-300 bg-white py-3 text-black transition duration-500 hover:border-yellow-700"
          >
            <Image
              src="/icons/google_icon.png"
              alt="Google logo"
              width={20}
              height={20}
              className="mr-2 h-5 w-5"
            />
            {t("google")}
          </button>

          <div className="mt-4 flex w-full items-center gap-1 font-medium">
            {t("geenaccount")} <ArrowRight size={16} /> <Link href="/register"><span className="underline cursor-pointer">{t("registreer")}</span></Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginForm;
