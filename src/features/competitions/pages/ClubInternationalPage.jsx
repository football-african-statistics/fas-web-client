import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import InfoList from "../../../components/molecules/InfoList";

const ClubInternationalPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <div>
      <PageHero
        style={{ background: "linear-gradient(135deg,#0a0010 0%,#060018 100%)" }}
        eyebrow={t("comp.clubIntl.eyebrow")}
        title="🏟 Club International Competitions"
        subtitle={t("comp.clubIntl.sub")}
      />
      <div className="wrap">
        <div className="grid-3">
          <Card style={{ cursor: "pointer" }} onClick={() => navigate("/international/caf-cl")}>
            <CardHead title="⭐ CAF Champions League" right={<Badge variant="gold">{t("comp.clubIntl.cafClBadge")}</Badge>} />
            <CardBody>
              <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 10 }}>{t("comp.clubIntl.cafClDesc")}</div>
              <InfoList rows={[{ k: t("comp.clubIntl.kStage"), v: t("comp.clubIntl.vCafClStage") }, { k: t("comp.clubIntl.kTeams"), v: t("comp.clubIntl.vCafClTeams") }, { k: t("comp.clubIntl.kPrize"), v: "$2.5M (winner)" }]} />
            </CardBody>
          </Card>
          <Card style={{ cursor: "pointer" }} onClick={() => navigate("/international/caf-conf")}>
            <CardHead title="🌐 CAF Confederation Cup" right={<Badge variant="blue">{t("comp.clubIntl.cafConfBadge")}</Badge>} />
            <CardBody>
              <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 10 }}>{t("comp.clubIntl.cafConfDesc")}</div>
              <InfoList rows={[{ k: t("comp.clubIntl.kStage"), v: t("comp.clubIntl.vCafConfStage") }, { k: t("comp.clubIntl.kTeams"), v: t("comp.clubIntl.vCafConfTeams") }, { k: t("comp.clubIntl.kPrize"), v: "$1.25M (winner)" }]} />
            </CardBody>
          </Card>
          <Card>
            <CardHead title={t("comp.clubIntl.superTitle")} right={<Badge variant="dim">{t("comp.clubIntl.superBadge")}</Badge>} />
            <CardBody>
              <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 10 }}>{t("comp.clubIntl.superDesc")}</div>
              <InfoList rows={[{ k: t("comp.clubIntl.kDate"), v: t("comp.clubIntl.vSuperDate") }, { k: t("comp.clubIntl.kVenue"), v: t("comp.clubIntl.vSuperVenue") }, { k: t("comp.clubIntl.kLastWinner"), v: "Al Ahly 🇪🇬" }]} />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ClubInternationalPage;
