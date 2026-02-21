import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
];

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleNavigation = (path) => {
    setIsMobileOpen(false);
    navigate(path);
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-card/95 backdrop-blur-md shadow-lg border-b border-border"
          : "bg-transparent"
      }`}
    >
      <div className="container mx-auto flex items-center justify-between h-16 md:h-20 px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">DF</span>
          </div>
          <span className={`font-bold text-lg ${isScrolled ? "text-foreground" : "text-primary-foreground"}`}>
            Drive<span className="gradient-orange-text">Flow</span>
          </span>
        </Link>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-8">
          <Link
            to="/"
            className={`text-sm font-medium transition-colors hover:text-primary ${
              isScrolled ? "text-foreground" : "text-primary-foreground/80"
            }`}
          >
            Home
          </Link>
          <Link
            to="/services"
            className={`text-sm font-medium transition-colors hover:text-primary ${
              isScrolled ? "text-foreground" : "text-primary-foreground/80"
            }`}
          >
            Services
          </Link>
          {/* Dashboard link logic could go here if logged in, but user didn't explicitly ask for it in navbar, just "Track My Vehicle" in hero */}
        </div>

        <div className="hidden md:flex items-center gap-3">
          <Link to="/login" className={`text-sm font-medium transition-colors hover:text-primary ${isScrolled ? "text-foreground" : "text-primary-foreground/80"}`}>
            Login
          </Link>
          <Link to="/book-service">
            <Button size="sm" className="rounded-full px-6 bg-primary text-primary-foreground hover:bg-primary/90">
              Book Appointment
            </Button>
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className={`md:hidden p-2 ${isScrolled ? "text-foreground" : "text-primary-foreground"}`}
        >
          {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile menu */}
      {isMobileOpen && (
        <div className="md:hidden bg-card border-b border-border animate-fade-up">
          <div className="container mx-auto px-4 py-4 flex flex-col gap-3">
            <Link
              to="/"
              onClick={() => setIsMobileOpen(false)}
              className="text-sm font-medium text-foreground hover:text-primary py-2"
            >
              Home
            </Link>
            <Link
              to="/services"
              onClick={() => setIsMobileOpen(false)}
              className="text-sm font-medium text-foreground hover:text-primary py-2"
            >
              Services
            </Link>
            <Link 
                to="/login" 
                onClick={() => setIsMobileOpen(false)}
                className="text-sm font-medium text-foreground hover:text-primary py-2"
            >
                Login
            </Link>
            <Button 
                onClick={() => handleNavigation('/book-service')}
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 mt-2"
            >
              Book Appointment
            </Button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
