"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LoaderCircle, MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { LatLng } from "@/lib/geo";
import { searchPlaces, SearchNeedsSubmit, type Place } from "@/lib/queries/geocode";

/** Area / address search with keyboard-friendly suggestions. */
export function SearchBox({
  near,
  onPick,
  className,
}: {
  near: LatLng;
  onPick: (place: Place) => void;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Set when live suggestions are down but Enter can still search (see /api/geocode).
  const [needsSubmit, setNeedsSubmit] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const nearRef = useRef(near);
  useEffect(() => {
    nearRef.current = near;
  }, [near]);

  // Debounced search; cancels the previous request as you type.
  // Short queries do nothing: the list is hidden for them (see showList).
  const submitRef = useRef<AbortController | null>(null);
  const run = (q: string, signal: AbortSignal, submit: boolean) => {
    setLoading(true);
    searchPlaces(q, nearRef.current, signal, submit)
      .then((r) => {
        setResults(r);
        setError(null);
        setNeedsSubmit(false);
        setActive(r.length ? 0 : -1);
      })
      .catch((e: unknown) => {
        if ((e as Error).name === "AbortError") return;
        setResults([]);
        setActive(-1);
        if (e instanceof SearchNeedsSubmit) {
          setNeedsSubmit(true);
          setError(null);
        } else {
          setNeedsSubmit(false);
          setError("Search isn't working right now. Try again in a minute, or move the map instead.");
        }
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });
  };

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => run(q, ctrl.signal, false), 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
      submitRef.current?.abort();
    };
  }, [query]);

  const submit = () => {
    const q = query.trim();
    if (q.length < 2) return;
    submitRef.current?.abort();
    const ctrl = new AbortController();
    submitRef.current = ctrl;
    setOpen(true);
    run(q, ctrl.signal, true);
  };

  const pick = (p: Place) => {
    onPick(p);
    setQuery(p.name);
    setOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const showList = open && query.trim().length >= 2;

  return (
    <div className={cn("relative", className)}>
      <div className="flex h-12 items-center gap-2 rounded-full border border-hairline bg-white pl-4 pr-1.5 shadow-soft-sm focus-within:border-deep/40">
        <Search className="size-4 shrink-0 text-ink-70" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && needsSubmit && !loading) {
              e.preventDefault();
              submit();
              return;
            }
            if (!showList || results.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => (a + 1) % results.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => (a - 1 + results.length) % results.length);
            } else if (e.key === "Enter" && active >= 0) {
              e.preventDefault();
              pick(results[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder="Search an area or address"
          aria-label="Search an area or address"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
        />
        {loading ? <LoaderCircle className="size-4 animate-spin text-ink-muted" aria-hidden /> : null}
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setResults([]);
              setError(null);
              setNeedsSubmit(false);
            }}
            className="grid size-9 place-items-center rounded-full text-ink-70 hover:bg-black/5"
            aria-label="Clear search"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      {showList ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-[calc(100%+8px)] z-50 max-h-80 animate-pop-in overflow-auto rounded-3xl border border-hairline bg-white p-2 shadow-soft-lg"
        >
          {error ? (
            <li className="px-4 py-3 text-sm text-ink-70">{error}</li>
          ) : needsSubmit && !loading ? (
            <li>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  submit();
                }}
                className="w-full rounded-2xl px-4 py-3 text-left text-sm text-ink-70 hover:bg-section"
              >
                Live suggestions are down. Press Enter or tap here to search for &ldquo;{query.trim()}&rdquo;.
              </button>
            </li>
          ) : results.length === 0 && !loading ? (
            <li className="px-4 py-3 text-sm text-ink-70">No places found. Try a nearby landmark.</li>
          ) : (
            results.map((r, i) => (
              <li
                key={r.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(r);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-2xl px-3 py-2.5",
                  i === active ? "bg-mint" : "hover:bg-section",
                )}
              >
                <MapPin className="mt-0.5 size-4 shrink-0 text-deep" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] text-ink">{r.name}</span>
                  {r.detail ? <span className="block truncate text-xs text-ink-muted">{r.detail}</span> : null}
                </span>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
