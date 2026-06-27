import { useState } from "react";
import { useTranslation } from "react-i18next";

const FaqItem = ({ q, a, defaultOpen }) => {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className={`faq-item ${open ? "open" : ""}`} onClick={() => setOpen((o) => !o)}>
      <div className="faq-q">{q}<span className="faq-arrow">▼</span></div>
      <div className="faq-a">{a}</div>
    </div>
  );
};

const FaqPage = () => {
  const { t } = useTranslation();
  const groups = [
    {
      title: t("p5.faq.g1Title"),
      color: "var(--green)",
      items: [
        { q: t("p5.faq.g1q1"), a: t("p5.faq.g1a1") },
        { q: t("p5.faq.g1q2"), a: t("p5.faq.g1a2") },
        { q: t("p5.faq.g1q3"), a: t("p5.faq.g1a3") },
        { q: t("p5.faq.g1q4"), a: t("p5.faq.g1a4") },
      ],
    },
    {
      title: t("p5.faq.g2Title"),
      color: "var(--gold)",
      items: [
        { q: t("p5.faq.g2q1"), a: t("p5.faq.g2a1") },
        { q: t("p5.faq.g2q2"), a: t("p5.faq.g2a2") },
        { q: t("p5.faq.g2q3"), a: t("p5.faq.g2a3") },
      ],
    },
  ];

  return (
    <div>
      <div className="page-hero">
        <div className="page-inner">
          <div style={{ fontFamily: "var(--head)", fontSize: 32, fontWeight: 900 }}>{t("p5.faq.title")}</div>
          <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>{t("p5.faq.sub")}</div>
        </div>
      </div>
      <div className="wrap" style={{ maxWidth: 760 }}>
        {groups.map((group, gi) => (
          <div key={group.title} style={{ marginBottom: 20 }}>
            <div style={{ fontFamily: "var(--head)", fontSize: 14, fontWeight: 800, color: "var(--text2)", letterSpacing: ".4px", textTransform: "uppercase", marginBottom: 12, borderLeft: `3px solid ${group.color}`, paddingLeft: 10 }}>
              {group.title}
            </div>
            {group.items.map((it, i) => (
              <FaqItem key={it.q} q={it.q} a={it.a} defaultOpen={gi === 0 && i === 0} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export default FaqPage;
