import { useTranslation } from "react-i18next";

const TermsPage = () => {
  const { t } = useTranslation();
  const sections = [
    { title: t("p5.terms.s1t"), body: [t("p5.terms.s1p1"), t("p5.terms.s1p2")] },
    { title: t("p5.terms.s2t"), body: [t("p5.terms.s2p1"), t("p5.terms.s2p2")] },
    { title: t("p5.terms.s3t"), body: [t("p5.terms.s3p1"), t("p5.terms.s3p2")] },
    { title: t("p5.terms.s4t"), body: [t("p5.terms.s4p1")] },
    { title: t("p5.terms.s5t"), body: [t("p5.terms.s5p1")] },
    { title: t("p5.terms.s6t"), body: [t("p5.terms.s6p1")] },
  ];

  return (
    <div>
      <div className="page-hero">
        <div className="page-inner">
          <div style={{ fontFamily: "var(--head)", fontSize: 32, fontWeight: 900 }}>{t("p5.terms.title")}</div>
          <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>{t("p5.terms.sub")}</div>
        </div>
      </div>
      <div className="wrap" style={{ maxWidth: 800 }}>
        {sections.map((s) => (
          <div className="terms-section" key={s.title}>
            <div className="ts-title">{s.title}</div>
            <div className="ts-body">{s.body.map((p, i) => <p key={i}>{p}</p>)}</div>
          </div>
        ))}
        <div className="terms-section">
          <div className="ts-title">{t("p5.terms.s7t")}</div>
          <div className="ts-body"><p>{t("p5.terms.s7p1pre")}<span className="blue">legal@fas-africa.com</span></p></div>
        </div>
      </div>
    </div>
  );
};

export default TermsPage;
