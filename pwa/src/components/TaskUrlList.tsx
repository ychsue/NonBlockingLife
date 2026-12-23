import { ExternalA } from "./ExternalA";
import { parseTaskUrls } from "../utils/taskUrlUtils";

interface TaskUrlListProps {
  value?: string;
  className?: string;
}

export function TaskUrlList({ value, className = "" }: TaskUrlListProps) {
  const parsed = parseTaskUrls(value);
  if (parsed.links.length === 0) return null;

  return (
    <div className={`space-y-2 ${className}`}>
      {parsed.links.map((link, index) => (
        <ExternalA
          key={`${link.href}-${index}`}
          href={link.href}
          title={link.href}
          className="block truncate rounded border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800 hover:bg-blue-100"
        >
          {link.label}
        </ExternalA>
      ))}
      {parsed.issues.length > 0 && (
        <p className="whitespace-pre-wrap text-xs text-amber-700">
          {parsed.issues.join("\n")}
        </p>
      )}
    </div>
  );
}
