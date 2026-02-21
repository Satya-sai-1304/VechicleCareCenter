import { CheckCircle, MapPin, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import heroBg from "@/assets/hero-bg.jpg";
import heroCar from "@/assets/hero-car.png";

const trustBadges = [
  { icon: CheckCircle, label: "50K+ Happy Customers" },
  { icon: MapPin, label: "500+ Service Partners" },
  { icon: CheckCircle, label: "4.9/5 Average Rating" },
  { icon: Clock, label: "Quality Guaranteed" },
];

const HeroSection = () => {
  return (
    <section id="home" className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img src={heroBg} alt="Auto service garage" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[hsl(220,60%,8%)] via-[hsl(220,60%,8%,0.85)] to-[hsl(220,60%,8%,0.4)]" />
      </div>

      <div className="container mx-auto px-4 relative z-10 pt-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left content */}
          <div className="animate-fade-up">
            <p className="text-primary font-semibold text-sm md:text-base mb-4 tracking-wider uppercase">
              DriveFlow
            </p>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight mb-6" style={{ color: "hsl(220, 15%, 92%)" }}>
              Vehicle Care <br />
              <span className="gradient-orange-text">Reimagined</span>
            </h1>
            <p className="text-lg md:text-xl mb-8 max-w-lg" style={{ color: "hsl(220, 15%, 70%)" }}>
              Experience premium vehicle services at your doorstep. Book, track, and manage all your car needs in one seamless platform.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-10">
              <Link to="/book-service">
                <Button size="lg" className="rounded-full px-8 py-6 text-base font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg w-full sm:w-auto">
                    Book a Service
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button
                    size="lg"
                    variant="outline"
                    className="rounded-full px-8 py-6 text-base font-semibold border-2 bg-transparent hover:bg-primary/10 w-full sm:w-auto"
                    style={{ borderColor: "hsl(220, 15%, 40%)", color: "hsl(220, 15%, 85%)" }}
                >
                    Track My Vehicle
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {trustBadges.map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-2">
                  <Icon className="text-primary" size={18} />
                  <span className="text-xs md:text-sm font-medium" style={{ color: "hsl(220, 15%, 75%)" }}>{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right - Car image */}
          <div className="hidden lg:flex justify-center items-center">
            <img
              src={heroCar}
              alt="Modern sporty car"
              className="w-full max-w-lg animate-float drop-shadow-2xl"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
