'use client';

import Link from 'next/link';
import { forwardRef } from 'react';
import { Button as BaseButton, type ButtonProps as BaseButtonProps } from '@apartments/design-system';

export type ButtonProps = BaseButtonProps;

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  (props, ref) => (
    <BaseButton
      ref={ref}
      {...props}
      LinkComponent={
        props.href
          ? ({ href, children, className }) => (
              <Link href={href} className={className}>
                {children}
              </Link>
            )
          : undefined
      }
    />
  )
);

Button.displayName = 'Button';

export { buttonVariants } from '@apartments/design-system';
