import { useState, useEffect } from "react";
import { Battery, CircleDot, ShieldCheck, Zap } from "lucide-react";

const TiresBatterySection = () => {
  const [minutes, setMinutes] = useState(59);
  const [seconds, setSeconds] = useState(59);

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((prev) => {
        if (prev === 0) {
          setMinutes((m) => (m === 0 ? 59 : m - 1));
          return 59;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="section-padding section-dark">
      <div className="container mx-auto">
        <div className="text-center mb-14">
          <p className="text-primary font-semibold text-sm uppercase tracking-wider mb-2">Tires & Battery</p>
          <h2 className="text-3xl md:text-4xl font-bold">
            OEM Quality. <span className="gradient-orange-text">Lightning Fast.</span>
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Countdown */}
          <div className="rounded-2xl p-8 text-center border border-primary/20" style={{ background: "hsl(220, 50%, 14%)" }}>
            <Zap className="text-primary mx-auto mb-4" size={36} />
            <h3 className="font-bold text-lg mb-2">60-Min Battery Replacement</h3>
            <div className="flex items-center justify-center gap-2 my-6">
              <div className="bg-primary/20 rounded-xl px-4 py-3">
                <span className="text-3xl font-bold text-primary">{String(minutes).padStart(2, "0")}</span>
              </div>
              <span className="text-2xl font-bold text-primary animate-count-down">:</span>
              <div className="bg-primary/20 rounded-xl px-4 py-3">
                <span className="text-3xl font-bold text-primary">{String(seconds).padStart(2, "0")}</span>
              </div>
            </div>
            <p className="text-sm opacity-70">Average replacement time</p>
          </div>

          {/* OEM suggestions */}
          <div className="rounded-2xl p-8 border border-primary/20" style={{ background: "hsl(220, 50%, 14%)" }}>
            <CircleDot className="text-primary mb-4" size={36} />
            <h3 className="font-bold text-lg mb-3">Auto OEM Detection</h3>
            <p className="text-sm opacity-70 mb-4">
              Our system auto-detects your vehicle model and recommends the exact OEM-grade tires and batteries.
            </p>
            <div className="space-y-2">
              {["Exact model match", "Brand recommendations", "Price comparison"].map((item) => (
                <div key={item} className="flex items-center gap-2 text-sm">
                  <Battery className="text-primary" size={14} />
                  <span className="opacity-80">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Digital warranty */}
          <div className="rounded-2xl p-8 border border-primary/20" style={{ background: "hsl(220, 50%, 14%)" }}>
            <ShieldCheck className="text-primary mb-4" size={36} />
            <h3 className="font-bold text-lg mb-3">Digital Warranty</h3>
            <p className="text-sm opacity-70 mb-4">
              All warranties stored digitally. Get notified before expiry. No paper hassle.
            </p>
            <div className="mt-6 p-4 rounded-xl bg-primary/10 border border-primary/20">
              <p className="text-xs text-primary font-semibold">WARRANTY ACTIVE</p>
              <p className="text-sm font-medium mt-1">Battery: Amaron 65AH</p>
              <p className="text-xs opacity-60 mt-1">Expires: Dec 2027</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TiresBatterySection;
