import PropTypes from "prop-types";
import EntityLogo from "../../../components/atoms/EntityLogo";
import { crestOf, crestUrl } from "../data/clubCrests";
import { nationalBadgeUrl } from "../../nationalTeams/data/teams";

/**
 * Escudo de un club de una liga nacional (public/crests/<iso>/<club>.png,
 * extraídos de Wikipedia con `pnpm data:crests`). Sin escudo (o si la imagen
 * falla), el de la federación de su país y, si tampoco hay, el de la CAF.
 */
const ClubCrest = ({ iso, name, size = 32 }) => (
  <EntityLogo src={crestOf(iso, name) ? crestUrl(iso, name) : null} fallback={nationalBadgeUrl(iso) ?? undefined} name={name} size={size} />
);

ClubCrest.propTypes = { iso: PropTypes.string, name: PropTypes.string.isRequired, size: PropTypes.number };

export default ClubCrest;
