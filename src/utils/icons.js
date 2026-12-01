import React from 'react';
import {
  ArrowRightLeft,
  Award,
  Baby,
  BookMarked,
  BookOpen,
  BookmarkCheck,
  Building2,
  Calendar,
  Clock,
  Compass,
  Cpu,
  Feather,
  FileText,
  FlaskConical,
  Globe,
  GraduationCap,
  Headphones,
  Heart,
  History,
  Landmark,
  Laptop,
  Layers,
  Library,
  Lightbulb,
  Microscope,
  Newspaper,
  Palette,
  Scale,
  ScrollText,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Zap
} from 'lucide-react';

export const ICON_MAP = {
  BookOpen,
  BookMarked,
  BookmarkCheck,
  Library,
  Compass,
  Cpu,
  Search,
  Lightbulb,
  GraduationCap,
  FlaskConical,
  Feather,
  History,
  ScrollText,
  Globe,
  ArrowRightLeft,
  Sparkles,
  Clock,
  Headphones,
  Laptop,
  Building2,
  Landmark,
  Award,
  Users,
  Baby,
  Microscope,
  Palette,
  Scale,
  ShieldCheck,
  Heart,
  Star,
  Calendar,
  FileText,
  Newspaper,
  Layers,
  Zap
};

export const ICON_NAMES = Object.keys(ICON_MAP);

export function DynamicIcon({ name, size = 20, strokeWidth = 1.75, className = '' }) {
  const IconComp = ICON_MAP[name] || BookOpen;
  return React.createElement(IconComp, {
    size,
    strokeWidth,
    className,
    'aria-hidden': 'true'
  });
}
