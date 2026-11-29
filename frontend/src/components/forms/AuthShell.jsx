import ImageWithFallback from '../common/ImageWithFallback';

const PHOTO = 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=70';

/** Shared two-column layout for the login and registration pages. */
export default function AuthShell({ title, intro, children, footer }) {
  return (
    <div className="container-page py-10 sm:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-lg border border-line bg-white lg:grid-cols-2">
        <ImageWithFallback src={PHOTO} alt="" className="hidden h-full min-h-[32rem] w-full lg:block" />
        <div className="p-6 sm:p-10">
          <h1 className="text-4xl">{title}</h1>
          {intro && <p className="mt-2 text-muted">{intro}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 border-t border-line pt-6 text-sm text-muted">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
