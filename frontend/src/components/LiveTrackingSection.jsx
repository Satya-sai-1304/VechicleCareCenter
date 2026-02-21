import { MapPin, Route, Clock, Activity } from "lucide-react";
import trackingPhone from "@/assets/tracking-phone.png";

const features = [
  { icon: MapPin, label: "Real-time vehicle location" },
  { icon: Route, label: "Route visibility" },
  { icon: Clock, label: "ETA tracking" },
  { icon: Activity, label: "Service stage updates" },
];

const statusChips = ["Pickup", "In Transit", "In Service", "Delivered"];

const LiveTrackingSection = () => {
  return (
    <section id="tracking" className="section-padding bg-background relative overflow-hidden">
      {/* Subtle gradient bg */}
      <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-accent/50 to-transparent pointer-events-none" />

      <div className="container mx-auto relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Phone mockup */}
          <div className="flex justify-center">
            <img
              src={trackingPhone}
              alt="Live tracking app"
              className="w-64 md:w-80 drop-shadow-2xl animate-float"
            />
          </div>

          {/* Features */}
          <div>
            <p className="text-primary font-semibold text-sm uppercase tracking-wider mb-2">Live Tracking</p>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
              Know Where Your Car Is. <span className="gradient-orange-text">Always.</span>
            </h2>
            <p className="text-muted-foreground mb-8 max-w-md">
              Track your vehicle in real-time from pickup to delivery. Get stage-by-stage updates with full transparency.
            </p>

            <div className="space-y-4 mb-8">
              {features.map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
                    <Icon className="text-accent-foreground" size={20} />
                  </div>
                  <span className="font-medium text-foreground">{label}</span>
                </div>
              ))}
            </div>

            {/* Status chips */}
            <div className="flex flex-wrap gap-2">
              {statusChips.map((chip, i) => (
                <span
                  key={chip}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold ${
                    i === 2
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LiveTrackingSection;
