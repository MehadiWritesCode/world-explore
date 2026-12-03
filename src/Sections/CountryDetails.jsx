import { Link, useParams } from "react-router-dom";
import { Loader } from "../Loader";
import { ErrorState } from "../ErrorState";
import { useAsync } from "../api/useAsync";
import { fetchAllCountries, fetchCountryByCode } from "../api/countriesApi";

const Row = ({ label, children }) =>
  children ? (
    <p className="text-gray-400">
      {label}: <span className="text-gray-100">{children}</span>
    </p>
  ) : null;

const Stat = ({ icon, label, value }) => (
  <div className="flex-1 min-w-[130px] bg-black/30 rounded-xl p-3 text-center">
    <i className={`fa-solid ${icon} text-blue-400 text-xl`}></i>
    <p className="text-xl font-bold text-gray-100 mt-1">{value}</p>
    <p className="text-xs text-gray-400">{label}</p>
  </div>
);

// Border codes are ISO alpha-3. Names come from the cached all-countries list.
const BorderChips = ({ codes }) => {
  const { data: all } = useAsync("countries:all", fetchAllCountries);

  if (!codes.length) {
    return <span className="text-gray-100">Island / no land borders</span>;
  }

  const names = new Map((all || []).map((c) => [c.code, c.name]));
  return (
    <span className="flex flex-wrap gap-2 mt-1">
      {codes.map((code) => (
        <Link
          key={code}
          to={`/CountryDetails/${code}`}
          className="px-3 py-1 text-sm rounded-full border border-gray-500 text-gray-100 hover:bg-purple-600"
        >
          {names.get(code) || code}
        </Link>
      ))}
    </span>
  );
};

export const CountryDetails = () => {
  const { id } = useParams();
  const code = id.toUpperCase();
  const {
    data: c,
    loading,
    error,
    retry,
  } = useAsync(`country:${code}`, (signal) => fetchCountryByCode(code, signal));

  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (!c) return <ErrorState message="Country not found." />;

  return (
    <div className="p-5 md:p-10 min-h-screen">
      <Link to="/Country" className="text-blue-400 hover:underline">
        <i className="fa-solid fa-arrow-left mr-2"></i>Back to countries
      </Link>

      <div className="mt-5 rounded-2xl bg-gradient-to-r from-[#17011a] via-[#401046] to-[#17011a] p-6 flex md:flex-row flex-col gap-8 items-center">
        <div className="md:w-[35%] w-full">
          <img
            src={c.flag}
            alt={c.flagAlt}
            className="w-full rounded-lg shadow-lg"
          />
        </div>

        <div className="flex flex-col gap-3 flex-1">
          <h2 className="text-3xl font-bold text-gray-100">{c.name}</h2>
          <p className="text-gray-400 italic">{c.official}</p>

          <div className="flex flex-wrap gap-3 my-2">
            <Stat
              icon="fa-users"
              label="Population"
              value={c.population.toLocaleString()}
            />
            <Stat
              icon="fa-ruler-combined"
              label="Area (km²)"
              value={c.area ? Math.round(c.area).toLocaleString() : "N/A"}
            />
            <Stat icon="fa-city" label="Capital" value={c.capital || "N/A"} />
          </div>

          <Row label="Native name">{c.nativeNames.join(", ")}</Row>
          <Row label="Region">{c.region}</Row>
          <Row label="Sub region">{c.subregion}</Row>
          <Row label="Continent">{c.continents.join(", ")}</Row>
          <Row label="Languages">{c.languages.join(", ")}</Row>
          <Row label="Currency">{c.currencies.join(", ")}</Row>
          <Row label="Calling code">{c.callingCodes.join(", ")}</Row>
          <Row label="Top level domain">{c.tlds.join(", ")}</Row>
          <Row label="Driving side">{c.drivingSide}</Row>
          <Row label="Landlocked">
            {typeof c.landlocked === "boolean"
              ? c.landlocked
                ? "Yes"
                : "No"
              : ""}
          </Row>
          <Row label="Timezones">{c.timezones.join(", ")}</Row>

          {c.memberships.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-gray-400">Member of:</span>
              {c.memberships.map((m) => (
                <span
                  key={m}
                  className="px-3 py-1 text-xs rounded-full bg-blue-600/30 text-blue-200"
                >
                  {m}
                </span>
              ))}
            </div>
          )}

          <div className="text-gray-400">
            Border countries: <BorderChips codes={c.borders} />
          </div>

          {c.mapUrl && (
            <a
              href={c.mapUrl}
              target="_blank"
              rel="noreferrer"
              className="self-start mt-2 px-5 py-2 rounded-3xl bg-blue-600 hover:bg-blue-500"
            >
              <i className="fa-solid fa-location-dot mr-2"></i>View on map
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
