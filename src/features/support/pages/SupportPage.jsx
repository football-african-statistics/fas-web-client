import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Icon from "../../../components/atoms/Icon";

const fieldStyle = {
  width: "100%", background: "var(--card2)", border: "1px solid var(--border)", borderRadius: 6,
  padding: "9px 12px", color: "var(--text)", fontFamily: "var(--body)", fontSize: 12, outline: "none",
};
const labelStyle = { fontSize: "var(--fs-xs)", color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".4px", marginBottom: 5 };

const SupportPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors, isSubmitSuccessful }, reset } = useForm();

  const onSubmit = () => reset();

  const helpCards = [
    { icon: "📖", name: t("p5.sup.cardGettingStartedName"), sub: t("p5.sup.cardGettingStartedSub") },
    { icon: "👤", name: t("p5.sup.cardAccountName"), sub: t("p5.sup.cardAccountSub") },
    { icon: "📊", name: t("p5.sup.cardDataName"), sub: t("p5.sup.cardDataSub") },
    { icon: "❓", name: t("p5.sup.cardFaqName"), sub: t("p5.sup.cardFaqSub"), to: "/faq" },
  ];

  return (
    <div>
      <div className="page-hero">
        <div className="page-inner">
          <div style={{ fontFamily: "var(--head)", fontSize: 32, fontWeight: 900 }}>{t("p5.sup.title")}</div>
          <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>{t("p5.sup.sub")}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 16px", maxWidth: 420, marginTop: 14 }}>
            <span style={{ fontSize: 14 }}><Icon name="search" size={15} /></span>
            <input style={{ ...fieldStyle, background: "transparent", border: "none", padding: 0, fontSize: 13 }} placeholder={t("p5.sup.searchPlaceholder")} />
          </div>
        </div>
      </div>

      <div className="wrap">
        <div className="grid-4" style={{ marginBottom: 28 }}>
          {helpCards.map((c) => (
            <div key={c.name} className="support-card" onClick={() => c.to && navigate(c.to)}>
              <div className="support-icon"><Icon name={c.icon} size={22} /></div>
              <div className="support-name">{c.name}</div>
              <div className="support-sub">{c.sub}</div>
            </div>
          ))}
        </div>

        <Card style={{ maxWidth: 560 }}>
          <CardHead title={t("p5.sup.contactUs")} />
          <CardBody>
            {isSubmitSuccessful ? (
              <div style={{ padding: "8px 12px", background: "rgba(0,212,106,.08)", border: "1px solid var(--green-border)", borderRadius: 6, color: "var(--green)", fontSize: 12, marginBottom: 12 }}>
                {t("p5.sup.success")}
              </div>
            ) : null}
            <form onSubmit={handleSubmit(onSubmit)} style={{ display: "grid", gap: 12 }}>
              <div>
                <div style={labelStyle}>{t("p5.sup.lblName")}</div>
                <input style={fieldStyle} placeholder={t("p5.sup.phName")} {...register("name", { required: true })} />
                {errors.name && <div style={{ color: "var(--red)", fontSize: "var(--fs-xs)", marginTop: 4 }}>{t("p5.sup.errName")}</div>}
              </div>
              <div>
                <div style={labelStyle}>{t("p5.sup.lblEmail")}</div>
                <input style={fieldStyle} placeholder={t("p5.sup.phEmail")} {...register("email", { required: true, pattern: /^\S+@\S+$/ })} />
                {errors.email && <div style={{ color: "var(--red)", fontSize: "var(--fs-xs)", marginTop: 4 }}>{t("p5.sup.errEmail")}</div>}
              </div>
              <div>
                <div style={labelStyle}>{t("p5.sup.lblSubject")}</div>
                <input style={fieldStyle} placeholder={t("p5.sup.phSubject")} {...register("subject", { required: true })} />
              </div>
              <div>
                <div style={labelStyle}>{t("p5.sup.lblMessage")}</div>
                <textarea style={{ ...fieldStyle, resize: "none", height: 90 }} placeholder={t("p5.sup.phMessage")} {...register("message", { required: true })} />
              </div>
              <button type="submit" className="btn-explore" style={{ width: "fit-content", padding: "10px 24px" }}>{t("p5.sup.send")}</button>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default SupportPage;
