import { Button as CRMButton } from '@/components/ui/button';
import type { ComponentProps } from 'react';

type CRMButtonProps = ComponentProps<typeof CRMButton>;
type LegacyVariant = 'primary' | 'secondary' | 'subtle' | 'ghost' | 'danger';
type LegacySize = 'sm' | 'md' | 'lg' | 'icon';

export type ButtonProps = Omit<CRMButtonProps, 'variant' | 'size'> & {
  variant?: LegacyVariant;
  size?: LegacySize;
};

const variantMap: Record<LegacyVariant, NonNullable<CRMButtonProps['variant']>> = {
  primary: 'default',
  secondary: 'outline',
  subtle: 'secondary',
  ghost: 'ghost',
  danger: 'destructive',
};

const sizeMap: Record<LegacySize, NonNullable<CRMButtonProps['size']>> = {
  sm: 'sm',
  md: 'default',
  lg: 'lg',
  icon: 'icon',
};

/** Compatibility adapter: existing pre-invoice actions now use the CRM's shared button system. */
export function Button({ variant = 'primary', size = 'md', ...props }: ButtonProps) {
  return <CRMButton variant={variantMap[variant]} size={sizeMap[size]} {...props} />;
}
