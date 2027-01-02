import HeroSection from "@/components/HeroSection";
import HomeSections from "@/components/HomeSections";
import NewYearGreeting from "@/components/NewYearGreeting";
import LeaveHonoreeCard from "@/components/LeaveHonoreeCard";
import PerfectAttendanceCard from "@/components/PerfectAttendanceCard";

export default function Home() {
  return (
    <main className="w-full overflow-x-hidden bg-zinc-50 dark:bg-black">
      <HeroSection />
      <NewYearGreeting />
      <LeaveHonoreeCard />
      <PerfectAttendanceCard />
      <HomeSections />
    </main>
  );
}
