import HeroSection from "@/components/HeroSection";
import HomeSections from "@/components/HomeSections";

export default function Home() {
  return (
    <main className="w-full overflow-x-hidden bg-zinc-50 dark:bg-black">
      <HeroSection />
      <HomeSections />
    </main>
  );
}
