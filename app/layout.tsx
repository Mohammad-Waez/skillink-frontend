import type { Metadata } from "next";
import { Readex_Pro } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { ToastProvider } from "@/components/toast";

const font = Readex_Pro({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--font",
});

export const metadata: Metadata = {
  title: "Skillink — تبادل المهارات بالساعات",
  description: "منصة لتبادل المهارات بالساعات: قدّم ما تتقنه، وتعلّم ما تحتاجه.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={font.variable}>
      <body>
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
