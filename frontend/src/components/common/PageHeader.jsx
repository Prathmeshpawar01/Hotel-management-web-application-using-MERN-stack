import ImageWithFallback from './ImageWithFallback';

/** Top banner for inner pages: a photo strip with the page title. */
export default function PageHeader({ title, intro, image }) {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      {image && (
        <ImageWithFallback
          src={image}
          alt=""
          loading="eager"
          className="absolute inset-0 h-full w-full opacity-35"
        />
      )}
      <div className="container-page relative py-14 sm:py-20">
        <h1 className="max-w-3xl text-4xl leading-tight sm:text-5xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-base text-white/85 sm:text-lg">{intro}</p>}
      </div>
    </section>
  );
}
