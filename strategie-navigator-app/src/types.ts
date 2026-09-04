import { LucideIcon } from "lucide-react";

export interface ProcessStep {
  id: number;
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
}

export interface FAQ {
  question: string;
  answer: string;
}

declare module "canvas-confetti";
