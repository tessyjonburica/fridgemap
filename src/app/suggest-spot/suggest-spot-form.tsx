"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertCircle, Check, LoaderCircle, LocateFixed } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { DEFAULT_CENTER, type LatLng } from "@/lib/geo";
import { reverseGeocode } from "@/lib/queries/geocode";
import { SPOT_KINDS, spotSchema, type SpotInput } from "@/lib/validation/spot";
import type { SpotKind } from "@/lib/spots";
import { useGeolocation } from "@/hooks/use-geolocation";
import { Button, ButtonLink } from "@/components/ui/button";
import { SearchBox } from "@/components/map/search-box";
import { FridgeSticker, SparkleSticker } from "@/components/stickers/stickers";
import { StickerBurst } from "@/components/ui/sticker-burst";
import type { LocationPickerHandle } from "@/components/map/location-picker";
import { suggestSpot } from "./actions";

const LocationPicker = dynamic(() => import("@/components/map/location-picker").then((m) => m.LocationPicker), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#F4F1E3]" aria-label="Loading map" />,
});

type Fields = {
  name: string;
  kind: SpotKind | null;
  point: LatLng | null;
  address: string;
  areaLabel: string;
  hoursText: string;
  description: string;
};

type FieldKey = "name" | "kind" | "point" | "address" | "areaLabel" | "hoursText" | "description";

const inputCls =
  "w-full rounded-card-sm border-2 border-hairline bg-white px-4 text-[17px] text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-deep/50 aria-[invalid=true]:border-error/60";

function toInput(f: Fields): Partial<SpotInput> {
  return {
    name: f.name,
    kind: f.kind ?? undefined,
    lat: f.point?.lat,
    lng: f.point?.lng,
    address: f.address,
    areaLabel: f.areaLabel,
    hoursText: f.hoursText,
    description: f.description,
  };
}

function errorsOf(f: Fields): Partial<Record<FieldKey, string>> {
  const parsed = spotSchema.safeParse(toInput(f));
  if (parsed.success) return {};
  const out: Partial<Record<FieldKey, string>> = {};
  for (const issue of parsed.error.issues) {
    const k = issue.path[0];
    const key: FieldKey = k === "lat" || k === "lng" ? "point" : (k as FieldKey);
    out[key] ??= issue.message;
  }
  return out;
}

