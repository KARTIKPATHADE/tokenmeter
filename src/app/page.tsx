import { AuditWorkbench } from "@/components/AuditWorkbench";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

export default function HomePage() {
  return (
    <>
      <Navbar showMethodologyLink />
      <main id="main-content" className="flex-1">
        <AuditWorkbench />
      </main>
      <Footer />
    </>
  );
}
