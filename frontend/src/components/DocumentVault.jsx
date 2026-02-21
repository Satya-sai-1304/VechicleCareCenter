import { FileText, Battery, CircleDot, ShieldCheck, Cloud } from "lucide-react";

const docs = [
  { icon: FileText, title: "Service Invoices", desc: "All past service records stored digitally" },
  { icon: Battery, title: "Battery Warranty", desc: "Digital warranty with expiry reminders" },
  { icon: CircleDot, title: "Tire Warranty", desc: "OEM tire warranty documentation" },
  { icon: ShieldCheck, title: "Insurance Policy", desc: "Active policy with renewal tracking" },
];

const DocumentVault = () => {
  return (
    <section className="section-padding section-dark">
      <div className="container mx-auto">
        <div className="text-center mb-14">
          <p className="text-primary font-semibold text-sm uppercase tracking-wider mb-2">Document Vault</p>
          <h2 className="text-3xl md:text-4xl font-bold">
            Your Vehicle's <span className="gradient-orange-text">Digital Locker</span>
          </h2>
          <p className="mt-3 max-w-xl mx-auto opacity-70">
            All your vehicle documents — invoices, warranties, policies — securely stored in the cloud.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {docs.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl p-6 border border-primary/10 hover:border-primary/30 transition-all duration-300 hover:-translate-y-1 group"
              style={{ background: "hsl(220, 50%, 14%)" }}
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <Icon className="text-primary" size={22} />
              </div>
              <h3 className="font-bold mb-1">{title}</h3>
              <p className="text-sm opacity-60">{desc}</p>
            </div>
          ))}
        </div>

        <div className="text-center mt-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
            <Cloud className="text-primary" size={16} />
            <span className="text-sm font-medium text-primary">Secured with encrypted cloud storage</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DocumentVault;
