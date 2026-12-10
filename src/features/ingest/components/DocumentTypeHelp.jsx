import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import { DOCUMENT_TYPE_GUIDE } from "../data/documentTypes";

/**
 * User-facing guide to the OCR templates.
 *
 * It explains what each template extracts and what approval creates. It does
 * not replace the review step: extracted values must always be checked against
 * the original document before approving.
 */
const DocumentTypeHelp = ({ activeType, onSelectType, onClose }) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DOCUMENT_TYPE_GUIDE;
    return DOCUMENT_TYPE_GUIDE.filter((item) => {
      const text = [
        item.type,
        t(`ingest.help.types.${item.slug}`),
        t(item.purposeKey),
        t(item.extractsKey),
        t(item.approvalKey),
      ]
        .join(" ")
        .toLowerCase();
      return text.includes(q);
    });
  }, [query, t]);

  return (
    <Card>
      <CardHead
        title={t("ingest.help.title", "Document template guide")}
        right={
          <button
            type="button"
            className="dash-btn dash-btn-o text-xs"
            onClick={onClose}
          >
            {t("ingest.help.close", "Close guide")}
          </button>
        }
      />
      <CardBody>
        <p className="text-xs mb-3" style={{ color: "var(--text2)" }}>
          {t(
            "ingest.help.intro",
            "Choose the template that matches the document. The system extracts the data for you, but you must review it before approving.",
          )}
        </p>

        <input
          className="dash-input w-full mb-3"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(
            "ingest.help.search",
            "Search templates: player, match, referee…",
          )}
          aria-label={t("ingest.help.searchLabel", "Search document templates")}
        />

        {items.length === 0 ? (
          <p className="text-xs" style={{ color: "var(--text3)" }}>
            {t("ingest.help.noResults", "No template matches your search.")}
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {items.map((item) => {
              const selected = activeType === item.type;
              return (
                <article
                  key={item.type}
                  className="rounded-md p-3"
                  style={{
                    background: selected
                      ? "rgba(59,130,246,.08)"
                      : "var(--card2)",
                    border: `1px solid ${selected ? "var(--blue, #3b82f6)" : "var(--border)"}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className="text-sm font-semibold"
                      style={{ color: "var(--text1)" }}
                    >
                      <span aria-hidden="true">{item.icon} </span>
                      {t(`ingest.help.types.${item.slug}`)}
                    </h3>
                    {item.uploadable === false ? (
                      <span className="text-xs shrink-0" style={{ color: "var(--text3)" }}>
                        {t("ingest.help.reclassifyOnly", "Reclassify only")}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="dash-btn dash-btn-o text-xs shrink-0"
                        onClick={() => onSelectType?.(item.type)}
                      >
                        {t("ingest.help.useTemplate", "Use this template")}
                      </button>
                    )}
                  </div>

                  <dl className="mt-2 flex flex-col gap-2 text-xs">
                    <div>
                      <dt
                        className="font-semibold"
                        style={{ color: "var(--text1)" }}
                      >
                        {t("ingest.help.whenToUse", "When to use it")}
                      </dt>
                      <dd style={{ color: "var(--text2)" }}>
                        {t(item.purposeKey)}
                      </dd>
                    </div>
                    <div>
                      <dt
                        className="font-semibold"
                        style={{ color: "var(--text1)" }}
                      >
                        {t("ingest.help.whatExtracts", "What it extracts")}
                      </dt>
                      <dd style={{ color: "var(--text2)" }}>
                        {t(item.extractsKey)}
                      </dd>
                    </div>
                    <div>
                      <dt
                        className="font-semibold"
                        style={{ color: "var(--text1)" }}
                      >
                        {t("ingest.help.whatApproves", "What approval does")}
                      </dt>
                      <dd style={{ color: "var(--text2)" }}>
                        {t(item.approvalKey)}
                      </dd>
                    </div>
                    <div>
                      <dt
                        className="font-semibold"
                        style={{ color: "var(--text1)" }}
                      >
                        {t("ingest.help.tip", "Tip")}
                      </dt>
                      <dd style={{ color: "var(--text3)" }}>
                        {t(item.tipKey)}
                      </dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        )}

        <p className="text-xs mt-3" style={{ color: "var(--text3)" }}>
          {t(
            "ingest.help.reviewReminder",
            "Remember: OCR/AI can make mistakes. Compare the extracted data with the original before approving, especially names, dates, scores and shirt numbers.",
          )}
        </p>
        <p className="text-xs mt-2" style={{ color: "var(--text3)" }}>
          {t(
            "ingest.help.limits",
            "Accepted: JPG, PNG, PDF, XLSX, XLS, TXT, MD, CSV, DOC and DOCX. Up to 10 files per document and 10 MB total.",
          )}
        </p>
      </CardBody>
    </Card>
  );
};

DocumentTypeHelp.propTypes = {
  activeType: PropTypes.string,
  onSelectType: PropTypes.func,
  onClose: PropTypes.func,
};

export default DocumentTypeHelp;
