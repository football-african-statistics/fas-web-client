import Icon from "../../../components/atoms/Icon";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import { useCountries } from "../hooks/useCountries";
import {
  useFeaturedCountries,
  useCreateFeaturedCountry,
  useUpdateFeaturedCountry,
  useDeleteFeaturedCountry,
} from "../hooks/useFeaturedCountries";

const GEO = ["platform:configure", "editorial:access"];
const LIMIT = 15;

/**
 * Admin CRUD for the editorial countries shown on the public home page.
 * Country identity comes from geography; this collection only controls
 * selection, order, reason and active state.
 */
const FeaturedCountriesAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const featured = useFeaturedCountries({ page, limit: LIMIT });
  const countries = useCountries({ page: 1, limit: 300 });
  const create = useCreateFeaturedCountry();
  const update = useUpdateFeaturedCountry();
  const remove = useDeleteFeaturedCountry();

  const countryOptions = (countries.data?.items ?? []).map((country) => ({
    value: country.id,
    label: `${country.name} (${country.isoCode})`,
  }));
  const countryName = (id) =>
    countries.data?.items?.find((country) => country.id === id)?.name ?? id ?? "—";

  return (
    <CrudPanel
      id="featuredCountries"
      title={t("sections.featuredCountries")}
      icon="globe"
      permission={GEO}
      createLabel={t("actions.addFeaturedCountry", "Feature a country")}
      empty="No featured countries yet — add one above."
      rows={featured.data?.items ?? []}
      loading={featured.isLoading}
      loadError={featured.isError ? featured.error?.message : undefined}
      page={page}
      totalPages={featured.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "countryId", label: "Country", type: "select", required: true, options: countryOptions, placeholder: "Select a country" },
        { name: "featuredReason", label: "Reason", placeholder: "e.g. Football powerhouse" },
        { name: "displayOrder", label: "Display order", type: "number" },
        { name: "isActive", label: "Active", type: "boolean", placeholder: "Active?" },
      ]}
      columns={[
        { key: "country", label: "Country", render: (r) => r.country?.name ?? countryName(r.countryId) },
        { key: "displayOrder", label: "Order", align: "center", render: (r) => r.displayOrder ?? 0 },
        { key: "featuredReason", label: "Reason", render: (r) => r.featuredReason ?? "—" },
        { key: "isActive", label: "Active", align: "center", render: (r) => (r.isActive ? <Icon name="check" size={14} /> : "—") },
      ]}
      toFormValues={(row) => ({
        countryId: row.countryId ?? "",
        featuredReason: row.featuredReason ?? "",
        displayOrder: row.displayOrder ?? 0,
        isActive: row.isActive ?? false,
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) =>
        update.mutateAsync({
          id,
          input: {
            featuredReason: values.featuredReason,
            displayOrder: values.displayOrder,
            isActive: values.isActive,
          },
        })
      }
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default FeaturedCountriesAdmin;