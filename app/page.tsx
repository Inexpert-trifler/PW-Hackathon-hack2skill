import ErrorBoundary from "@/components/ErrorBoundary";
import TutorChat from "@/components/TutorChat";

export default function Home() {
  return (
    <ErrorBoundary>
      <TutorChat />
    </ErrorBoundary>
  );
}
