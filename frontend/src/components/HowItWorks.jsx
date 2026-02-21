import { steps } from "@/data/services";
import { Truck, MapPin, ShieldCheck, UserCheck } from "lucide-react";

const stepIcons = [Truck, MapPin, ShieldCheck, UserCheck];

const HowItWorks = () => {
  if (!steps || steps.length === 0) {
    return null;
  }

  return (
    <section className="section-padding section-dark">
      <div className="container mx-auto">
        <div className="text-center mb-14">
          <p className="text-primary font-semibold text-sm uppercase tracking-wider mb-2">Features</p>
          <h2 className="text-3xl md:text-4xl font-bold">
            Why Drivers Choose <span className="gradient-orange-text">DriveFlow</span>
          </h2>
        </div>

        {/* Desktop timeline */}
        <div className="hidden md:flex items-start justify-center gap-12 relative">
          {steps.map((s, i) => {
            const Icon = stepIcons[i];
            return (
              <div key={s.step} className="flex flex-col items-center text-center relative z-10 w-1/4">
                <div className="w-16 h-16 rounded-2xl bg-primary/15 border-2 border-primary/20 flex items-center justify-center mb-6 hover:bg-primary hover:border-primary transition-all duration-300 group">
                  <Icon className="text-primary group-hover:text-primary-foreground transition-colors" size={28} />
                </div>
                <h3 className="font-bold text-lg mb-2">{s.title}</h3>
                <p className="text-sm opacity-70 max-w-[200px] leading-relaxed">{s.description}</p>
              </div>
            );
          })}
        </div>

        {/* Mobile list */}
        <div className="md:hidden space-y-8">
          {steps.map((s, i) => {
            const Icon = stepIcons[i];
            return (
              <div key={s.step} className="flex items-start gap-5 p-4 rounded-2xl bg-white/5 border border-white/10">
                <div className="w-14 h-14 rounded-xl bg-primary/15 border border-primary/20 flex items-center justify-center flex-shrink-0">
                  <Icon className="text-primary" size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-1">{s.title}</h3>
                  <p className="text-sm opacity-70 leading-relaxed">{s.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
