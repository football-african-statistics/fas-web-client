import PropTypes from "prop-types";
import Icon, { IconText } from "../atoms/Icon";
import { useSearchParams } from "react-router-dom";

/**
 * Pestañas de una ficha con la pestaña en la URL (`?tab=`); la primera es la
 * de por defecto y no se escribe. `tabs`: [{ id, label, icon? }].
 */
const TabBar = ({ tabs, active }) => {
  const [params, setParams] = useSearchParams();
  const go = (id) => {
    const p = new URLSearchParams(params);
    if (id === tabs[0].id) p.delete("tab"); else p.set("tab", id);
    setParams(p, { replace: true });
  };
  return (
    <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
      {tabs.map(({ id, label, icon }) => (
        <button key={id} type="button" role="tab" aria-selected={active === id} className={`dash-btn ${active === id ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => go(id)}>
          {icon ? <span style={{ marginRight: 6, display: "inline-flex", verticalAlign: "middle" }}><Icon name={icon} size={15} /></span> : null}
          {typeof label === "string" ? <IconText text={label} size={15} /> : label}
        </button>
      ))}
    </div>
  );
};

TabBar.propTypes = {
  tabs: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string.isRequired, label: PropTypes.string.isRequired, icon: PropTypes.string })).isRequired,
  active: PropTypes.string.isRequired,
};

export default TabBar;
