"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  Clock,
  EyeOff,
  LoaderCircle,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { FOOD_TAGS, type FoodTag } from "@/lib/food";
import { DEFAULT_CENTER, type LatLng } from "@/lib/geo";
import { photoErrorMessage, shrinkImage, type ShrunkPhoto } from "@/lib/image";
import { reverseGeocode } from "@/lib/queries/geocode";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_WINDOW,
  LIMITS,
  STEP_FIELDS,
  WINDOW_OPTIONS,
  postSchema,
  titleFromTags,
  windowLabel,
  type PostInput,
} from "@/lib/validation/post";
import { useGeolocation } from "@/hooks/use-geolocation";
import { useNow } from "@/hooks/use-now";
import { Button } from "@/components/ui/button";
import { FoodTagToggle } from "@/components/ui/chip";
import { SearchBox } from "@/components/map/search-box";
import type { LocationPickerHandle } from "@/components/map/location-picker";
import { createPost } from "./actions";

const LocationPicker = dynamic(() => import("@/components/map/location-picker").then((m) => m.LocationPicker), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#F4F1E3]" aria-label="Loading map" />,
});

type FormIn = z.input<typeof postSchema>;

const STEPS = [
  { short: "Food", title: "What are you sharing?" },
  { short: "Time", title: "Until when can people pick it up?" },
  { short: "Place", title: "Where's the pickup?" },
] as const;

const DRAFT_KEY = "fridgemap:share-draft:v1";
const COOKED: FoodTag[] = ["cooked_meal", "soup_stew", "rice"];

const DEFAULTS: Partial<FormIn> = {
  tags: [],
  title: "",
  portions: 4,
  note: "",
  windowMinutes: DEFAULT_WINDOW,
  locationMode: "approximate",
  areaLabel: "",
  exactAddress: "",
  pickupInstructions: "",
  photoPath: null,
};

