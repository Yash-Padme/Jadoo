import React, { useCallback, useEffect, useMemo, useState } from "react";
import img from "../assets/Tenantbg.jpeg";
import { useAuth } from "../contexts/AuthContext";
import Tenantcard from "./Tenantcard";
import Tenantcard1 from "./Tenantcard1";
import Tenantcard2 from "./Tenantcard2";
import { toast } from "react-toastify";
import AiChatWidget from "../components/AiChatWidget";
import { ModalDialog, formatINR } from "./TenantUI";
import "./Tenant.css";

const BHK_OPTIONS = [
  { value: "", label: "Any BHK" },
  { value: "1", label: "1 BHK" },
  { value: "2", label: "2 BHK" },
  { value: "3", label: "3 BHK" },
  { value: "4", label: "4+ BHK" },
];

const QUICK_BUDGETS = [
  { value: "", label: "Any" },
  { value: "10000", label: "₹10k" },
  { value: "20000", label: "₹20k" },
  { value: "35000", label: "₹35k" },
  { value: "50000", label: "₹50k" },
];

const INITIAL_FILTERS = {
  locality: "",
  budget: "",
  bhk: "",
  commuteTime: "",
};

function PropertySkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#e5ddd0] bg-white shadow-sm lg:flex">
      <div className="aspect-[16/10] w-full animate-pulse bg-[#ebe4d6] lg:aspect-auto lg:h-[270px] lg:w-[340px]" />
      <div className="flex-1 space-y-4 p-6">
        <div className="flex gap-2">
          <div className="h-5 w-16 animate-pulse rounded-md bg-[#ebe4d6]" />
          <div className="h-5 w-24 animate-pulse rounded-md bg-[#ebe4d6]" />
        </div>
        <div className="h-7 w-2/3 animate-pulse rounded-lg bg-[#ebe4d6]" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-[#f0eadc]" />
        <div className="h-16 w-full animate-pulse rounded-xl bg-[#faf7f2]" />
        <div className="flex justify-between pt-2">
          <div className="h-10 w-32 animate-pulse rounded-xl bg-[#ebe4d6]" />
          <div className="h-10 w-44 animate-pulse rounded-xl bg-[#ebe4d6]" />
        </div>
      </div>
    </div>
  );
}

