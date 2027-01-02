import BreakingNews from "@/components/BreakingNews";
import "./globals.css";
import CustomNavbar from "@/components/Navbar";
import Providers from "@/components/ThemeProvider";
import { Geist, Geist_Mono, Noto_Sans_Bengali } from "next/font/google";
import Footer from "@/components/Footer";
import FaqChatbot from "@/components/FaqChatbot";
import PrintBadgeGuard from "@/components/PrintBadgeGuard";
import PresenceHeartbeat from "@/components/PresenceHeartbeat";
import AutoLogout from "@/components/AutoLogout";
import DashboardShell from "@/components/DashboardShell";
import PasswordChangeGate from "@/components/PasswordChangeGate";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const notoSansBengali = Noto_Sans_Bengali({
  variable: "--font-noto-bengali",
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
});

export const metadata = {
  title: {
    default: "হোম | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
    template: "%s | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
  },
  description: "গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="bn"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${notoSansBengali.variable} h-full antialiased`}
    >
      <body className="min-h-screen overflow-x-clip flex flex-col bg-slate-100 text-slate-900 dark:bg-[#020817] dark:text-white transition-colors duration-300 font-sans">
        <Providers>
          <CustomNavbar />
          <BreakingNews />

          <main className="flex-1 bg-slate-100 dark:bg-[#020817] transition-colors duration-300 print:bg-white">
            <DashboardShell>{children}</DashboardShell>
          </main>

          <Footer />
          <FaqChatbot />
          <PrintBadgeGuard />
          <PasswordChangeGate />
          <PresenceHeartbeat />
          <AutoLogout />

          <ToastContainer
            position="top-right"
            autoClose={4000}
            hideProgressBar={false}
            newestOnTop={true}
            closeOnClick
            pauseOnHover
            draggable
            theme="colored"
            limit={3}
            className="print:hidden"
            style={{ top: "4.5rem" }}
            toastClassName="font-sans font-semibold"
          />
        </Providers>
      </body>
    </html>
  );
}