function clock(ms: number) {
  return new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function ShareFlow({ userId }: { userId: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [photo, setPhoto] = useState<(ShrunkPhoto & { url: string }) | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const titleEditedRef = useRef(false);
  const areaEditedRef = useRef(false);
  const addressEditedRef = useRef(false);

  const form = useForm<FormIn, unknown, PostInput>({
    resolver: zodResolver(postSchema),
    defaultValues: DEFAULTS,
    mode: "onTouched",
  });
  const { trigger, handleSubmit, reset } = form;

  // ---- Draft: keep typed details if the page reloads (photos aren't kept) ----
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<FormIn> & { savedAt?: number };
        // Drafts older than a day are stale.
        if (saved.savedAt && Date.now() - saved.savedAt < 86_400_000) {
          const { savedAt: _ignored, ...rest } = saved;
          void _ignored;
          reset({ ...DEFAULTS, ...rest, safetyConfirmed: undefined, photoPath: null });
          if (rest.title) titleEditedRef.current = true;
          if (rest.areaLabel) areaEditedRef.current = true;
          if (rest.exactAddress) addressEditedRef.current = true;
        }
      }
    } catch {
      // Ignore unreadable drafts.
    }
    const sub = form.watch((values, { name }) => {
      // Once a field shows an error, re-check it as it changes so the message clears.
      if (name && name in form.formState.errors) void form.trigger(name);
      try {
        const { safetyConfirmed: _s, photoPath: _p, ...rest } = values;
        void _s;
        void _p;
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...rest, savedAt: Date.now() }));
      } catch {
        // Storage full or blocked: drafts are a nice-to-have.
      }
    });
    return () => sub.unsubscribe();
  }, [form, reset]);

  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.url);
  }, [photo]);

  const goTo = (n: number) => {
    setStep(n);
    setFormError(null);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  };

  const next = async () => {
    const ok = await trigger(STEP_FIELDS[step] as unknown as FieldPath<FormIn>[], { shouldFocus: true });
    if (ok) goTo(step + 1);
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const shrunk = await shrinkImage(file);
      setPhoto({ ...shrunk, url: URL.createObjectURL(shrunk.blob) });
    } catch (e) {
      setPhotoError(photoErrorMessage(e));
    } finally {
      setPhotoBusy(false);
    }
  };

  const submit = handleSubmit(
    async (values) => {
      setSubmitting(true);
      setFormError(null);
      const supabase = createClient();
      let photoPath: string | null = null;

      if (photo) {
        const ext = photo.type === "image/webp" ? "webp" : "jpg";
        const path = `${userId}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage
          .from("post-photos")
          .upload(path, photo.blob, { contentType: photo.type, cacheControl: "31536000", upsert: false });
        if (error) {
          setSubmitting(false);
          setFormError("The photo didn't upload. Check your connection and try again, or remove the photo.");
          return;
        }
        photoPath = path;
      }

      let result: Awaited<ReturnType<typeof createPost>>;
      try {
        result = await createPost({ ...values, photoPath });
      } catch {
        result = { ok: false, error: "We couldn't reach FridgeMap. Check your connection and try again." };
      }

      if (!result.ok) {
        if (photoPath) void supabase.storage.from("post-photos").remove([photoPath]);
        setSubmitting(false);
        setFormError(result.error);
        if (result.code === "not_authenticated") router.push("/signin?next=/share");
        return;
      }

      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      router.push(`/p/${result.id}?new=1`);
    },
    (errs) => {
      // Jump back to the first step that has a problem.
      const first = STEP_FIELDS.findIndex((fields) => fields.some((f) => f in errs));
      if (first >= 0 && first !== step) goTo(first);
    },
  );

  return (
    <form onSubmit={submit} noValidate className="pb-28">
      <Progress step={step} onJump={(n) => n < step && goTo(n)} />

      <h1 ref={headingRef} tabIndex={-1} className="mt-6 text-3xl leading-tight text-ink outline-none sm:text-4xl">
        {STEPS[step].title}
      </h1>

      <div className="mt-6">
        {step === 0 ? (
          <FoodStep
            form={form}
            titleEditedRef={titleEditedRef}
            photo={photo}
            photoBusy={photoBusy}
            photoError={photoError}
            onPhoto={onPhoto}
            onRemovePhoto={() => setPhoto(null)}
          />
        ) : null}
        {step === 1 ? <TimeStep form={form} /> : null}
        {step === 2 ? <PlaceStep form={form} areaEditedRef={areaEditedRef} addressEditedRef={addressEditedRef} /> : null}
      </div>

      {formError ? (
        <p role="alert" className="mt-6 flex items-start gap-2 rounded-card-sm bg-blush px-4 py-3 text-sm text-ink">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-error" aria-hidden />
          {formError}
        </p>
      ) : null}

      {/* Sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {step > 0 ? (
            <Button variant="ghost" size="lg" onClick={() => goTo(step - 1)} className="px-5" aria-label="Back">
              <ArrowLeft className="size-5" aria-hidden />
              <span className="hidden sm:inline">Back</span>
            </Button>
          ) : null}
          {step < 2 ? (
            <Button size="lg" className="flex-1" onClick={() => void next()} arrow>
              Next
            </Button>
          ) : (
            <Button type="submit" size="lg" variant="accent" className="flex-1" loading={submitting}>
              {submitting ? "Posting…" : "Post it"}
            </Button>
          )}
        </div>
      </div>

    </form>
  );
}

// ---------------------------------------------------------------------------

function Progress({ step, onJump }: { step: number; onJump: (n: number) => void }) {
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Steps">
      {STEPS.map((s, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <li key={s.short}>
            <button
              type="button"
              onClick={() => onJump(i)}
              disabled={!done}
              aria-current={current ? "step" : undefined}
              className="group block w-full text-left disabled:cursor-default"
            >
              <span
                className={cn(
                  "block h-2 rounded-full transition-colors duration-300",
                  done ? "bg-deep" : current ? "bg-accent" : "bg-black/10",
                )}
              />
              <span
                className={cn(
                  "mt-2 flex items-center gap-1 text-xs",
                  current ? "text-ink" : "text-ink-muted",
                  done && "group-hover:text-ink",
                )}
              >
                {done ? <Check className="size-3" strokeWidth={3} aria-hidden /> : null}
                {i + 1}. {s.short}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

type FormApi = ReturnType<typeof useForm<FormIn, unknown, PostInput>>;

function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-error">
      <AlertCircle className="size-4 shrink-0" aria-hidden />
      {message}
    </p>
  );
}

function Section({ label, hint, children, htmlFor }: { label: string; hint?: ReactNode; children: ReactNode; htmlFor?: string }) {
  return (
    <section className="mt-8 first:mt-0">
      <label htmlFor={htmlFor} className="block text-lg text-ink">
        {label}
      </label>
      {hint ? <p className="mt-0.5 text-sm text-ink-70">{hint}</p> : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

const inputCls =
  "w-full rounded-card-sm border-2 border-hairline bg-white px-4 text-[17px] text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-deep/50 aria-[invalid=true]:border-error/60";

// ---------------------------------------------------------------------------
// Step 1: food

function FoodStep({
  form,
  titleEditedRef,
  photo,
  photoBusy,
  photoError,
  onPhoto,
  onRemovePhoto,
}: {
  form: FormApi;
  titleEditedRef: React.RefObject<boolean>;
  photo: (ShrunkPhoto & { url: string }) | null;
  photoBusy: boolean;
  photoError: string | null;
  onPhoto: (f: File | undefined) => void;
  onRemovePhoto: () => void;
}) {
  const { control, register, setValue, formState } = form;
  const errors = formState.errors;
  const [showNote, setShowNote] = useState(Boolean(form.getValues("note")));
  const fileRef = useRef<HTMLInputElement>(null);
  const titleReg = register("title");

  return (
    <>
      <Section label="Pick the food" hint="Tap everything that's there.">
        <Controller
          control={control}
          name="tags"
          render={({ field }) => {
            const value = (field.value ?? []) as FoodTag[];
            return (
              <div
                role="group"
                aria-label="Food types"
                className="grid grid-cols-3 gap-2.5 sm:grid-cols-4"
                tabIndex={-1}
                ref={field.ref}
              >
                {FOOD_TAGS.map((tag) => {
                  const selected = value.includes(tag);
                  return (
                    <FoodTagToggle
                      key={tag}
                      tag={tag}
                      selected={selected}
                      onClick={() => {
                        let nextTags = selected ? value.filter((t) => t !== tag) : [...value, tag];
                        if (nextTags.length > LIMITS.tagsMax) nextTags = nextTags.slice(-LIMITS.tagsMax);
                        field.onChange(nextTags);
                        if (!titleEditedRef.current) {
                          setValue("title", titleFromTags(nextTags), { shouldValidate: formState.isSubmitted });
                        }
                      }}
                    />
                  );
                })}
              </div>
            );
          }}
        />
        <FieldError message={errors.tags?.message ?? errors.tags?.root?.message} />
      </Section>

      <Section label="Give it a name" htmlFor="title" hint="What people will see on the map.">
        <input
          id="title"
          {...titleReg}
          onChange={(e) => {
            titleEditedRef.current = e.target.value.trim().length > 0;
            void titleReg.onChange(e);
          }}
          maxLength={LIMITS.titleMax}
          placeholder="Jollof rice and chicken"
          autoComplete="off"
          enterKeyHint="next"
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? "title-error" : undefined}
          className={cn(inputCls, "h-14")}
        />
        <FieldError id="title-error" message={errors.title?.message} />
      </Section>

      <Section label="How many portions?" htmlFor="portions" hint="Roughly how many people can eat from it.">
        <Controller
          control={control}
          name="portions"
          render={({ field }) => {
            const n = typeof field.value === "number" && Number.isFinite(field.value) ? field.value : 0;
            const set = (v: number) => field.onChange(Math.max(1, Math.min(LIMITS.portionsMax, v)));
            return (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center rounded-full border-2 border-hairline bg-white p-1">
                  <button
                    type="button"
                    onClick={() => set(n - 1)}
                    disabled={n <= 1}
                    className="grid size-12 place-items-center rounded-full text-ink transition-colors hover:bg-section disabled:opacity-40"
                    aria-label="One fewer portion"
                  >
                    <Minus className="size-5" aria-hidden />
                  </button>
                  <input
                    id="portions"
                    ref={field.ref}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={LIMITS.portionsMax}
                    value={Number.isFinite(field.value as number) ? (field.value as number) : ""}
                    onChange={(e) => field.onChange(e.target.value === "" ? NaN : Number(e.target.value))}
                    onBlur={field.onBlur}
                    aria-invalid={errors.portions ? true : undefined}
                    className="h-12 w-16 bg-transparent text-center text-2xl tabular-nums text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    onClick={() => set(n + 1)}
                    disabled={n >= LIMITS.portionsMax}
                    className="grid size-12 place-items-center rounded-full text-ink transition-colors hover:bg-section disabled:opacity-40"
                    aria-label="One more portion"
                  >
                    <Plus className="size-5" aria-hidden />
                  </button>
                </div>
                <div className="flex gap-1.5">
                  {[10, 20, 50].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => set(q)}
                      aria-pressed={n === q}
                      className={cn(
                        "h-11 rounded-full border px-4 text-sm tabular-nums transition-colors",
                        n === q ? "border-deep bg-deep text-white" : "border-hairline bg-white text-ink-70 hover:text-ink",
                      )}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            );
          }}
        />
        <FieldError message={errors.portions?.message} />
      </Section>

      <Section label="Add a photo" hint="Optional, but posts with photos get picked up faster.">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            onPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {photo ? (
          <div className="relative overflow-hidden rounded-card border-2 border-hairline bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
            <img src={photo.url} alt="Your food photo" className="aspect-[16/10] w-full object-cover" />
            <div className="absolute right-3 top-3 flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => fileRef.current?.click()} className="bg-white">
                Change
              </Button>
              <Button size="icon" variant="ghost" onClick={onRemovePhoto} className="bg-white" aria-label="Remove photo">
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </div>
            <p className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs text-ink-70">
              Ready · {Math.max(1, Math.round(photo.blob.size / 1024))} KB
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={photoBusy}
            className="flex h-28 w-full items-center justify-center gap-3 rounded-card border-2 border-dashed border-deep/25 bg-white text-ink-70 transition-colors hover:border-deep/50 hover:text-ink disabled:opacity-70"
          >
            {photoBusy ? (
              <>
                <LoaderCircle className="size-5 animate-spin" aria-hidden /> Preparing photo…
              </>
            ) : (
              <>
                <Camera className="size-6" aria-hidden /> Take or choose a photo
              </>
            )}
          </button>
        )}
        <FieldError message={photoError ?? undefined} />
      </Section>

      {showNote ? (
        <Section label="A note for people coming" htmlFor="note" hint="Optional. Allergens, what to bring, anything useful.">
          <textarea
            id="note"
            {...register("note")}
            rows={3}
            maxLength={LIMITS.noteMax}
            placeholder="Contains nuts. Bring a container if you can."
            aria-invalid={errors.note ? true : undefined}
            className={cn(inputCls, "resize-none py-3")}
          />
          <FieldError message={errors.note?.message} />
        </Section>
      ) : (
        <button
          type="button"
          onClick={() => setShowNote(true)}
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-full px-1 text-deep underline-offset-4 hover:underline"
        >
          <Plus className="size-4" aria-hidden /> Add a note (allergens, what to bring)
        </button>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Step 2: time

function TimeStep({ form }: { form: FormApi }) {
  const { control, register, formState } = form;
  const errors = formState.errors;
  const now = useNow();
  const minutes = useWatch({ control, name: "windowMinutes" }) ?? DEFAULT_WINDOW;
  const tags = (useWatch({ control, name: "tags" }) ?? []) as FoodTag[];
  const cooked = tags.some((t) => COOKED.includes(t));

  return (
    <>
      <Section label="Pickup window" hint="The post disappears from the map when time's up.">
        <Controller
          control={control}
          name="windowMinutes"
          render={({ field }) => (
            <div role="radiogroup" aria-label="Pickup window" className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {WINDOW_OPTIONS.map((m) => {
                const selected = field.value === m;
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => field.onChange(m)}
                    className={cn(
                      "flex h-16 flex-col items-center justify-center rounded-card-sm border-2 transition-all active:scale-95",
                      selected ? "border-deep bg-mint text-ink shadow-soft-sm" : "border-hairline bg-white text-ink-70 hover:border-deep/30",
                    )}
                  >
                    <span className="text-lg">{windowLabel(m)}</span>
                  </button>
                );
              })}
            </div>
          )}
        />
      </Section>

      <div className="mt-5 flex items-center gap-3 rounded-card-sm border-2 border-hairline bg-white p-4" aria-live="polite">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-butter">
          <Clock className="size-5 text-ink" aria-hidden />
        </span>
        <p className="text-ink">
          {now === null ? (
            <>People can pick it up for {windowLabel(minutes)}.</>
          ) : (
            <>
              Pickup from now until <strong className="font-normal text-deep">{clock(now + minutes * 60_000)}</strong>
            </>
          )}
        </p>
      </div>
      {cooked && minutes > 240 ? (
        <p className="mt-3 rounded-card-sm bg-butter px-4 py-3 text-sm text-ink">
          Cooked food is safest eaten within about 4 hours, unless it&apos;s kept in a fridge.
        </p>
      ) : null}

      <Section label="Quick food-safety check">
        <label
          className={cn(
            "flex cursor-pointer items-start gap-4 rounded-card-sm border-2 bg-white p-4 transition-colors",
            errors.safetyConfirmed ? "border-error/60" : "border-hairline has-[:checked]:border-deep has-[:checked]:bg-mint",
          )}
        >
          <input
            type="checkbox"
            {...register("safetyConfirmed")}
            className="mt-0.5 size-6 shrink-0 accent-[#0F3934]"
            aria-invalid={errors.safetyConfirmed ? true : undefined}
          />
          <span className="text-[15px] leading-relaxed text-ink">
            <span className="flex items-center gap-1.5 text-ink">
              <ShieldCheck className="size-4 text-deep" aria-hidden /> I&apos;d happily serve this to my own family
            </span>
            <span className="mt-1 block text-ink-70">
              It&apos;s fresh, has been kept covered and at a safe temperature, and I&apos;ve mentioned any allergens.
            </span>
          </span>
        </label>
        <FieldError message={errors.safetyConfirmed?.message} />
      </Section>
    </>
  );
}

// ---------------------------------------------------------------------------
// Step 3: place

function PlaceStep({
  form,
  areaEditedRef,
  addressEditedRef,
}: {
  form: FormApi;
  areaEditedRef: React.RefObject<boolean>;
  addressEditedRef: React.RefObject<boolean>;
}) {
  const { control, register, setValue, formState } = form;
  const errors = formState.errors;
  const geo = useGeolocation();
  const pickerRef = useRef<LocationPickerHandle>(null);
  const lat = useWatch({ control, name: "lat" });
  const lng = useWatch({ control, name: "lng" });
  const mode = useWatch({ control, name: "locationMode" });
  const point: LatLng | null = typeof lat === "number" && typeof lng === "number" ? { lat, lng } : null;
  const approximate = mode === "approximate";
  const [areaLoading, setAreaLoading] = useState(false);

  // Fill the area name from the pin, unless the giver typed their own.
  useEffect(() => {
    if (!point || areaEditedRef.current) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setAreaLoading(true);
      reverseGeocode(point, ctrl.signal)
        .then((r) => {
          if (areaEditedRef.current) return;
          if (r.area) setValue("areaLabel", r.area, { shouldDirty: true });
        })
        .catch(() => {})
        .finally(() => setAreaLoading(false));
    }, 500);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng]);

  const setPoint = (p: LatLng) => {
    setValue("lat", p.lat, { shouldValidate: formState.isSubmitted });
    setValue("lng", p.lng, { shouldValidate: formState.isSubmitted });
  };

  const locate = async () => {
    const p = await geo.locate();
    if (p) {
      setPoint(p);
      pickerRef.current?.flyTo(p, 16);
    }
  };

  const areaReg = register("areaLabel");
  const addressReg = register("exactAddress");
  const privateHint = approximate
    ? "Private: only people who reserve will see this."
    : "Shown to people who reserve, to help them find you.";

  return (
    <>
      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchBox
            near={point ?? DEFAULT_CENTER}
            className="flex-1"
            onPick={(place) => {
              setPoint(place.center);
              pickerRef.current?.flyTo(place.center, 16);
              if (!addressEditedRef.current) {
                setValue("exactAddress", [place.name, place.detail.split(",")[0]].filter(Boolean).join(", ").slice(0, 200));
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
            Use my location
          </Button>
        </div>
        {geo.status === "denied" ? (
          <p className="text-sm text-ink-70">Location is turned off for this site. Search for the address or move the map instead.</p>
        ) : geo.status === "unavailable" ? (
          <p className="text-sm text-ink-70">We couldn&apos;t find your location. Search for the address or move the map instead.</p>
        ) : null}

        <div
          className={cn(
            "relative h-72 overflow-hidden rounded-card border-2 sm:h-80",
            errors.lat || errors.lng ? "border-error/60" : "border-hairline",
          )}
        >
          <LocationPicker ref={pickerRef} value={point} approximate={approximate} onChange={setPoint} className="h-full w-full" />
          {!point ? (
            <p className="pointer-events-none absolute inset-x-3 top-3 rounded-full bg-white/95 px-4 py-2 text-center text-sm text-ink shadow-soft-sm">
              Move the map to put the pin on the pickup spot
            </p>
          ) : null}
        </div>
        <FieldError message={errors.lat?.message ?? errors.lng?.message} />
      </div>

      <Section label="Who sees the exact spot?">
        <Controller
          control={control}
          name="locationMode"
          render={({ field }) => (
            <div role="radiogroup" aria-label="Location privacy" className="grid gap-2.5 sm:grid-cols-2">
              <ModeOption
                selected={field.value === "approximate"}
                onSelect={() => field.onChange("approximate")}
                icon={<EyeOff className="size-5" aria-hidden />}
                title="Only people who reserve"
                body="The map shows a spot about 300 m away. Best for homes."
              />
              <ModeOption
                selected={field.value === "exact"}
                onSelect={() => field.onChange("exact")}
                icon={<MapPin className="size-5" aria-hidden />}
                title="Everyone"
                body="The pin goes exactly where you put it. Best for shops, churches and events."
              />
            </div>
          )}
        />
      </Section>

      <Section label="Area name" htmlFor="area" hint="Shown to everyone, e.g. “Yaba” or “Lekki Phase 1”.">
        <div className="relative">
          <input
            id="area"
            {...areaReg}
            onChange={(e) => {
              areaEditedRef.current = e.target.value.trim().length > 0;
              void areaReg.onChange(e);
            }}
            maxLength={LIMITS.areaMax}
            placeholder={areaLoading ? "Finding the area…" : "Yaba"}
            autoComplete="off"
            className={cn(inputCls, "h-14")}
          />
          {areaLoading ? <LoaderCircle className="absolute right-4 top-4 size-5 animate-spin text-ink-muted" aria-hidden /> : null}
        </div>
        <FieldError message={errors.areaLabel?.message} />
      </Section>

      <Section label="Address or landmark" htmlFor="address" hint={<>Optional. {privateHint}</>}>
        <input
          id="address"
          {...addressReg}
          onChange={(e) => {
            addressEditedRef.current = e.target.value.trim().length > 0;
            void addressReg.onChange(e);
          }}
          maxLength={LIMITS.addressMax}
          placeholder="12 Herbert Macaulay Way"
          autoComplete="street-address"
          className={cn(inputCls, "h-14")}
        />
        <FieldError message={errors.exactAddress?.message} />
      </Section>

      <Section label="Pickup instructions" htmlFor="instructions" hint={<>Optional. {privateHint}</>}>
        <textarea
          id="instructions"
          {...register("pickupInstructions")}
          rows={2}
          maxLength={LIMITS.instructionsMax}
          placeholder="Blue gate, ring the bell and ask for Tolu."
          className={cn(inputCls, "resize-none py-3")}
        />
        <FieldError message={errors.pickupInstructions?.message} />
      </Section>
    </>
  );
}

function ModeOption({
  selected,
  onSelect,
  icon,
  title,
  body,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: ReactNode;
  title: string;
  body: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex items-start gap-3 rounded-card-sm border-2 p-4 text-left transition-all active:scale-[0.99]",
        selected ? "border-deep bg-mint shadow-soft-sm" : "border-hairline bg-white hover:border-deep/30",
      )}
    >
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", selected ? "bg-deep text-white" : "bg-section text-ink")}>
        {icon}
      </span>
      <span>
        <span className="block text-ink">{title}</span>
        <span className="mt-0.5 block text-sm leading-snug text-ink-70">{body}</span>
      </span>
    </button>
  );
}
