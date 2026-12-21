import React, { useState } from "react";
import Panorama from "../PanaromaViewer/Panaroma";
import DynamicGoogleMap from "../components/Map";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "react-toastify";
import {
  ListenButton,
  ModalDialog,
  formatINR,
  getFurnishingBadgeClass,
  isLongText,
  truncateText,
} from "./TenantUI";

function Tenantcard({
  props,
  viewMode = "list",
  isShortlisted = false,
  onToggleShortlist,
}) {
  const { token } = useAuth();
  const [showPanorama, setShowPanorama] = useState(false);
  const [showMapPopup, setShowMapPopup] = useState(false);
  const [showOwnerPopup, setShowOwnerPopup] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [localSaved, setLocalSaved] = useState(isShortlisted);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

  if (!props) return null;

  const propertyId = props._id || props.id;
  const saved = onToggleShortlist ? isShortlisted : localSaved;
  const isGrid = viewMode === "grid";

  const rentFormatted = formatINR(props.rent || props.price || 0) || "₹0";
  const trueCostFormatted = formatINR(props.trueMonthlyCost);
  const maintenanceFormatted = formatINR(props.maintenance);
  const depositFormatted = formatINR(props.deposit);

  const descriptionText = props.description || "No description available";
  const hasLongDescription = isLongText(descriptionText, isGrid ? 16 : 24);
  const displayedDescription = isExpanded
    ? descriptionText
    : truncateText(descriptionText, isGrid ? 16 : 24);

  const headingText = props.title || props.size || "Untitled Property";
  const configText = props.bhk || props.size || "";
  const fullAddress = [props.location || "Address not provided", props.pincode]
    .filter(Boolean)
    .join(" · ");

  const ownerModalTitleId = `owner-modal-title-${propertyId || "item"}`;
  const mapModalTitleId = `map-modal-title-${propertyId || "item"}`;

  const handleShortlist = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      if (onToggleShortlist) {
        await onToggleShortlist(propertyId);
        return;
      }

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
        setLocalSaved((prev) => !prev);
        toast.success(res.message);
      } else {
        toast.error(res.message || "Failed to update shortlist");
      }
    } catch (error) {
      console.error(error);
      toast.error("Network error while shortlisting");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyPhone = async () => {
    if (!props.contact) return;
    try {
      await navigator.clipboard.writeText(String(props.contact));
      setCopiedPhone(true);
      toast.success("Phone number copied");
      setTimeout(() => setCopiedPhone(false), 1800);
    } catch {
      toast.info("Select and copy the number manually");
    }
  };

  return (
    <>
      <article
        className={`tenant-card-animate group overflow-hidden rounded-2xl border border-[#e5ddd0] bg-white font-playfair shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cfc4b2] hover:shadow-lg ${
          isGrid ? "flex h-full flex-col" : "flex flex-col lg:flex-row"
        }`}
      >
        {/* Media Pane */}
        <div
          className={`relative shrink-0 overflow-hidden bg-stone-200 ${
            isGrid
              ? "aspect-[16/10] w-full"
              : "aspect-[16/10] w-full lg:aspect-auto lg:min-h-[290px] lg:w-[340px] xl:w-[370px]"
          }`}
        >
          {props.VRImage ? (
            <img
              src={props.VRImage}
              alt={headingText}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#efe9dc] text-stone-500">
              <svg
                className="h-9 w-9 text-stone-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75"
                />
              </svg>
              <span className="text-xs font-medium">No 360° preview</span>
            </div>
          )}

          {/* Subtle gradient scrim for top/bottom badges */}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-stone-950/45 via-transparent to-stone-950/20"
            aria-hidden="true"
          />

          {/* Top-left 360° Tour trigger badge */}
          {props.VRImage && (
            <button
              type="button"
              onClick={() => setShowPanorama(true)}
              className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-stone-950/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-[#0f766e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <svg
                className="h-3.5 w-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.6 9h16.8M3.6 15h16.8"
                />
              </svg>
              360° Tour
            </button>
          )}

          {/* Top-right Save / Heart button */}
          <button
            type="button"
            onClick={handleShortlist}
            disabled={isSaving}
            aria-pressed={saved}
            aria-label={saved ? "Remove from watchlist" : "Save to watchlist"}
            className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
              saved
                ? "bg-rose-600 text-white hover:bg-rose-700"
                : "bg-white/90 text-stone-700 hover:bg-white hover:text-rose-600"
            }`}
          >
            <svg
              className="h-[18px] w-[18px]"
              viewBox="0 0 24 24"
              fill={saved ? "currentColor" : "none"}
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
          </button>

          {/* Bottom-left quick commute badge */}
          {props.commuteTime ? (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-stone-800 backdrop-blur-sm">
              <svg
                className="h-3.5 w-3.5 text-[#0f766e]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              {props.commuteTime} mins commute
            </span>
          ) : null}
        </div>

        {/* Details Pane */}
        <div className="flex min-w-0 flex-1 flex-col justify-between p-5 sm:p-6">
          <div>
            {/* Top meta chips + title */}
            <div className="flex flex-wrap items-center gap-2">
              {configText && (
                <span className="inline-flex items-center rounded-md bg-[#f0eadc] px-2.5 py-0.5 text-xs font-semibold text-[#5c4a36]">
                  {configText}
                </span>
              )}
              <span
                className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${getFurnishingBadgeClass(
                  props.furnished
                )}`}
              >
                {props.furnished || "Furnishing not specified"}
              </span>
            </div>

            <div className="mt-2.5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-xl font-bold leading-snug tracking-tight text-stone-900">
                  {headingText}
                </h3>
                <p className="mt-1 flex items-start gap-1.5 text-sm text-stone-600">
                  <svg
                    className="mt-0.5 h-4 w-4 shrink-0 text-stone-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
                    />
                  </svg>
                  <span className="line-clamp-2">{fullAddress}</span>
                </p>
              </div>
            </div>

            {/* Pricing Strip */}
            <div
              className={`mt-4 grid gap-3 rounded-xl border border-[#ece5d8] bg-[#faf7f2] p-3.5 ${
                isGrid ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"
              }`}
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                  Monthly Rent
                </p>
                <p className="mt-0.5 text-lg font-bold tabular-nums text-stone-900">
                  {rentFormatted}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0f766e]">
                  True Monthly Cost
                </p>
                <p className="mt-0.5 text-lg font-bold tabular-nums text-[#0f766e]">
                  {trueCostFormatted || "N/A"}
                </p>
              </div>

              <div className={isGrid ? "col-span-2 border-t border-[#e5ddd0] pt-2 sm:pt-2" : ""}>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                  Deposit / Maint.
                </p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-stone-700">
                  {depositFormatted || "—"}
                  {maintenanceFormatted ? ` · ${maintenanceFormatted}/mo` : ""}
                </p>
              </div>
            </div>

            {/* Description + Audio */}
            <div className="mt-4">
              <p className="text-sm leading-relaxed text-stone-600">
                <span className="font-semibold text-stone-800">About: </span>
                {displayedDescription}
                {hasLongDescription && (
                  <button
                    type="button"
                    onClick={() => setIsExpanded((prev) => !prev)}
                    className="ml-1.5 font-semibold text-[#0f766e] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                  >
                    {isExpanded ? "Show less" : "Read more"}
                  </button>
                )}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <ListenButton text={descriptionText} />
                {props.amenities && (
                  <span className="truncate text-xs text-stone-500">
                    <span className="font-medium text-stone-700">Amenities:</span>{" "}
                    {props.amenities}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#ece5d8] pt-4">
            <button
              type="button"
              onClick={() => setShowMapPopup(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
            >
              <svg
                className="h-4 w-4 text-[#0f766e]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z"
                />
              </svg>
              View Location
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowOwnerPopup(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
              >
                <svg
                  className="h-4 w-4 text-stone-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
                  />
                </svg>
                Contact Owner
              </button>

              {props.VRImage && (
                <button
                  type="button"
                  onClick={() => setShowPanorama(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0f766e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] focus-visible:ring-offset-1"
                >
                  View AR Tour
                </button>
              )}

              <button
                type="button"
                onClick={handleShortlist}
                disabled={isSaving}
                aria-pressed={saved}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
                  saved
                    ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                    : "border-[#c4e6e3] bg-[#f0faf9] text-[#0f766e] hover:bg-[#e1f5f3]"
                }`}
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill={saved ? "currentColor" : "none"}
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
                {saved ? "Saved" : "Shortlist"}
              </button>
            </div>
          </div>
        </div>
      </article>

      {/* Map Modal */}
      <ModalDialog
        open={showMapPopup}
        onClose={() => setShowMapPopup(false)}
        ariaLabelledBy={mapModalTitleId}
      >
        <div
          data-dialog-panel
          className="flex h-[82vh] w-[94vw] max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#e5ddd0] bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between gap-4 border-b border-[#ece5d8] px-5 py-4">
            <div className="min-w-0">
              <h1
                id={mapModalTitleId}
                className="truncate text-lg font-bold text-stone-900"
              >
                {headingText}
              </h1>
              <p className="truncate text-xs text-stone-500">{fullAddress}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowMapPopup(false)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-700 transition hover:bg-stone-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
              aria-label="Close map modal"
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
          <div className="relative flex-1 bg-stone-100">
            <DynamicGoogleMap address={props.location} pincode={props.pincode} />
          </div>
        </div>
      </ModalDialog>

      {/* Fullscreen 360° VR Tour Modal */}
      {props.VRImage && (
        <ModalDialog
          open={showPanorama}
          onClose={() => setShowPanorama(false)}
          ariaLabel={`360 degree virtual tour of ${headingText}`}
          variant="vr"
        >
          <div className="relative h-screen w-screen bg-stone-950">
            <Panorama VRImage={props.VRImage} />
            <div className="absolute left-4 right-4 top-4 z-[10000] flex items-center justify-between gap-3 pointer-events-none">
              <button
                type="button"
                onClick={() => setShowPanorama(false)}
                className="pointer-events-auto inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-stone-900 shadow-lg backdrop-blur-sm transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 19.5L8.25 12l7.5-7.5"
                  />
                </svg>
                Close Tour
              </button>
              <span className="hidden rounded-full bg-stone-950/75 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-sm sm:inline-block">
                Drag to look around · Scroll to zoom
              </span>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* Owner Details Modal */}
      <ModalDialog
        open={showOwnerPopup}
        onClose={() => setShowOwnerPopup(false)}
        ariaLabelledBy={ownerModalTitleId}
      >
        <div
          data-dialog-panel
          className="w-full max-w-md overflow-hidden rounded-2xl border border-[#e5ddd0] bg-white shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#ece5d8] px-6 py-5">
            <div>
              <span className="inline-flex rounded-full bg-[#e6f4f3] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#0f766e]">
                Verified Listing Contact
              </span>
              <h1
                id={ownerModalTitleId}
                className="mt-1.5 text-xl font-bold text-stone-900"
              >
                Owner Details
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setShowOwnerPopup(false)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-700 transition hover:bg-stone-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
              aria-label="Close owner details"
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

          <div className="space-y-4 p-6">
            <div className="rounded-xl bg-[#faf7f2] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                Property
              </p>
              <p className="mt-0.5 font-semibold text-stone-900">{headingText}</p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="flex items-center gap-3 rounded-xl border border-stone-200 p-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f0eadc] font-bold text-[#5c4a36]">
                  {(props.name || "O").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-stone-500">Name</p>
                  <p className="truncate font-semibold text-stone-900">
                    {props.name || "Not Available"}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 p-3.5">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-stone-500">Phone No</p>
                  <p className="font-mono text-base font-semibold text-stone-900">
                    {props.contact || "Not Available"}
                  </p>
                </div>
                {props.contact && (
                  <button
                    type="button"
                    onClick={handleCopyPhone}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
                  >
                    {copiedPhone ? "Copied" : "Copy"}
                  </button>
                )}
              </div>
            </div>

            {props.contact && (
              <a
                href={`tel:${String(props.contact).replace(/\s+/g, "")}`}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f766e]"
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
                    d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
                  />
                </svg>
                Call Owner
              </a>
            )}
          </div>
        </div>
      </ModalDialog>
    </>
  );
}

export default Tenantcard;
