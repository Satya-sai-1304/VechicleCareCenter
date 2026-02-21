import { Wrench, Zap, Shield, Car, Gauge, Droplets, LucideIcon } from "lucide-react";

export interface Service {
  title: string;
  description: string;
  price: string;
  icon: LucideIcon;
}

export interface Review {
  name: string;
  review: string;
  rating: number;
  service: string;
  location: string;
}

export interface Step {
  step: number;
  title: string;
  description: string;
}

export const services: Service[] = [
  {
    title: "Engine Diagnostics",
    description: "Advanced computerized testing to identify and fix engine performance issues.",
    price: "From $89",
    icon: Wrench,
  },
  {
    title: "Brake Service",
    description: "Complete brake inspection, pad replacement, and rotor resurfacing.",
    price: "From $129",
    icon: Shield,
  },
  {
    title: "Oil Change",
    description: "Premium synthetic oil change including filter replacement and fluid top-off.",
    price: "From $59",
    icon: Droplets,
  },
  {
    title: "Battery Check",
    description: "Comprehensive battery health assessment and charging system testing.",
    price: "From $49",
    icon: Zap,
  },
  {
    title: "Tire Rotation",
    description: "Professional tire rotation and balance to ensure even wear and safety.",
    price: "From $69",
    icon: Car,
  },
  {
    title: "Performance Tune",
    description: "Fine-tuning your vehicle for optimal fuel efficiency and power delivery.",
    price: "From $149",
    icon: Gauge,
  },
];

export const reviews: Review[] = [
  {
    name: "Michael Chen",
    review: "The best auto service I've ever experienced. Their diagnostic tools are top-notch and the staff is very transparent about costs.",
    rating: 5,
    service: "Engine Diagnostics",
    location: "Downtown",
  },
  {
    name: "Sarah Williams",
    review: "I always bring my car here for brake service. They're quick, professional, and I feel much safer on the road.",
    rating: 5,
    service: "Brake Service",
    location: "Westside",
  },
  {
    name: "David Miller",
    review: "Fast oil change and great customer service. They even noticed a small leak I wasn't aware of.",
    rating: 4,
    service: "Oil Change",
    location: "East End",
  },
];

export const steps: Step[] = [
  {
    step: 1,
    title: "Book Online",
    description: "Select your service and pick a convenient time slot that works for you.",
  },
  {
    step: 2,
    title: "Drop Off",
    description: "Bring your car to our service center or use our valet pickup service.",
  },
  {
    step: 3,
    title: "Get it Fixed",
    description: "Our certified mechanics will handle the rest with precision and care.",
  },
];

export const documents = [];
