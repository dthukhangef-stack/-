import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Уклад жизни 2.0 — Личная ОС и Второй мозг",
  description:
    "Единая спокойная система жизни со Вторым мозгом: разгрузка головы, фокус дня, работа и проекты, планер, база знаний, чтение, быт и финансы.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="antialiased">{children}</body>
    </html>
  );
}
