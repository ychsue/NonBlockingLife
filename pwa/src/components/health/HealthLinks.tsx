import { useState } from "react";
import { ExternalA } from "../ExternalA";
import { parseHealthLinks } from "../../utils/healthLinks";
import { useHealthText } from "./healthText";

export function HealthLinksInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useHealthText();
  const parsed = parseHealthLinks(value);
  return (
    <label className="block text-sm">
      {label}{t("optionalLinks")}
      {value && (parsed.isMarkdown || parsed.links.length <= 1) && (
        <ExternalA
          key={value}
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-base hover:opacity-70"
          title={value}
        >
          🔗
        </ExternalA>
      )}
      {!parsed.isMarkdown && parsed.links.length > 1 && parsed.links.map((link, index) => (
        <ExternalA
          key={`${link.href}-${index}`}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => event.stopPropagation()}
          className="ml-1 text-base hover:opacity-70"
          title={link.href}
        >
          🔗
        </ExternalA>
      ))}
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 block min-h-20 w-full rounded-lg border border-gray-300 px-3 py-2"
        placeholder={t("linkPlaceholder")}
      />
      <span className="mt-1 block text-xs text-gray-500">
        {t("externalWarning")}
      </span>
    </label>
  );
}

function HealthLink({ url, label }: { url: string; label: string }) {
  const t = useHealthText();
  const [preview, setPreview] = useState(false);
  const [failed, setFailed] = useState(false);
  const canPreview = /^https?:\/\//i.test(url);
  return (
    <li className="min-w-0 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <ExternalA href={url} className="break-all text-blue-700 underline">
          {label}
        </ExternalA>
        {canPreview && <button
          type="button"
          className="shrink-0 rounded border border-gray-200 px-2 py-1 text-xs"
          onClick={() => {
            setFailed(false);
            setPreview(!preview);
          }}
        >
          {preview ? t("hideImage") : t("previewImage")}
        </button>}
      </div>
      {preview && (
        failed ? (
          <p role="alert" className="mt-1 text-xs text-red-700">
            {t("imageFailed")}
          </p>
        ) : (
          <img
            src={url}
            alt={t("imageAlt")}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="mt-2 max-h-80 max-w-full rounded"
          />
        )
      )}
    </li>
  );
}

export function HealthLinksList({ urls }: { urls?: string[] }) {
  const t = useHealthText();
  if (!urls?.length) return null;
  const value = urls.join("\n");
  const parsed = parseHealthLinks(value);
  return (
    <div className="mt-2">
      {parsed.isMarkdown && parsed.links.length > 1 && (
        <ExternalA href={value} className="text-sm text-blue-700 underline">
          {t("chooseLink")}
        </ExternalA>
      )}
      <ul className="space-y-2">
        {parsed.links.map((link, index) => (
          <HealthLink key={`${link.href}-${index}`} url={link.href} label={link.label} />
        ))}
      </ul>
      {parsed.issues.length > 0 && (
        <p role="alert" className="whitespace-pre-wrap text-xs text-red-700">
          {parsed.issues.join("\n")}
        </p>
      )}
    </div>
  );
}
