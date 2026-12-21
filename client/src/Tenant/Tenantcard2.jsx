import React, { useState } from "react";
import Panorama from "../PanaromaViewer/Panaroma";
import DynamicGoogleMap2 from "../components/Map2";
import lec2 from "../assets/lec2.jpg";
import { ListenButton, ModalDialog, isLongText, truncateText } from "./TenantUI";

const DESCRIPTION =
  "Computer Programming Lab is a learning setup which started in 2016 at IIIT NR with focus on developing the program in high level language and translation into machine level language. Computer Programming lab is a hands-on project and assignment-based learning space where students will gain strong practical and technical skills in various programming languages including C, Python and Java, UNIX/Linux: shell, tools, utilities and programming environments, user interfaces, and software engineering principles. The interactive experiments in this lab will give the students an opportunity for learning and better understanding of the basic concepts and constructs of computer programming as well as advanced methodology concepts like Deep learning, Big data Technologies, Artificial Intelligence, Computational Intelligence etc.";

function Tenantcard2({ viewMode = "list" }) {
  const [showPanorama, setShowPanorama] = useState(false);
  const [showMapPopup, setShowMapPopup] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const image = lec2;
  const isGrid = viewMode === "grid";
  const hasLongDescription = isLongText(DESCRIPTION, isGrid ? 16 : 24);
  const displayedDescription = isExpanded
    ? DESCRIPTION
    : truncateText(DESCRIPTION, isGrid ? 16 : 24);

  return (
    <>
      <article
        className={`tenant-card-animate group overflow-hidden rounded-2xl border border-[#e5ddd0] bg-white font-playfair shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cfc4b2] hover:shadow-lg ${
          isGrid ? "flex h-full flex-col" : "flex flex-col lg:flex-row"
        }`}
      >
        <div
          className={`relative shrink-0 overflow-hidden bg-stone-200 ${
            isGrid
              ? "aspect-[16/10] w-full"
              : "aspect-[16/10] w-full lg:aspect-auto lg:min-h-[290px] lg:w-[340px] xl:w-[370px]"
          }`}
        >
          <img
            src={image}
            alt="IIITM CDP Cell Generic Computer Lab"
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-stone-950/40 via-transparent to-stone-950/20"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={() => setShowPanorama(true)}
            className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-stone-950/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-[#0f766e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            360° Tour
          </button>
          <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-stone-800 backdrop-blur-sm">
            Featured
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between p-5 sm:p-6">
          <div>
            <span className="inline-flex items-center rounded-md bg-[#f0eadc] px-2.5 py-0.5 text-xs font-semibold text-[#5c4a36]">
              IIITM CDP Cell
            </span>
            <h3 className="mt-2.5 text-xl font-bold leading-snug tracking-tight text-stone-900">
              Generic Computer Lab
            </h3>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-stone-600">
              <svg
                className="h-4 w-4 shrink-0 text-stone-400"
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
              Samta Colony
            </p>

            <div
              className={`mt-4 grid gap-3 rounded-xl border border-[#ece5d8] bg-[#faf7f2] p-3.5 ${
                isGrid ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"
              }`}
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                  Plot Area
                </p>
                <p className="mt-0.5 text-base font-bold text-stone-900">
                  4,000 sq. ft.
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                  Average Price
                </p>
                <p className="mt-0.5 text-base font-bold tabular-nums text-stone-900">
                  ₹50,00,000
                </p>
              </div>
              <div className={isGrid ? "col-span-2 border-t border-[#e5ddd0] pt-2" : ""}>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0f766e]">
                  Price
                </p>
                <p className="mt-0.5 text-base font-bold tabular-nums text-[#0f766e]">
                  ₹10,00,000
                </p>
              </div>
            </div>

            <div className="mt-4">
              <p className="text-sm leading-relaxed text-stone-600">
                <span className="font-semibold text-stone-800">Description: </span>
                {displayedDescription}
                {hasLongDescription && (
                  <button
                    type="button"
                    onClick={() => setIsExpanded((prev) => !prev)}
                    className="ml-1.5 font-semibold text-[#0f766e] underline-offset-2 hover:underline"
                  >
                    {isExpanded ? "Show less" : "Read more"}
                  </button>
                )}
              </p>
              <div className="mt-2.5">
                <ListenButton text={DESCRIPTION} />
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#ece5d8] pt-4">
            <button
              type="button"
              onClick={() => setShowMapPopup(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:border-stone-400 hover:bg-stone-50"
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
              View Location in Map
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPanorama(true)}
                className="inline-flex min-h-[40px] items-center rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50"
              >
                View AR
              </button>
              <a
                href="/Payment"
                className="inline-flex min-h-[40px] items-center rounded-xl bg-stone-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#0f766e]"
              >
                Buy
              </a>
            </div>
          </div>
        </div>
      </article>

      <ModalDialog
        open={showMapPopup}
        onClose={() => setShowMapPopup(false)}
        ariaLabelledBy="featured-map-2-title"
      >
        <div
          data-dialog-panel
          className="flex h-[82vh] w-[94vw] max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#e5ddd0] bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between gap-4 border-b border-[#ece5d8] px-5 py-4">
            <div>
              <h1 id="featured-map-2-title" className="text-lg font-bold text-stone-900">
                Generic Computer Lab
              </h1>
              <p className="text-xs text-stone-500">Samta Colony</p>
            </div>
            <button
              type="button"
              onClick={() => setShowMapPopup(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200"
              aria-label="Close map modal"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="relative flex-1 bg-stone-100">
            <DynamicGoogleMap2 />
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={showPanorama}
        onClose={() => setShowPanorama(false)}
        ariaLabel="360 degree virtual tour of Generic Computer Lab"
        variant="vr"
      >
        <div className="relative h-screen w-screen bg-stone-950">
          <Panorama VRImage={image} />
          <div className="pointer-events-none absolute left-4 right-4 top-4 z-[10000] flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowPanorama(false)}
              className="pointer-events-auto inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-stone-900 shadow-lg hover:bg-white"
            >
              Close Tour
            </button>
            <span className="hidden rounded-full bg-stone-950/75 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-sm sm:inline-block">
              Drag to look around · Scroll to zoom
            </span>
          </div>
        </div>
      </ModalDialog>
    </>
  );
}

export default Tenantcard2;
