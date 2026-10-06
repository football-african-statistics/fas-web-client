import { useSelector } from "react-redux";
import { selectPublishedNews } from "../../../app/slices/dataSlice";
import { generatedNews } from "./generatedNews";

/** Noticias: las publicadas por la redacción (store) y las generadas con datos reales, de la más reciente a la más antigua. */
export function useNews() {
  const published = useSelector(selectPublishedNews);
  const editorial = published.map((a) => ({ id: a.id, date: a.createdAt, cat: "editorial", kind: "article", article: a, logo: null, links: [], params: {} }));
  return [...editorial, ...generatedNews()].sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
