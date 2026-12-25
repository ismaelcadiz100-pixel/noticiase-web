import {
  Zap, Flame, Shield, Eye, Landmark, Globe, TrendingUp, Cpu, Trophy, Atom,
  Heart, Microscope, Rocket, Sun, Leaf, Music, Car, AlertTriangle, Plane,
  Utensils, BookOpen, Bitcoin, Shirt, Briefcase, Home, Wheat, Newspaper, Sparkles,
} from "lucide-react";

const MAP = {
  Zap, Flame, Shield, Eye, Landmark, Globe, TrendingUp, Cpu, Trophy, Atom,
  Heart, Microscope, Rocket, Sun, Leaf, Music, Car, AlertTriangle, Plane,
  Utensils, BookOpen, Bitcoin, Shirt, Briefcase, Home, Wheat, Sparkles,
};

export function SectionIcon({ name, className = "w-4 h-4", style }) {
  const Icon = MAP[name] || Newspaper;
  return <Icon className={className} style={style} aria-hidden="true" />;
}
