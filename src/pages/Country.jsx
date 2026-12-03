import { useEffect, useMemo, useState } from "react";
import { Loader } from "../Loader";
import { CountryCard } from "../CountryCard";
import { CountryHeader } from "../Sections/CountryHeader";
import { Pagination } from "../Sections/Pagination";
import { SearchError } from "../Sections/SearchError";
import { ErrorState } from "../ErrorState";
import { useAsync } from "../api/useAsync";
import { fetchAllCountries } from "../api/countriesApi";

const cardPerPage = 8;

export const Country = () => {
  const { data, loading, error, retry } = useAsync(
    "countries:all",
    fetchAllCountries,
  );
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("");
  const [region, setRegion] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  // Go back to page 1 when search, filter or sort changes
  useEffect(() => setCurrentPage(1), [search, region, sortOrder]);

  const filteredCountries = useMemo(() => {
    let list = (data || []).filter((c) =>
      c.name.toLowerCase().includes(search.toLowerCase()),
    );
    if (region !== "all") {
      list = list.filter((c) => c.region.toLowerCase().startsWith(region));
    }
    if (sortOrder === "asc") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortOrder === "desc")
      list.sort((a, b) => b.name.localeCompare(a.name));
    return list;
  }, [data, search, region, sortOrder]);

  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={retry} />;

  const lastCardIndex = currentPage * cardPerPage;
  const currentCountries = filteredCountries.slice(
    lastCardIndex - cardPerPage,
    lastCardIndex,
  );

  return (
    <section className="min-h-screen">
      <div className="flex flex-col md:flex-row md:justify-evenly md:items-center gap-3 p-4 mt-5">
        <CountryHeader
          search={search}
          setSearch={setSearch}
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
          region={region}
          setRegion={setRegion}
        />
      </div>

      <p className="text-center text-gray-400 text-sm">
        {filteredCountries.length} countries found
      </p>

      <div className="w-full flex justify-center items-center">
        {currentCountries.length === 0 ? (
          <SearchError />
        ) : (
          <div className="max-w-[1200px] px-4 grid gap-8 grid-cols-1 sm:p-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            <CountryCard country={currentCountries} />
          </div>
        )}
      </div>

      <div className="flex justify-center items-center p-4">
        <Pagination
          totalCountries={filteredCountries.length}
          cardPerPage={cardPerPage}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
        />
      </div>
    </section>
  );
};
