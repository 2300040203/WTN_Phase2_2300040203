import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "CampusLearn | College LMS",
  description: "AI-enabled college learning management system"
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
