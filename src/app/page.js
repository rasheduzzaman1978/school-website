import HeroSection from "@/components/HeroSection";
import HomeSections from "@/components/HomeSections";
import NewYearGreeting from "@/components/NewYearGreeting";

export default function Home() {
  return (
    <main className="w-full overflow-x-hidden bg-zinc-50 dark:bg-black">
      <HeroSection />
      <NewYearGreeting />
      <HomeSections />
    </main>
  );
}
