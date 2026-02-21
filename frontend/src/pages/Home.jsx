import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import ServicesSection from "@/components/ServicesSection";
import HowItWorks from "@/components/HowItWorks";
import LiveTrackingSection from "@/components/LiveTrackingSection";
import TiresBatterySection from "@/components/TiresBatterySection";
import InsuranceSection from "@/components/InsuranceSection";
import DocumentVault from "@/components/DocumentVault";
import CustomerReviews from "@/components/CustomerReviews";
import Footer from "@/components/Footer";

const Home = () => {
  return (
    <div className="min-h-screen">
      <Navbar />
      <HeroSection />
      <ServicesSection />
      <HowItWorks />
      <LiveTrackingSection />
      <TiresBatterySection />
      <InsuranceSection />
      <DocumentVault />
      <CustomerReviews />
      <Footer />
    </div>
  );
};

export default Home;
