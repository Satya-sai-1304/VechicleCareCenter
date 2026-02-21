import { useState } from "react";
import { Star, ChevronLeft, ChevronRight } from "lucide-react";
import { reviews } from "@/data/services";

const CustomerReviews = () => {
  const [current, setCurrent] = useState(0);

  if (!reviews || reviews.length === 0) {
    return null;
  }

  const next = () => setCurrent((prev) => (prev + 1) % reviews.length);
  const prev = () => setCurrent((prev) => (prev - 1 + reviews.length) % reviews.length);

  return (
    <section className="section-padding bg-background">
      <div className="container mx-auto">
        <div className="text-center mb-14">
          <p className="text-primary font-semibold text-sm uppercase tracking-wider mb-2">Testimonials</p>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">
            Trusted by <span className="gradient-orange-text">Car Owners</span>
          </h2>
        </div>

        <div className="max-w-2xl mx-auto">
          <div className="card-service p-8 md:p-10 text-center relative">
            <div className="flex justify-center gap-1 mb-4">
              {Array.from({ length: reviews[current].rating }).map((_, i) => (
                <Star key={i} className="text-primary fill-primary" size={20} />
              ))}
              {Array.from({ length: 5 - reviews[current].rating }).map((_, i) => (
                <Star key={i} className="text-muted" size={20} />
              ))}
            </div>
            <p className="text-foreground text-lg mb-6 italic leading-relaxed">
              "{reviews[current].review}"
            </p>
            <p className="font-bold text-foreground">{reviews[current].name}</p>
            <p className="text-sm text-muted-foreground">
              {reviews[current].service} • {reviews[current].location}
            </p>
          </div>

          <div className="flex justify-center gap-4 mt-6">
            <button
              onClick={prev}
              className="w-10 h-10 rounded-full border border-border flex items-center justify-center hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="flex items-center gap-2">
              {reviews.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    i === current ? "bg-primary w-6" : "bg-muted"
                  }`}
                />
              ))}
            </div>
            <button
              onClick={next}
              className="w-10 h-10 rounded-full border border-border flex items-center justify-center hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CustomerReviews;
