import type { Metadata } from "next";
import {
  ClerkProvider,
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ContentFlow — Video Content Pipeline",
  description:
    "Admin and client dashboard for managing video content projects, uploads, and deliveries.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ClerkProvider>
          <header className="app-header">
            <div className="app-header__brand">
              <span className="app-header__logo">⚡</span>
              <span className="app-header__name">ContentFlow</span>
            </div>
            <div className="app-header__actions">
              <Show when="signed-out">
                <SignInButton>
                  <button className="app-header__btn app-header__btn--ghost">
                    Sign In
                  </button>
                </SignInButton>
                <SignUpButton>
                  <button className="app-header__btn app-header__btn--primary">
                    Sign Up
                  </button>
                </SignUpButton>
              </Show>
              <Show when="signed-in">
                <UserButton />
              </Show>
            </div>
          </header>
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}