function Tenant() {
  const { token } = useAuth();
  const [properties, setProperties] = useState([]);
  const [isLoadingProperties, setIsLoadingProperties] = useState(true);

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [sortBy, setSortBy] = useState("featured");
  const [viewMode, setViewMode] = useState("list");

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [shortlistData, setShortlistData] = useState([]);
  const [isLoadingShortlist, setIsLoadingShortlist] = useState(false);

  const getProperties = useCallback(async () => {
    setIsLoadingProperties(true);
    try {
      const response = await fetch(
        `https://jadoo-ar-vr-real-estate-platform.onrender.com/api/v1/property/getAllProperties` ||
          `http://localhost:8000/api/v1/property/getAllProperties`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const res = await response.json();
        setProperties(res.data || []);
      } else {
        setProperties([]);
      }
    } catch (error) {
      console.log(error);
      setProperties([]);
    } finally {
      setIsLoadingProperties(false);
    }
  }, [token]);

  const fetchShortlist = useCallback(
    async (showLoader = true) => {
      if (!token) return;
      if (showLoader) setIsLoadingShortlist(true);
      try {
        const response = await fetch(
          `https://jadoo-ar-vr-real-estate-platform.onrender.com/api/v1/shortlist` ||
            `http://localhost:8000/api/v1/shortlist`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        const res = await response.json();
        if (response.ok) {
          setShortlistData(res.data?.properties || []);
        }
      } catch (error) {
        console.error("Error fetching shortlist", error);
      } finally {
        if (showLoader) setIsLoadingShortlist(false);
      }
    },
    [token]
  );

  useEffect(() => {
    getProperties();
  }, [getProperties]);

  useEffect(() => {
    fetchShortlist(false);
  }, [fetchShortlist]);

  const shortlistIds = useMemo(
    () => new Set(shortlistData.map((p) => p._id || p.id)),
    [shortlistData]
  );

  const toggleDrawer = () => {
    if (!isDrawerOpen) {
      fetchShortlist(true);
    }
    setIsDrawerOpen((prev) => !prev);
  };

  const handleToggleShortlist = async (propertyId) => {
    try {
      const response = await fetch(
        `https://jadoo-ar-vr-real-estate-platform.onrender.com/api/v1/shortlist/toggle` ||
          `http://localhost:8000/api/v1/shortlist/toggle`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ propertyId }),
        }
      );

      const res = await response.json();
      if (response.ok) {
        toast.success(res.message);
        await fetchShortlist(false);
      } else {
        toast.error(res.message || "Failed to update shortlist");
      }
    } catch (error) {
      console.error(error);
      toast.error("Network error while shortlisting");
    }
  };

  const handleRemoveFromShortlist = async (propertyId) => {
    try {
      const response = await fetch(
        `https://jadoo-ar-vr-real-estate-platform.onrender.com/api/v1/shortlist/toggle` ||
          `http://localhost:8000/api/v1/shortlist/toggle`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ propertyId }),
        }
      );

      const res = await response.json();
      if (response.ok) {
        toast.success("Property removed from shortlist");
        setShortlistData((prev) => prev.filter((p) => p._id !== propertyId));
      } else {
        toast.error(res.message || "Failed to remove property");
      }
    } catch (error) {
      console.error(error);
      toast.error("Network error");
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const clearFilter = (name) => {
    setFilters((prev) => ({ ...prev, [name]: "" }));
  };

  const clearAllFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSortBy("featured");
  };

  const filteredProperties = useMemo(() => {
    const list = (properties || []).filter((tenant) => {
      const matchLocality =
        filters.locality === "" ||
        tenant.location?.toLowerCase().includes(filters.locality.toLowerCase()) ||
        tenant.area?.toLowerCase().includes(filters.locality.toLowerCase()) ||
        tenant.name?.toLowerCase().includes(filters.locality.toLowerCase()) ||
        tenant.title?.toLowerCase().includes(filters.locality.toLowerCase());

      const matchBudget =
        filters.budget === "" ||
        Number(tenant.price || tenant.rent || 0) <= Number(filters.budget);

      const matchBhk =
        filters.bhk === "" ||
        String(tenant.bhk || tenant.size || "").includes(filters.bhk);

      const matchCommute =
        filters.commuteTime === "" ||
        Number(tenant.commuteTime || 0) <= Number(filters.commuteTime);

      return matchLocality && matchBudget && matchBhk && matchCommute;
    });

    const sorted = [...list];
    if (sortBy === "rent-asc") {
      sorted.sort(
        (a, b) => Number(a.rent || a.price || 0) - Number(b.rent || b.price || 0)
      );
    } else if (sortBy === "rent-desc") {
      sorted.sort(
        (a, b) => Number(b.rent || b.price || 0) - Number(a.rent || a.price || 0)
      );
    } else if (sortBy === "commute") {
      sorted.sort(
        (a, b) =>
          Number(a.commuteTime || Number.POSITIVE_INFINITY) -
          Number(b.commuteTime || Number.POSITIVE_INFINITY)
      );
    }
    return sorted;
  }, [properties, filters, sortBy]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.locality.trim()) {
      chips.push({ key: "locality", label: `Area: ${filters.locality.trim()}` });
    }
    if (filters.budget) {
      chips.push({
        key: "budget",
        label: `Max ${formatINR(filters.budget) || `₹${filters.budget}`}`,
      });
    }
    if (filters.bhk) {
      chips.push({
        key: "bhk",
        label: filters.bhk === "4" ? "4+ BHK" : `${filters.bhk} BHK`,
      });
    }
    if (filters.commuteTime) {
      chips.push({
        key: "commuteTime",
        label: `≤ ${filters.commuteTime} mins`,
      });
    }
    return chips;
  }, [filters]);

  const inputClass =
    "min-h-[46px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition hover:border-stone-400 focus-visible:border-[#0f766e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3aa39f]/35";

  return (
    <div className="min-h-screen bg-[#f6f1e7] font-playfair text-stone-900">
      {/* Hero Banner */}
      <header className="relative mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl shadow-lg">
          <img
            className="h-56 w-full object-cover object-center sm:h-72"
            src={img}
            alt="Modern residential homes available for rent"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-stone-950/80 via-stone-900/55 to-stone-900/20"
            aria-hidden="true"
          />

          <div className="absolute inset-0 flex flex-col justify-between p-6 pb-20 sm:p-10 sm:pb-24">
            <div className="flex items-start justify-between gap-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                <span
                  className="h-2 w-2 rounded-full bg-[#5eead4]"
                  aria-hidden="true"
                />
                360° VR Verified Homes
              </span>

              <button
                type="button"
                onClick={toggleDrawer}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-stone-900 shadow-md transition hover:bg-[#f0faf9] hover:text-[#0f766e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5eead4]"
              >
                <svg
                  className="h-4 w-4 text-rose-600"
                  viewBox="0 0 24 24"
                  fill={shortlistData.length > 0 ? "currentColor" : "none"}
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                  />
                </svg>
                <span className="hidden sm:inline">My Watchlist</span>
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-stone-900 px-1.5 text-[11px] font-bold text-white">
                  {shortlistData.length}
                </span>
              </button>
            </div>

            <div className="max-w-2xl">
              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Find Your Perfect Home
              </h1>
              <p className="mt-2 max-w-xl text-sm text-stone-200 sm:text-base">
                Compare true monthly costs, commute times, and explore every room in
                360° before you visit.
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Search & Filter Panel */}
      <section className="relative z-10 mx-auto -mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        <search className="block rounded-2xl border border-[#e5ddd0] bg-white p-5 shadow-xl shadow-stone-900/5 sm:p-6">
          <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              {/* Locality */}
              <div className="md:col-span-4">
                <label
                  htmlFor="filter-locality"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600"
                >
                  Locality or Property
                </label>
                <div className="relative">
                  <svg
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                    />
                  </svg>
                  <input
                    id="filter-locality"
                    type="text"
                    name="locality"
                    value={filters.locality}
                    onChange={handleFilterChange}
                    className={`${inputClass} pl-10 pr-9`}
                    placeholder="Locality (e.g., Gwalior)"
                  />
                  {filters.locality && (
                    <button
                      type="button"
                      onClick={() => clearFilter("locality")}
                      aria-label="Clear locality filter"
                      className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              {/* Max Budget */}
              <div className="md:col-span-3">
                <label
                  htmlFor="filter-budget"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600"
                >
                  Max Budget (₹)
                </label>
                <div className="relative">
                  <span
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-stone-500"
                    aria-hidden="true"
                  >
                    ₹
                  </span>
                  <input
                    id="filter-budget"
                    type="number"
                    name="budget"
                    min="0"
                    value={filters.budget}
                    onChange={handleFilterChange}
                    className={`${inputClass} pl-8 tabular-nums`}
                    placeholder="Max Budget (₹)"
                  />
                </div>
              </div>

              {/* Max Commute */}
              <div className="md:col-span-2">
                <label
                  htmlFor="filter-commute"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600"
                >
                  Max Commute
                </label>
                <div className="relative">
                  <input
                    id="filter-commute"
                    type="number"
                    name="commuteTime"
                    min="0"
                    value={filters.commuteTime}
                    onChange={handleFilterChange}
                    className={`${inputClass} pr-12 tabular-nums`}
                    placeholder="30"
                  />
                  <span
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-stone-500"
                    aria-hidden="true"
                  >
                    mins
                  </span>
                </div>
              </div>

              {/* BHK Select */}
              <div className="md:col-span-3">
                <label
                  htmlFor="filter-bhk"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600"
                >
                  Configuration
                </label>
                <select
                  id="filter-bhk"
                  name="bhk"
                  value={filters.bhk}
                  onChange={handleFilterChange}
                  className={inputClass}
                >
                  <option value="">Any BHK</option>
                  <option value="1">1 BHK / 1 Big Hall</option>
                  <option value="2">2 BHK</option>
                  <option value="3">3 BHK</option>
                  <option value="4">4+ BHK</option>
                </select>
              </div>
            </div>

            {/* Interactive Quick-Filter Strips */}
            <div className="flex flex-col gap-3 border-t border-[#ece5d8] pt-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="tenant-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="mr-1 shrink-0 text-xs font-semibold text-stone-500">
                  BHK:
                </span>
                {BHK_OPTIONS.map((opt) => {
                  const active = filters.bhk === opt.value;
                  return (
                    <button
                      key={opt.value || "any"}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, bhk: opt.value }))
                      }
                      aria-pressed={active}
                      className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        active
                          ? "border-stone-900 bg-stone-900 text-white"
                          : "border-stone-200 bg-[#faf7f2] text-stone-700 hover:border-stone-400"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="tenant-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="mr-1 shrink-0 text-xs font-semibold text-stone-500">
                  Budget:
                </span>
                {QUICK_BUDGETS.map((opt) => {
                  const active = filters.budget === opt.value;
                  return (
                    <button
                      key={opt.value || "any-budget"}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, budget: opt.value }))
                      }
                      aria-pressed={active}
                      className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold tabular-nums transition ${
                        active
                          ? "border-[#0f766e] bg-[#0f766e] text-white"
                          : "border-stone-200 bg-[#faf7f2] text-stone-700 hover:border-[#0f766e]/60"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Filter Chips */}
            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-medium text-stone-500">Active:</span>
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => clearFilter(chip.key)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#c4e6e3] bg-[#f0faf9] px-3 py-1 text-xs font-semibold text-[#0f766e] transition hover:bg-[#ddf2ef]"
                  >
                    {chip.label}
                    <span aria-hidden="true" className="text-sm leading-none">
                      ×
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="ml-1 text-xs font-semibold text-stone-600 underline-offset-2 hover:text-stone-900 hover:underline"
                >
                  Clear all
                </button>
              </div>
            )}
          </form>
        </search>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
        {/* Results Toolbar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-stone-900">
              Available Properties
            </h2>
            <p className="text-xs text-stone-500 sm:text-sm" role="status">
              {isLoadingProperties
                ? "Loading listings..."
                : `Showing ${filteredProperties.length} of ${properties.length} ${
                    properties.length === 1 ? "property" : "properties"
                  }`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="sort-properties"
                className="text-xs font-semibold text-stone-600"
              >
                Sort:
              </label>
              <select
                id="sort-properties"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="min-h-[38px] rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 focus-visible:border-[#0f766e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3aa39f]/35"
              >
                <option value="featured">Featured</option>
                <option value="rent-asc">Rent: Low to High</option>
                <option value="rent-desc">Rent: High to Low</option>
                <option value="commute">Shortest Commute</option>
              </select>
            </div>

            {/* View Toggle */}
            <div
              className="inline-flex rounded-xl border border-stone-300 bg-white p-0.5"
              role="group"
              aria-label="Layout view"
            >
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                aria-label="List view"
                className={`inline-flex h-8 w-9 items-center justify-center rounded-lg transition ${
                  viewMode === "list"
                    ? "bg-stone-900 text-white"
                    : "text-stone-500 hover:text-stone-900"
                }`}
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                  />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                aria-label="Grid view"
                className={`inline-flex h-8 w-9 items-center justify-center rounded-lg transition ${
                  viewMode === "grid"
                    ? "bg-stone-900 text-white"
                    : "text-stone-500 hover:text-stone-900"
                }`}
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.75 3.75h6.5v6.5h-6.5v-6.5zM13.75 3.75h6.5v6.5h-6.5v-6.5zM3.75 13.75h6.5v6.5h-6.5v-6.5zM13.75 13.75h6.5v6.5h-6.5v-6.5z"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Listings */}
        {isLoadingProperties ? (
          <div className="space-y-6">
            <PropertySkeleton />
            <PropertySkeleton />
          </div>
        ) : filteredProperties.length > 0 ? (
          <div
            className={
              viewMode === "grid"
                ? "grid grid-cols-1 gap-6 md:grid-cols-2"
                : "space-y-6"
            }
          >
            {filteredProperties.map((item) => (
              <Tenantcard
                key={item._id || item.id}
                props={item}
                viewMode={viewMode}
                isShortlisted={shortlistIds.has(item._id || item.id)}
                onToggleShortlist={handleToggleShortlist}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d6cbb8] bg-white/80 px-6 py-14 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f0eadc] text-[#5c4a36]">
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-stone-900">
              No matching properties found
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-stone-500">
              {properties.length === 0
                ? "No listings are available right now. Check back shortly or explore our featured spaces below."
                : "Try loosening your budget, locality, BHK, or commute time filters."}
            </p>
            {activeChips.length > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-5 inline-flex min-h-[42px] items-center rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f766e]"
              >
                Reset filters
              </button>
            )}
          </div>
        )}

        {/* Featured Campus / Showcase Spaces */}
        <section className="mt-14">
          <div className="mb-6 flex items-center gap-4">
            <h2 className="text-xl font-bold text-stone-900">Featured Spaces</h2>
            <div className="h-px flex-1 bg-[#e0d6c5]" aria-hidden="true" />
          </div>
          <div
            className={
              viewMode === "grid"
                ? "grid grid-cols-1 gap-6 md:grid-cols-2"
                : "space-y-6"
            }
          >
            <Tenantcard1 viewMode={viewMode} />
            <Tenantcard2 viewMode={viewMode} />
          </div>
        </section>
      </main>

      {/* Slide-over Watchlist Drawer (native <dialog>) */}
      <ModalDialog
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        ariaLabelledBy="watchlist-drawer-title"
        variant="drawer"
      >
        <div
          data-dialog-panel
          className="flex h-full w-full flex-col bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-[#ece5d8] px-6 py-5">
            <div>
              <h1
                id="watchlist-drawer-title"
                className="text-xl font-bold text-stone-900"
              >
                My Watchlist
              </h1>
              <p className="text-xs text-stone-500">
                {shortlistData.length}{" "}
                {shortlistData.length === 1 ? "saved property" : "saved properties"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-stone-700 transition hover:bg-stone-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
              aria-label="Close watchlist"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="tenant-drawer-scroll flex-1 overflow-y-auto p-5">
            {isLoadingShortlist ? (
              <div className="space-y-4">
                <div className="h-44 animate-pulse rounded-xl bg-[#f0eadc]" />
                <div className="h-44 animate-pulse rounded-xl bg-[#f0eadc]" />
              </div>
            ) : shortlistData.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f6f1e7] text-stone-400">
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                    />
                  </svg>
                </div>
                <h2 className="text-base font-bold text-stone-800">
                  Your watchlist is empty
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-stone-500">
                  Tap the heart icon on any listing to save and compare your favorite
                  homes here.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {shortlistData.map((item) => (
                  <div
                    key={item._id}
                    className="overflow-hidden rounded-xl border border-[#e5ddd0] bg-[#faf7f2] transition hover:border-[#cfc4b2]"
                  >
                    <div className="h-36 w-full overflow-hidden bg-stone-200">
                      {item.VRImage ? (
                        <img
                          src={item.VRImage}
                          alt={item.title || "Saved listing"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-stone-500">
                          No preview available
                        </div>
                      )}
                    </div>
                    <div className="bg-white p-4">
                      <h3 className="truncate text-base font-bold text-stone-900">
                        {item.title || "Untitled Property"}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-stone-500">
                        {item.location}
                      </p>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <p className="text-sm font-bold tabular-nums text-[#0f766e]">
                          {formatINR(item.rent || item.price) ||
                            `₹${item.rent || item.price}`}
                          <span className="text-xs font-normal text-stone-500">
                            {" "}
                            /mo
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={() => handleRemoveFromShortlist(item._id)}
                          className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </ModalDialog>

      <AiChatWidget />
    </div>
  );
}

export default Tenant;
