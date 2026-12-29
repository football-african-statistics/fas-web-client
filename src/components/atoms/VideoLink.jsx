import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Icon from "./Icon";

/** Icono 🎬 que abre el vídeo de un partido (`<ficha del partido>#video`). */
const VideoLink = ({ to }) => {
  const { t } = useTranslation();
  const label = t("player.seasonRow.video", "Watch match video");
  return <Link to={`${to}#video`} className="ps-video" title={label} aria-label={label}><Icon name="🎬" size={16} /></Link>;
};
VideoLink.propTypes = { to: PropTypes.string.isRequired };

export default VideoLink;
