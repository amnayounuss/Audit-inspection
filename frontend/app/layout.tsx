import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ThemeRegistry from "../components/ThemeRegistry";
import { AuthProvider } from "../context/AuthContext";
import { HeaderProvider } from "../context/HeaderContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Inspection Management App",
  description: "Manage fuel station inspection checklists.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <ThemeRegistry>
          <AuthProvider>
            <HeaderProvider>
              {children}
            </HeaderProvider>
          </AuthProvider>
        </ThemeRegistry>
      </body>
    </html>
  );
}
