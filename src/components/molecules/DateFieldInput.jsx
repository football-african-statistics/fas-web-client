import { useState } from "react";
import PropTypes from "prop-types";
import { displayToIsoDate, isoToDisplayDate, maskDate } from "../../features/locations/components/dateField";

/**
 * Input de fecha con formato fijo DD/MM/YYYY, independiente del locale del
 * navegador. El valor expuesto (value/onChange) siempre es YYYY-MM-DD para
 * que la API lo reciba igual; solo la presentación cambia.
 */
const DateFieldInput = ({ value, onChange, onBlur, min, max, disabled, className = "dash-input", id, name, inputRef, placeholder = "DD/MM/YYYY" }) => {
  const [text, setText] = useState(null);

  return (
    <input
      ref={inputRef}
      id={id}
      name={name}
      className={className}
      inputMode="numeric"
      autoComplete="off"
      placeholder={placeholder}
      aria-label="Date (DD/MM/YYYY)"
      disabled={disabled}
      value={text ?? isoToDisplayDate(value)}
      onChange={(event) => {
        const next = maskDate(event.target.value);
        setText(next);
        const iso = displayToIsoDate(next);
        // min/max se aplican sobre el valor ISO, como en <input type="date">.
        if ((min && iso && iso < min) || (max && iso && iso > max)) return;
        onChange(iso);
      }}
      onBlur={() => { setText(null); onBlur?.(); }}
    />
  );
};

DateFieldInput.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  onBlur: PropTypes.func,
  min: PropTypes.string,
  max: PropTypes.string,
  disabled: PropTypes.bool,
  className: PropTypes.string,
  id: PropTypes.string,
  name: PropTypes.string,
  inputRef: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
  placeholder: PropTypes.string,
};

export default DateFieldInput;
