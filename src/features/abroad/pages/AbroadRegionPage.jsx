import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Breadcrumb from "../../../components/molecules/Breadcrumb";
import Badge from "../../../components/atoms/Badge";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import InfoList from "../../../components/molecules/InfoList";
import { regions } from "../data/abroadData";

const AbroadPlayer = ({ p, onClick }) => (
  <div className="abroad-player" onClick={onClick} role="button" tabIndex={0}>
    <div className="ap-av">{p.av}</div>
    <div className="ap-info"><div className="ap-name">{p.name}</div><div className="ap-team">{p.team}</div></div>
    <div className="ap-val">{p.val}</div>
    {p.flag && <div className="ap-flag">{p.flag}</div>}
  </div>
);

const AbroadRegionPage = () => {
  const { region } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const data = regions[region];

  if (!data) {
    return (
      <div>
        <Breadcrumb items={[{ label: t("p5.ab.crumb"), to: "/abroad" }, { label: t("p5.ab.unknownRegion") }]} />
        <div className="wrap"><Card><CardBody>{t("p5.ab.notFound")}</CardBody></Card></div>
      </div>
    );
  }

  if (data.empty) {
    return (
      <div>
        <Breadcrumb items={[{ label: t("p5.ab.crumb"), to: "/abroad" }, { label: data.label }]} />
        <div className="wrap" style={{ textAlign: "center", paddingTop: 60 }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>🧊</div>
          <div style={{ fontFamily: "var(--head)", fontSize: 28, fontWeight: 900, marginBottom: 8 }}>{t("p5.ab.antarcticaTitle")}</div>
          <div style={{ fontSize: 13, color: "var(--text2)", maxWidth: 400, margin: "0 auto" }}>
            {t("p5.ab.antarcticaBody")}
          </div>
          <div style={{ marginTop: 20 }}><Badge variant="dim">{t("p5.ab.antarcticaBadge")}</Badge></div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Breadcrumb items={[{ label: t("p5.ab.crumb"), to: "/abroad" }, { label: data.label }]} />
      <div className="wrap">
        <div style={{ fontFamily: "var(--head)", fontSize: 22, fontWeight: 800, marginBottom: 4 }}>{data.title}</div>
        <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 16 }}>{data.sub}</div>

        {data.byCountry ? (
          <div className="grid-2">
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={data.leagueTitle} right={<Badge variant="green">{data.leagueBadge}</Badge>} />
              <div style={{ padding: "4px 14px" }}>
                {data.players.map((p) => <AbroadPlayer key={p.name} p={p} onClick={() => navigate("/player")} />)}
              </div>
            </Card>
            <Card>
              <CardHead title={t("p5.ab.byCountry")} />
              <CardBody>
                <InfoList rows={data.byCountry.map(([k, v], i) => ({ k, v, vClassName: i === data.byCountry.length - 1 ? "" : "green", vStyle: { fontFamily: "var(--mono)" } }))} />
              </CardBody>
            </Card>
          </div>
        ) : (
          <div className="grid-3">
            {data.cards.map((c) => (
              <Card key={c.title}>
                <CardHead title={c.title} right={<Badge variant={c.badgeV}>{c.badge}</Badge>} />
                <CardBody>
                  {c.intro && <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 10 }}>{c.intro}</div>}
                  {c.players.map((p) => <AbroadPlayer key={p.name} p={p} />)}
                  {c.footer && <div style={{ padding: "10px 0", fontSize: 11, color: "var(--text3)", borderTop: "1px solid var(--border)", marginTop: 4 }}>{c.footer}</div>}
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AbroadRegionPage;
