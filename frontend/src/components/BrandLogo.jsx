import React from 'react';
import { cn } from '@/lib/utils';
import { BRAND_LOGO_PNG_SRC, BRAND_LOGO_ON_DARK_SRC } from '@/lib/brand';

/** HX Capital Fondsmanagement lockup — light and on-dark variants. */
export default function BrandLogo({
  alt = 'HX Capital Fondsmanagement',
  className,
  imgClassName,
  variant = 'auto',
  ...props
}) {
  const imgCls = cn('w-auto max-w-full object-contain object-left overflow-visible', imgClassName);

  if (variant === 'onDark') {
    return <img src={BRAND_LOGO_ON_DARK_SRC} alt={alt} className={cn(imgCls, className)} {...props} />;
  }

  if (variant === 'light' || variant === 'png') {
    return <img src={BRAND_LOGO_PNG_SRC} alt={alt} className={cn(imgCls, className)} {...props} />;
  }

  return (
    <>
      <img src={BRAND_LOGO_PNG_SRC} alt={alt} className={cn(imgCls, 'dark:hidden', className)} {...props} />
      <img src={BRAND_LOGO_ON_DARK_SRC} alt={alt} aria-hidden="true" className={cn(imgCls, 'hidden dark:block', className)} />
    </>
  );
}
