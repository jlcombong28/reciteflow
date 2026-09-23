import { sanitizeHtml } from '@/lib/htmlUtils';

const VARIANTS = {
  card: '[&_img]:max-w-[160px] [&_img]:rounded-md [&_img]:my-2 [&_img]:h-auto [&_img]:inline-block',
  canvas: '[&_img]:max-w-[240px] [&_img]:rounded-lg [&_img]:my-2 [&_img]:h-auto [&_img]:inline-block',
  fullscreen: '[&_img]:max-w-[420px] [&_img]:rounded-lg [&_img]:my-3 [&_img]:h-auto [&_img]:inline-block',
  test: '[&_img]:max-w-[300px] [&_img]:rounded-lg [&_img]:my-2 [&_img]:h-auto [&_img]:inline-block',
  review: '[&_img]:max-w-[200px] [&_img]:rounded-md [&_img]:my-1 [&_img]:h-auto [&_img]:inline-block',
};

export default function RichText({ html, variant = 'card', className = '' }) {
  const safe = sanitizeHtml(html);
  return (
    <div
      className={`rich-content [&_p]:my-1 [&_p]:leading-snug [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 break-words ${VARIANTS[variant] || VARIANTS.card} ${className}`}
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}