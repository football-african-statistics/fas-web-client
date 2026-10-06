import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import PlayerTile from "../../country/components/PlayerTile";
import { formatEuros } from "../../country/data/clubProfile";
import { playerPhotoByName } from "../../player/data/playerPhotos";
import { nationalityName } from "../../../lib/nationality";
import { ageFromDob } from "../../../lib/entityFormat";
import { hostFlagUrl, hostName } from "../data/hosts";
import { nationalPlayerPath } from "../data/abroad";

const SHIRT = { men: "#2b6cd4", women: "#c2185b" };

/** Bandera pequeña (país anfitrión o africano). */
export const FlagImg = ({ src, title, w = 16 }) => (
  <img src={src} alt="" title={title} loading="lazy" style={{ width: w, height: Math.round((w * 2) / 3), objectFit: "cover", borderRadius: 2, flexShrink: 0, verticalAlign: "middle" }} />
);
FlagImg.propTypes = { src: PropTypes.string.isRequired, title: PropTypes.string, w: PropTypes.number };

/** Club y país donde juega (bandera del país anfitrión). */
export const HostClub = ({ p }) => {
  const { i18n } = useTranslation();
  if (!p.club) return null;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, minWidth: 0 }}>
      {p.host && <FlagImg src={hostFlagUrl(p.host.iso)} title={hostName(p.host.iso, i18n.language)} w={14} />}
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.club}</span>
    </span>
  );
};
HostClub.propTypes = { p: PropTypes.object.isRequired };

/**
 * Convocado como recuadro con foto (o silueta), selección, edad, valor y su
 * club; enlaza a su ficha (`/national-teams/:iso/player/:slug`).
 */
export const NationalPlayerTile = ({ p }) => {
  const { t, i18n } = useTranslation();
  const photo = playerPhotoByName(p.name);
  const age = ageFromDob(p.born);
  return (
    <PlayerTile
      to={nationalPlayerPath(p.nation, p.name, p.gender)}
      p={{ ...p, no: p.no != null ? String(p.no) : null }}
      photo={photo?.url ?? null}
      credit={photo?.credit ?? null}
      shirt={SHIRT[p.gender]}
      meta={<><span title={age != null ? t("nationalTeams.ageShort", { count: age, defaultValue: "{{count}} y" }) : undefined}>{nationalityName(p.nation, i18n.language)}</span><span className="gold" style={{ fontWeight: 700 }}>{formatEuros(p.value)}</span></>}
      sub={<HostClub p={p} />}
    />
  );
};
NationalPlayerTile.propTypes = { p: PropTypes.object.isRequired };

/** Barra horizontal con etiqueta y número (repartos por región, país…). */
export const BarRow = ({ label, n, max, to, onClick }) => {
  const body = (
    <>
      <span style={{ flex: "0 0 42%", minWidth: 0, display: "inline-flex", alignItems: "center", gap: 6, overflow: "hidden" }}>{label}</span>
      <span style={{ flex: 1, height: 8, background: "var(--card2)", borderRadius: 4, overflow: "hidden" }}>
        <span style={{ display: "block", height: "100%", width: `${max ? (100 * n) / max : 0}%`, background: "var(--green-fill)" }} />
      </span>
      <span className="mn" style={{ width: 40, textAlign: "right", fontWeight: 800 }}>{n}</span>
    </>
  );
  const style = { display: "flex", alignItems: "center", gap: 10, padding: "6px 0", fontSize: 12, color: "inherit", width: "100%", background: "none", border: "none", textAlign: "left", cursor: to || onClick ? "pointer" : "default", font: "inherit" };
  if (onClick) return <button type="button" onClick={onClick} style={style}>{body}</button>;
  return <div style={style}>{body}</div>;
};
BarRow.propTypes = { label: PropTypes.node.isRequired, n: PropTypes.number.isRequired, max: PropTypes.number, to: PropTypes.string, onClick: PropTypes.func };