export function SuggestSpotForm() {
  const [f, setF] = useState<Fields>({
    name: "",
    kind: null,
    point: null,
    address: "",
    areaLabel: "",
    hoursText: "",
    description: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [areaLoading, setAreaLoading] = useState(false);
  const areaEdited = useRef(false);
  const addressEdited = useRef(false);
  const pickerRef = useRef<LocationPickerHandle>(null);
  const geo = useGeolocation();

  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => setF((prev) => ({ ...prev, [k]: v }));
  const errors = submitted ? errorsOf(f) : {};

  // Fill the area name from the pin, unless they typed their own.
  const lat = f.point?.lat;
  const lng = f.point?.lng;
  useEffect(() => {
    if (lat === undefined || lng === undefined || areaEdited.current) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setAreaLoading(true);
      reverseGeocode({ lat, lng }, ctrl.signal)
        .then((r) => {
          if (areaEdited.current) return;
          if (r.area) set("areaLabel", r.area);
          if (!addressEdited.current && r.address) set("address", r.address.slice(0, 200));
        })
        .catch(() => {})
        .finally(() => setAreaLoading(false));
    }, 500);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [lat, lng]);

  const locate = async () => {
    const p = await geo.locate();
    if (p) {
      set("point", p);
      pickerRef.current?.flyTo(p, 16);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setServerError(null);
    const errs = errorsOf(f);
    if (Object.keys(errs).length > 0) {
      const first = (["name", "kind", "point", "address", "areaLabel", "hoursText", "description"] as const).find((k) => errs[k]);
      document.getElementById(`field-${first}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSending(true);
    const res = await suggestSpot(toInput(f)).catch(() => ({ ok: false as const, error: "We couldn't reach FridgeMap. Check your connection and try again." }));
    setSending(false);
    if (res.ok) {
      setDone(f.name.trim());
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setServerError(res.error);
    }
  };

  if (done) {
    return (
      <section className="relative overflow-hidden rounded-card border-2 border-deep bg-mint p-6 text-center" aria-live="polite">
        <StickerBurst />
        <FridgeSticker className="mx-auto size-16 animate-pop-in" />
        <h1 className="mt-3 text-2xl text-ink">Thanks for adding {done}!</h1>
        <p className="mx-auto mt-2 max-w-sm leading-relaxed text-ink-70">
          Someone on the FridgeMap team will check it soon. Once it&apos;s approved it shows up on the map for everyone, and
          givers can post when it&apos;s freshly stocked.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <ButtonLink href="/map">Back to the map</ButtonLink>
          <ButtonLink href="/me" variant="ghost">
            See my suggestions
          </ButtonLink>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <header className="relative">
        <SparkleSticker className="absolute -top-1 right-0 size-12 rotate-12 opacity-90" />
        <h1 className="pr-14 text-3xl leading-tight text-ink">Suggest a spot</h1>
        <p className="mt-2 max-w-md leading-relaxed text-ink-70">
          Know a community fridge, food bank or place that often gives food away? Add it so neighbours can find it.
        </p>
      </header>

      <Field id="name" label="Name of the place" error={errors.name}>
        <input
          id="field-name"
          value={f.name}
          onChange={(e) => set("name", e.target.value)}
          maxLength={80}
          placeholder="e.g. Yaba Community Fridge"
          aria-invalid={!!errors.name}
          className={cn(inputCls, "h-14")}
          autoComplete="off"
        />
      </Field>

      <Field id="kind" label="What kind of place?" error={errors.kind} as="div">
        <div id="field-kind" role="radiogroup" aria-label="Kind of place" className="grid gap-2 sm:grid-cols-2">
          {SPOT_KINDS.map((k) => {
            const selected = f.kind === k.value;
            return (
              <button
                key={k.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => set("kind", k.value)}
                className={cn(
                  "relative flex min-h-16 flex-col items-start justify-center rounded-card-sm border-2 px-4 py-2.5 text-left transition-all active:scale-[0.98]",
                  selected ? "border-deep bg-mint shadow-soft-sm" : "border-hairline bg-white hover:border-deep/30",
                )}
              >
                <span className="text-[15px] text-ink">{k.label}</span>
                <span className="text-xs text-ink-muted">{k.hint}</span>
                {selected ? (
                  <span className="absolute right-3 top-3 grid size-5 animate-pop-in place-items-center rounded-full bg-deep text-white">
                    <Check className="size-3" strokeWidth={3} aria-hidden />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </Field>

      <Field id="point" label="Where is it?" hint="Search for the address or move the map to put the pin on the entrance." error={errors.point} as="div">
        <div className="space-y-3" id="field-point">
          <div className="flex flex-col gap-2 sm:flex-row">
            <SearchBox
              near={f.point ?? DEFAULT_CENTER}
              className="flex-1"
              onPick={(place) => {
                set("point", place.center);
                pickerRef.current?.flyTo(place.center, 16);
                if (!addressEdited.current) {
                  set("address", [place.name, place.detail.split(",")[0]].filter(Boolean).join(", ").slice(0, 200));
                }
              }}
            />
            <Button
              variant="ghost"
              onClick={() => void locate()}
              loading={geo.status === "locating"}
              icon={<LocateFixed className="size-4" aria-hidden />}
              className="bg-white"
            >
              I&apos;m there now
            </Button>
          </div>
          {geo.status === "denied" || geo.status === "unavailable" ? (
            <p className="text-sm text-ink-70">We couldn&apos;t get your location. Search for the address or move the map instead.</p>
          ) : null}
          <div
            className={cn(
              "relative h-72 overflow-hidden rounded-card border-2 sm:h-80",
              errors.point ? "border-error/60" : "border-hairline",
            )}
          >
            <LocationPicker
              ref={pickerRef}
              value={f.point}
              approximate={false}
              onChange={(p) => set("point", p)}
              className="h-full w-full"
            />
            {!f.point ? (
              <p className="pointer-events-none absolute inset-x-3 top-3 rounded-full bg-white/95 px-4 py-2 text-center text-sm text-ink shadow-soft-sm">
                Move the map to put the pin on the place
              </p>
            ) : null}
          </div>
        </div>
      </Field>

      <div className="grid gap-8 sm:grid-cols-2 sm:gap-4">
        <Field id="areaLabel" label="Area" hint="Filled in from the pin, e.g. “Yaba”" error={errors.areaLabel}>
          <div className="relative">
            <input
              id="field-areaLabel"
              value={f.areaLabel}
              onChange={(e) => {
                areaEdited.current = e.target.value.trim().length > 0;
                set("areaLabel", e.target.value);
              }}
              maxLength={80}
              className={cn(inputCls, "h-14")}
              autoComplete="off"
            />
            {areaLoading ? (
              <LoaderCircle className="absolute right-4 top-1/2 size-4 -translate-y-1/2 animate-spin text-ink-muted" aria-hidden />
            ) : null}
          </div>
        </Field>
        <Field id="hoursText" label="Opening hours" hint="Optional, e.g. “Every day, 8am to 8pm”" error={errors.hoursText}>
          <input
            id="field-hoursText"
            value={f.hoursText}
            onChange={(e) => set("hoursText", e.target.value)}
            maxLength={120}
            className={cn(inputCls, "h-14")}
            autoComplete="off"
          />
        </Field>
      </div>

      <Field id="address" label="Address" hint="Optional. Helps people find the door." error={errors.address}>
        <input
          id="field-address"
          value={f.address}
          onChange={(e) => {
            addressEdited.current = e.target.value.trim().length > 0;
            set("address", e.target.value);
          }}
          maxLength={200}
          className={cn(inputCls, "h-14")}
          autoComplete="street-address"
        />
      </Field>

      <Field
        id="description"
        label="Anything else?"
        hint="Optional. What's usually there, who runs it, how to get food."
        error={errors.description}
      >
        <textarea
          id="field-description"
          value={f.description}
          onChange={(e) => set("description", e.target.value)}
          maxLength={500}
          rows={3}
          className={cn(inputCls, "py-3 leading-relaxed")}
        />
      </Field>

      <div className="space-y-3">
        {serverError ? (
          <p className="flex items-center gap-2 rounded-card-sm bg-blush p-4 text-sm text-ink" role="alert">
            <AlertCircle className="size-4 shrink-0 text-error" aria-hidden />
            {serverError}
          </p>
        ) : submitted && Object.keys(errors).length > 0 ? (
          <p className="text-center text-sm text-error" role="alert">
            A few details need another look.
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" loading={sending}>
          Send for review
        </Button>
        <p className="text-center text-xs text-ink-muted">
          The FridgeMap team checks every spot before it goes on the map.
        </p>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
  as = "label",
}: {
  id: FieldKey;
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  as?: "label" | "div";
}) {
  const Label = as === "label" ? "label" : "p";
  return (
    <section>
      <Label {...(as === "label" ? { htmlFor: `field-${id}` } : {})} className="block text-lg text-ink">
        {label}
      </Label>
      {hint ? <p className="mt-0.5 text-sm text-ink-70">{hint}</p> : null}
      <div className="mt-3">{children}</div>
      {error ? (
        <p role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-error">
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : null}
    </section>
  );
}
