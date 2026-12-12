/**
 * The xlrAID wordmark. It is a supplied bitmap with its own letterforms, never set in a typeface:
 * navy `xlr` and `D`, the gradient on `AI`. The reversed variant is used on the navy (dark) surface.
 */
export function Wordmark() {
  return (
    <picture className="wordmark">
      <source srcSet="/brand/logo-reversed.webp" media="(prefers-color-scheme: dark)" />
      <img src="/brand/logo.webp" alt="xlrAID" width={480} height={122} />
    </picture>
  );
}
