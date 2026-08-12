import type { ImgHTMLAttributes } from 'react'

type DeferredImageProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  'decoding' | 'fetchPriority' | 'loading' | 'src'
> & {
  src: string
}

export function DeferredImage({ alt = '', className, src, ...props }: DeferredImageProps) {
  return (
    <span aria-hidden={alt ? undefined : true} className="relative block size-full overflow-hidden">
      <span data-slide-media-skeleton />
      <img
        alt={alt}
        className={className}
        data-deferred-src={src}
        data-slide-deferred-image-src={src}
        data-slide-deferred-image
        decoding="async"
        fetchPriority="low"
        loading="lazy"
        {...props}
      />
    </span>
  )
}
