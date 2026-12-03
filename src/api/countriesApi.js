import { axiosInstances } from "./axiosInstances";

// ---------- helpers: v5 returns arrays/objects whose inner shape can vary ----------

const toList = (value) => {
  if (!value) return [];
  return Array.isArray(value) ? value : Object.values(value);
};

const text = (entry, keys) => {
  if (typeof entry === "string") return entry;
  if (!entry || typeof entry !== "object") return "";
  for (const k of keys)
    if (typeof entry[k] === "string" && entry[k]) return entry[k];
  return "";
};

const flagUrl = (o) => {
  if (o.flag?.url_svg) return o.flag.url_svg;
  if (o.flag?.url_png) return o.flag.url_png;
  const a2 = o.codes?.alpha_2?.toLowerCase();
  return a2 ? `https://flags.restcountries.com/v5/w320/${a2}.png` : "";
};

const capitalNames = (o) =>
  toList(o.capitals)
    .map((c) => text(c, ["name"]))
    .filter(Boolean);

// ---------- normalizers: v5 shape -> the simple shape the UI uses ----------

export const normalizeListItem = (o) => ({
  code: o.codes?.alpha_3 ?? "",
  name: o.names?.common ?? "Unknown",
  population: o.population ?? 0,
  region: o.region ?? "",
  capital: capitalNames(o).join(", "),
  flag: flagUrl(o),
  flagAlt: o.flag?.description || `Flag of ${o.names?.common ?? "country"}`,
});

const MEMBERSHIP_LABELS = {
  un: "UN",
  eu: "EU",
  eurozone: "Eurozone",
  schengen: "Schengen",
  nato: "NATO",
  commonwealth: "Commonwealth",
  oecd: "OECD",
  g7: "G7",
  g20: "G20",
  brics: "BRICS",
  opec: "OPEC",
  african_union: "African Union",
  asean: "ASEAN",
  arab_league: "Arab League",
};

export const normalizeDetail = (o) => {
  const currencies = Array.isArray(o.currencies)
    ? o.currencies.map((c) => c)
    : Object.entries(o.currencies || {}).map(([code, c]) => ({ code, ...c }));

  return {
    ...normalizeListItem(o),
    official: o.names?.official ?? "",
    nativeNames: toList(o.names?.native)
      .map((n) => text(n, ["common", "official"]))
      .filter(Boolean),
    subregion: o.subregion ?? "",
    continents: o.continents ?? [],
    landlocked: o.landlocked,
    borders: o.borders ?? [],
    area: o.area?.kilometers ?? null,
    languages: toList(o.languages)
      .map((l) => text(l, ["name", "english_name", "english", "native_name"]))
      .filter(Boolean),
    currencies: currencies
      .map((c) => {
        const name = text(c, ["name", "english_name"]) || c.code || "";
        return c.symbol ? `${name} (${c.symbol})` : name;
      })
      .filter(Boolean),
    callingCodes: (o.calling_codes ?? []).map(
      (c) => `+${String(c).replace(/^\+/, "")}`,
    ),
    tlds: o.tlds ?? [],
    drivingSide: o.cars?.driving_side ?? "",
    timezones: o.timezones ?? [],
    memberships: Object.entries(o.memberships || {})
      .filter(([key, value]) => value === true && MEMBERSHIP_LABELS[key])
      .map(([key]) => MEMBERSHIP_LABELS[key]),
    mapUrl: o.links?.google_maps ?? "",
  };
};

// ---------- requests ----------

const LIST_FIELDS = [
  "names.common",
  "codes.alpha_2",
  "codes.alpha_3",
  "region",
  "capitals",
  "population",
  "flag.url_svg",
  "flag.description",
].join(",");

const PAGE_SIZE = 100; // max page size on the free plan

const fetchPage = async (offset, signal) => {
  const res = await axiosInstances.get("", {
    params: { limit: PAGE_SIZE, offset, response_fields: LIST_FIELDS },
    signal,
  });
  return res.data.data;
};

// ~250 countries -> 3 requests. The first tells us the total, the rest run in parallel.
export const fetchAllCountries = async (signal) => {
  const first = await fetchPage(0, signal);
  const total = first.meta?.total ?? first.objects.length;
  const offsets = [];
  for (let o = PAGE_SIZE; o < total; o += PAGE_SIZE) offsets.push(o);

  const rest = await Promise.all(offsets.map((o) => fetchPage(o, signal)));
  return [first, ...rest]
    .flatMap((page) => page.objects)
    .map(normalizeListItem);
};

export const fetchCountryByCode = async (code, signal) => {
  const res = await axiosInstances.get(
    `/codes.alpha_3/${encodeURIComponent(code)}`,
    {
      params: { response_fields_omit: "names.translations,demonyms,leaders" },
      signal,
    },
  );
  const country = res.data.data.objects?.[0];
  if (!country) {
    const err = new Error("Not found");
    err.response = { status: 404 };
    throw err;
  }
  return normalizeDetail(country);
};
