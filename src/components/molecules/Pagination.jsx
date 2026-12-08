import PropTypes from "prop-types";

/**
 * Paginación numerada con suficientes páginas alrededor de la actual.
 * Por defecto: 1 … 96 97 98 99 100 101 102 103 104 … 500.
 * Mantiene Prev/Next y evita renderizar cientos de botones.
 */
export function pageRange(page, totalPages, siblings = 5) {
  if (totalPages <= 1) return [1];

  const pages = new Set([1, totalPages, page]);
  for (let i = 1; i <= siblings; i += 1) {
    if (page - i > 1) pages.add(page - i);
    if (page + i < totalPages) pages.add(page + i);
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) out.push(`ellipsis-${sorted[i - 1]}`);
    out.push(sorted[i]);
  }
  return out;
}

const Pagination = ({
  page,
  totalPages,
  onPageChange,
  disabled = false,
  previousLabel = "Previous",
  nextLabel = "Next",
  className = "",
}) => {
  if (!totalPages || totalPages <= 1) return null;
  const goTo = (next) => {
    const target = Math.min(Math.max(1, next), totalPages);
    if (target !== page) onPageChange(target);
  };

  return (
    <nav
      aria-label="Pagination"
      className={`flex items-center justify-center gap-1 flex-wrap ${className}`}
    >
      <button
        type="button"
        className="dash-btn dash-btn-o text-xs"
        disabled={disabled || page <= 1}
        onClick={() => goTo(page - 1)}
      >
        ‹ {previousLabel}
      </button>

      {pageRange(page, totalPages).map((item) =>
        typeof item === "string" ? (
          <span
            key={item}
            className="px-1 text-xs"
            style={{ color: "var(--text3)" }}
            aria-hidden="true"
          >
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className={`dash-btn text-xs ${item === page ? "dash-btn-g" : "dash-btn-o"}`}
            style={{ minWidth: 32 }}
            disabled={disabled || item === page}
            aria-current={item === page ? "page" : undefined}
            aria-label={`Page ${item}`}
            onClick={() => goTo(item)}
          >
            {item}
          </button>
        ),
      )}

      <button
        type="button"
        className="dash-btn dash-btn-o text-xs"
        disabled={disabled || page >= totalPages}
        onClick={() => goTo(page + 1)}
      >
        {nextLabel} ›
      </button>
    </nav>
  );
};

Pagination.propTypes = {
  page: PropTypes.number.isRequired,
  totalPages: PropTypes.number.isRequired,
  onPageChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  previousLabel: PropTypes.string,
  nextLabel: PropTypes.string,
  className: PropTypes.string,
};

export default Pagination;