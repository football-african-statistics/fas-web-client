import PropTypes from "prop-types";
import { useForm } from "react-hook-form";
import DashField from "./DashField";

/**
 * Small config-driven form used to create platform records (country, league,
 * club, player, appointment, client…). Each entry in `fields` describes one
 * control; on a valid submit it calls `onSubmit(values)` and resets.
 *
 *   fields: [{ name, label, type?, options?, required?, placeholder? }]
 *   type: "text" (default) | "number" | "email" | "select"
 *   options (select): [{ value, label }]
 */
const EntityForm = ({ fields, submitLabel = "Add", onSubmit }) => {
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const submit = (values) => {
    onSubmit(values);
    reset();
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="dash-form" noValidate>
      {fields.map((f) => {
        const rules = { required: f.required ? `${f.label} is required` : false };
        return (
          <DashField key={f.name} label={f.label} error={errors[f.name]?.message}>
            {f.type === "select" ? (
              <select className="dash-select" defaultValue="" {...register(f.name, rules)}>
                <option value="" disabled>{f.placeholder || `Select ${f.label}`}</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : (
              <input
                type={f.type || "text"}
                className="dash-input"
                placeholder={f.placeholder}
                {...register(f.name, { ...rules, valueAsNumber: f.type === "number" })}
              />
            )}
          </DashField>
        );
      })}
      <button type="submit" className="dash-btn dash-btn-g">{submitLabel}</button>
    </form>
  );
};

EntityForm.propTypes = {
  fields: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      type: PropTypes.oneOf(["text", "number", "email", "select"]),
      options: PropTypes.arrayOf(PropTypes.shape({ value: PropTypes.any, label: PropTypes.node })),
      required: PropTypes.bool,
      placeholder: PropTypes.string,
    }),
  ).isRequired,
  submitLabel: PropTypes.string,
  onSubmit: PropTypes.func.isRequired,
};

export default EntityForm;
