import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Log in or sign up" };

export default function Login() {
  return <AuthShell><AuthForm /></AuthShell>;
}
