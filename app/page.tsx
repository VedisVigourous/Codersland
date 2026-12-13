import BorderlandArena from "@/components/BorderlandArena";
import RegistrationClosedView from "@/components/RegistrationClosedView";

export default function Home() {
  return (
    <main className="arena-page relative min-h-screen">
      <BorderlandArena />

      <RegistrationClosedView />
    </main>
  );
}
