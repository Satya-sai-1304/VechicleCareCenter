import { Phone, Mail, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

const footerLinks = {
  "About Us": ["Our Story", "Team", "Careers", "Press"],
  Services: ["General Maintenance", "Body Shop", "Battery", "Tires", "Car Wash"],
  Insurance: ["Track Policy", "File Claim", "Renew", "FAQs"],
  Support: ["Help Center", "Contact Us", "Privacy Policy", "Terms"],
};

const Footer = () => {
  return (
    <footer id="footer" className="section-dark">
      <div className="container mx-auto section-padding pb-8">
        <div className="grid md:grid-cols-2 lg:grid-cols-6 gap-10 mb-12">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">DF</span>
              </div>
              <span className="font-bold text-lg">
                Drive<span className="gradient-orange-text">Flow</span>
              </span>
            </div>
            <p className="text-sm opacity-60 mb-6 max-w-xs">
              Vehicle Care Reimagined. Experience premium vehicle services at your doorstep.
            </p>
            <Button className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90">
              Download App
            </Button>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="font-bold mb-4">{title}</h4>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-sm opacity-60 hover:opacity-100 hover:text-primary transition-all">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm opacity-50">
            © {new Date().getFullYear()} DriveFlow. All rights reserved.
          </p>
          <div className="flex gap-4">
            <a href="#" className="text-sm opacity-50 hover:opacity-100 transition-opacity">Privacy</a>
            <a href="#" className="text-sm opacity-50 hover:opacity-100 transition-opacity">Terms</a>
            <a href="#" className="text-sm opacity-50 hover:opacity-100 transition-opacity">Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
