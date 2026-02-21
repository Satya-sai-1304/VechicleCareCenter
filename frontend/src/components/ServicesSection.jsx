import { services as defaultServices } from "@/data/services";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import * as Icons from "lucide-react";

const ServicesSection = () => {
  const { services } = useAuth();
  const list = (services && services.length > 0) ? services : defaultServices;

  if (!list || list.length === 0) {
    return null;
  }

  return (
    <section id="services" className="section-padding bg-background">
      <div className="container mx-auto">
        <div className="text-center mb-14">
          <p className="text-primary font-semibold text-sm uppercase tracking-wider mb-2">Our Services</p>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">
            Everything Your Car Needs
          </h2>
          <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
            From routine maintenance to emergency repairs — we've got you covered with transparent pricing.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {list.map((service) => {
            const Icon = typeof service.icon === "string" ? (Icons[service.icon] || Icons.Wrench) : service.icon;
            return (
              <div key={service.title} className="card-service group">
                <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center mb-5 group-hover:bg-primary/10 transition-colors">
                  <Icon className="text-accent-foreground group-hover:text-primary transition-colors" size={26} />
                </div>
                <h3 className="text-lg font-bold text-card-foreground mb-2">{service.title}</h3>
                <p className="text-muted-foreground text-sm mb-4 leading-relaxed">{service.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-primary font-semibold text-sm">{service.price}</span>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="rounded-full text-xs hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
                    onClick={() => window.location.href = "/book-service"}
                  >
                    Book Now
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
