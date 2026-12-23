import { useAppStore } from "../store/appStore";
import { openTaskUrl, parseTaskUrls } from "../utils/taskUrlUtils";

interface ExternalAProps {
  href: string;
  children: React.ReactNode;
  target?: string;
  rel?: string;
  className?: string;
  "data-tour"?: string;
  title?: string;
  onTouchStart?: (event: React.TouchEvent<HTMLAnchorElement>) => void;
  onTouchEnd?: (event: React.TouchEvent<HTMLAnchorElement>) => void;
  onTouchMove?: (event: React.TouchEvent<HTMLAnchorElement>) => void;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  disabled?: boolean;
}

export function ExternalA({
  href,
  children,
  target,
  rel,
  onClick,
  ...rest
}: ExternalAProps) {
  const capabilitiesAndKind = useAppStore((state) => state.capabilitiesAndKind);
  const canOpenExternal =
    capabilitiesAndKind.capabilities.includes("openUrlByHost") ||
    capabilitiesAndKind.capabilities.includes("openExternal"); // openExternal 未來要拿掉
  const parsed = parseTaskUrls(href);
  const isSingleDirectLink =
    !parsed.isMarkdown &&
    parsed.links.length === 1 &&
    parsed.issues.length === 0;
  const linkHref = isSingleDirectLink ? parsed.links[0].href : undefined;

  return (
    <a
      href={canOpenExternal ? undefined : linkHref}
      onClick={(event) => {
        if (rest.disabled) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
        if (event.defaultPrevented) return;

        if (canOpenExternal || !isSingleDirectLink) {
          event.preventDefault();
          const shouldOpenNewTab =
            target === "_blank" ||
            href.includes("?open_external=true") ||
            href.includes("&open_external=true");
          void openTaskUrl(href, shouldOpenNewTab);
          return false;
        }
        event.stopPropagation();
      }}
      target={target ?? "_blank"}
      rel={rel ?? "noopener noreferrer"}
      {...rest}
      aria-disabled={rest.disabled}
    >
      {children}
    </a>
  );
}
