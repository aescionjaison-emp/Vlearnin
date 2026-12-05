import React from "react";

export function withTrailingSlash(href: string): string {
  if (!href || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("#")) {
    return href;
  }
  const [pathAndQuery, hash] = href.split("#");
  const [path, query] = pathAndQuery.split("?");
  const normalizedPath =
    path === "/" || path.endsWith("/") || /\.[a-z0-9]+$/i.test(path)
      ? path
      : `${path}/`;
  return `${normalizedPath}${query ? `?${query}` : ""}${hash ? `#${hash}` : ""}`;
}

export function SafeLink({
  href,
  prefetch: _prefetch,
  children,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  prefetch?: boolean;
}) {
  return (
    <a href={withTrailingSlash(href)} {...rest}>
      {children}
    </a>
  );
}

export default SafeLink;
