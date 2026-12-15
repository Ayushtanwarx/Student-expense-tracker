import {
  BookOpen,
  Bus,
  Coffee,
  Dumbbell,
  Film,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Music,
  Package,
  Plane,
  Shirt,
  ShoppingBag,
  Smartphone,
  Utensils,
} from 'lucide-react';
import React from 'react';
import { CategoryIconKey } from '../types/expense';

/**
 * Renders a Lucide icon corresponding to a category's stored icon key.
 */
export const CategoryIcon: React.FC<{
  icon: CategoryIconKey;
  className?: string;
}> = ({ icon, className = 'w-4 h-4' }) => {
  switch (icon) {
    case 'utensils':
      return <Utensils className={className} />;
    case 'bus':
      return <Bus className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'film':
      return <Film className={className} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'dumbbell':
      return <Dumbbell className={className} />;
    case 'plane':
      return <Plane className={className} />;
    case 'gift':
      return <Gift className={className} />;
    case 'graduation-cap':
      return <GraduationCap className={className} />;
    case 'shirt':
      return <Shirt className={className} />;
    case 'package':
    default:
      return <Package className={className} />;
  }
};
