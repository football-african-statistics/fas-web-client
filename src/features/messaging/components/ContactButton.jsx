import PropTypes from "prop-types";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useAuth } from "../../auth/hooks/useAuth";
import { startThread } from "../../../app/slices/dataSlice";
import PlanGate from "./PlanGate";

/**
 * Botón de contacto usado en fichas/directorios públicos. Gated por plan; al
 * pulsarlo abre un hilo de conversación con el destinatario y lleva a la bandeja
 * de mensajes. FAS-033/035/… — el contacto es una feature de membresía.
 */
const ContactButton = ({ toEmail, toName, subject, variant = "g" }) => {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const start = () => {
    dispatch(startThread({
      participants: [user.email, toEmail],
      subject: subject || `Contact: ${toName}`,
      from: user.email,
      text: `Hi ${toName}, I'd like to get in touch via FAS.`,
    }));
    navigate("/dashboard/messages");
  };

  return (
    <PlanGate feature="contact details">
      <button type="button" className={`dash-btn dash-btn-${variant}`} onClick={start}>Contact {toName}</button>
    </PlanGate>
  );
};

ContactButton.propTypes = {
  toEmail: PropTypes.string.isRequired,
  toName: PropTypes.string.isRequired,
  subject: PropTypes.string,
  variant: PropTypes.oneOf(["g", "o", "r"]),
};

export default ContactButton;
