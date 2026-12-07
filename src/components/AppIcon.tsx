import {
  Backpack,
  BookOpen,
  Calendar,
  Coffee,
  Droplets,
  Dumbbell,
  Footprints,
  GraduationCap,
  Heart,
  Sun,
  Utensils,
} from 'lucide-react';

interface AppIconProps {
  name: string;
  className?: string;
}

export function AppIcon({ name, className = 'w-5 h-5' }: AppIconProps) {
  switch (name) {
    case 'self_improvement':
      return <Heart className={className} />;
    case 'shower':
      return <Droplets className={className} />;
    case 'restaurant':
    case 'skillet':
      return <Utensils className={className} />;
    case 'menu_book':
      return <BookOpen className={className} />;
    case 'fitness_center':
      return <Dumbbell className={className} />;
    case 'spa':
      return <Sun className={className} />;
    case 'school':
      return <GraduationCap className={className} />;
    case 'directions_run':
    case 'sprint':
      return <Footprints className={className} />;
    case 'coffee':
    case 'blender':
      return <Coffee className={className} />;
    case 'backpack':
      return <Backpack className={className} />;
    case 'edit_calendar':
      return <Calendar className={className} />;
    default:
      return <Sun className={className} />;
  }
}
