import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import InfoList from "../../../components/molecules/InfoList";

const transfers = [
  { av: "🇳🇬", player: "Victor Osimhen", from: "Napoli 🇮🇹", to: "Galatasaray 🇹🇷", status: "Loan", statusV: "ts-loan", fee: "Loan", type: "Value: €110M" },
  { av: "🇸🇳", player: "Ismaïla Sarr", from: "Crystal Palace 🏴", to: "Marseille 🇫🇷", status: "Confirmed", statusV: "ts-confirmed", fee: "€15M", type: "Permanent" },
  { av: "🇨🇮", player: "Nicolas Pépé", from: "Trabzonspor 🇹🇷", to: "Beşiktaş 🇹🇷", status: "Confirmed", statusV: "ts-confirmed", fee: "Free", type: "End of Contract" },
  { av: "🇲🇦", player: "Youssef En-Nesyri", from: "Sevilla 🇪🇸", to: "Fenerbahçe 🇹🇷", status: "Confirmed", statusV: "ts-confirmed", fee: "€25M", type: "Permanent" },
  { av: "🇬🇭", player: "Mohammed Kudus", from: "West Ham 🏴", to: "Tottenham 🏴", status: "Rumour", statusV: "ts-rumour", fee: "€60M", type: "Reported" },
];

const TransfersPage = () => {
  const { t } = useTranslation();
  return (
  <div>
    <PageHero
      style={{ background: "linear-gradient(135deg,#080a02 0%,#0e1004 100%)" }}
      eyebrow={t("p5.tr.eyebrow")}
      title="🔄 African Transfer Centre"
      subtitle={t("p5.tr.sub")}
      badges={<><Badge variant="green">{t("p5.tr.bSummer")}</Badge><Badge variant="gold">{t("p5.tr.bClosed")}</Badge><Badge variant="blue">{t("p5.tr.bWinter")}</Badge></>}
    />
    <div className="wrap">
      <div className="grid-2">
        <div>
          <div style={{ fontFamily: "var(--head)", fontSize: 16, fontWeight: 800, marginBottom: 14, color: "var(--green)" }}>{t("p5.tr.recent")}</div>
          {transfers.map((t) => (
            <div className="transfer-card" key={t.player}>
              <div className="ap-av">{t.av}</div>
              <div style={{ flex: 1 }}>
                <div className="tc-player">{t.player}</div>
                <div className="tc-clubs"><span>{t.from}</span><span className="tc-arrow">→</span><span>{t.to}</span></div>
                <div style={{ marginTop: 5 }}><span className={`tc-status ${t.statusV}`}>{t.status}</span></div>
              </div>
              <div><div className="tc-fee">{t.fee}</div><div className="tc-type">{t.type}</div></div>
            </div>
          ))}
        </div>

        <div>
          <Card style={{ marginBottom: 14 }}>
            <CardHead title={t("p5.tr.windows")} />
            <CardBody>
              <InfoList rows={[
                { k: t("p5.tr.wSummer24"), v: t("p5.tr.vClosed"), vClassName: "dim" },
                { k: t("p5.tr.wWinter25"), v: t("p5.tr.vWinterDates"), vClassName: "green" },
                { k: t("p5.tr.wSummer25"), v: t("p5.tr.vSummerOpens") },
              ]} />
            </CardBody>
          </Card>
          <Card>
            <CardHead title={t("p5.tr.biggestFees")} />
            <CardBody>
              <InfoList rows={[
                { k: "Victor Osimhen", v: "€110M", vClassName: "gold", vStyle: { fontFamily: "var(--head)" } },
                { k: "Achraf Hakimi", v: "€80M", vClassName: "gold", vStyle: { fontFamily: "var(--head)" } },
                { k: "Mohammed Kudus", v: "€60M", vClassName: "gold", vStyle: { fontFamily: "var(--head)" } },
                { k: "Youssef En-Nesyri", v: "€25M", vClassName: "gold", vStyle: { fontFamily: "var(--head)" } },
              ]} />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  </div>
  );
};

export default TransfersPage;
