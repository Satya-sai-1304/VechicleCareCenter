import { ShieldCheck, Bell, FileText, ExternalLink } from "lucide-react";

const features = [
  {
    icon: ShieldCheck,
    title: "Policy Tracking",
    description: "View active policies, coverage details & premium info in one place.",
  },
  {
    icon: Bell,
    title: "Renewal Reminders",
    description: "Never miss a renewal. Get timely alerts before your policy expires.",
  },
  {
    icon: FileText,
    title: "Claim Initiation",
    description: "Start a claim directly from the app. Upload photos & documents instantly.",
  },
  {
    icon: ExternalLink,
    title: "No Redirection",
    description: "Everything happens inside the app. No third-party redirects or confusion.",
  },
];

const InsuranceSection = () => {
  return (
    <section id="insurance" className="section-padding bg-background">
      <div className="container mx-auto">
        <div className="text-center mb-14">
          <p className="text-primary font-semibold text-sm uppercase tracking-wider mb-2">Insurance</p>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">
            Insurance, <span className="gradient-orange-text">Simplified.</span>
          </h2>
          <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
            Manage your vehicle insurance end-to-end without leaving the app.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map(({ icon: Icon, title, description }) => (
            <div key={title} className="card-service text-center">
              <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-4">
                <Icon className="text-accent-foreground" size={26} />
              </div>
              <h3 className="font-bold text-card-foreground mb-2">{title}</h3>
              <p className="text-muted-foreground text-sm">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default InsuranceSection;
