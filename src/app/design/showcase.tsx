"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Heart, MapPin, Navigation, Plus, Share2 } from "lucide-react";
import { FOOD_TAGS } from "@/lib/food";
import { useNow } from "@/hooks/use-now";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip, FoodTagBadge, FoodTagToggle } from "@/components/ui/chip";
import { Badge } from "@/components/ui/badge";
import { Countdown } from "@/components/ui/countdown";
import { PortionsBar } from "@/components/ui/portions-bar";
import { PostCardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Sheet } from "@/components/ui/sheet";
import { PostCard, type PostCardData } from "@/components/posts/post-card";
import {
  BlobBuddy,
  BoltSticker,
  FOOD_STICKERS,
  FridgeSticker,
  HeartSticker,
  PinSticker,
  SparkleSticker,
} from "@/components/stickers/stickers";

import { CharacterAvatar, PROFILE_CHARACTERS } from "@/components/avatars/profile-characters";

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="border-t border-hairline py-12">
      <div className="mb-6">
        <h2 className="text-3xl">{title}</h2>
        {note ? <p className="mt-1 text-sm text-ink-70">{note}</p> : null}
      </div>
      {children}
    </section>
  );
}

function makePosts(now: number): PostCardData[] {
  const min = 60_000;
  return [
    {
      id: "1",
      title: "Jollof rice & chicken from a birthday party",
      tags: ["rice", "cooked_meal"],
      portions_left: 18,
      portions_total: 30,
      area_label: "Yaba",
      created_at: new Date(now - 12 * min).toISOString(),
      ends_at: new Date(now + 140 * min).toISOString(),
      distance_m: 650,
      is_demo: true,
    },
    {
      id: "2",
      title: "Fresh bread loaves, baked this morning",
      tags: ["bread", "pastries"],
      portions_left: 3,
      portions_total: 20,
      area_label: "Ikeja",
      created_at: new Date(now - 200 * min).toISOString(),
      ends_at: new Date(now + 25 * min).toISOString(),
      distance_m: 2300,
      kind: "spot_update",
    },
    {
      id: "3",
      title: "Bananas and oranges, a full crate",
      tags: ["fruit"],
      portions_left: 0,
      portions_total: 25,
      area_label: "Oshodi",
      created_at: new Date(now - 90 * min).toISOString(),
      ends_at: new Date(now + 70 * min).toISOString(),
      distance_m: 4100,
    },
  ];
}

export function DesignShowcase() {
  // Sample times are based on the first client-side clock reading, so the
  // server render and the browser agree (and countdowns then tick down).
  const tick = useNow();
  const [now, setNow] = useState<number | null>(null);
  if (now === null && tick !== null) setNow(tick);
  const posts = useMemo(() => (now === null ? [] : makePosts(now)), [now]);
  const [tags, setTags] = useState<string[]>(["rice", "cooked_meal"]);
  const [filter, setFilter] = useState("all");
  const [portions, setPortions] = useState(12);
  const [loading, setLoading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>("1");

  const toggleTag = (t: string) =>
    setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : cur.length >= 6 ? cur : [...cur, t]));

  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-24 pt-12 md:px-10">
      <header className="mb-4">
        <Badge tone="dark">FridgeMap design system</Badge>
        <h1 className="mt-5 text-5xl leading-[1.05] md:text-7xl">Warm, friendly, sticker-made.</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-70">
          Every building block of the app in one place. Cream paper, deep green, leaf green, one rounded font,
          pill buttons and calm motion.
        </p>
      </header>

      <Section title="Colour" note="Paper and ink for everything; deep green for weight; leaf green for joy; pastels for food.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {[
            ["Paper", "bg-paper", "#FFFDF2"],
            ["Ink", "bg-ink", "#0A2623"],
            ["Deep", "bg-deep", "#0F3934"],
            ["Accent", "bg-accent", "#7AD371"],
            ["Mint", "bg-mint", "#E6F7E5"],
            ["Butter", "bg-butter", "#FAF2D6"],
            ["Sky", "bg-sky", "#DCEBFC"],
            ["Blush", "bg-blush", "#FFE9E9"],
            ["Peach", "bg-peach", "#FDE8DC"],
            ["Aqua", "bg-aqua", "#D9F5EE"],
            ["Section", "bg-section", "#EFF4F0"],
            ["Footer", "bg-footer", "#0F0F0F"],
          ].map(([name, cls, hex]) => (
            <div key={name} className="overflow-hidden rounded-2xl border-2 border-hairline bg-white">
              <div className={`h-16 ${cls}`} />
              <div className="px-3 py-2 text-sm">
                {name}
                <span className="block text-xs text-ink-muted">{hex}</span>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Type" note="Questrial only. Hierarchy comes from size, never bold.">
        <div className="space-y-3">
          <p className="text-6xl leading-[1.05] md:text-[88px]">Free food nearby.</p>
          <p className="text-5xl">Section heading</p>
          <p className="text-[40px]">Card heading</p>
          <p className="text-2xl">Step heading</p>
          <p className="text-2xl leading-relaxed text-ink-70">Lead paragraph that sets the scene in one line.</p>
          <p className="text-ink-70">Body text at 16px for everything else people read.</p>
          <p className="text-sm text-ink-muted">Caption and helper text.</p>
        </div>
      </Section>

      <Section title="Buttons" note="Pills. Hover grows slightly; arrows nudge right; loading shows a spinner.">
        <div className="flex flex-wrap items-center gap-3">
          <Button arrow>Share food</Button>
          <Button variant="ghost" icon={<MapPin className="size-4" />}>
            Find food near me
          </Button>
          <Button variant="outline" size="sm">
            Log in
          </Button>
          <Button size="sm">Get started</Button>
          <Button variant="subtle" icon={<Share2 className="size-4" />}>
            Share
          </Button>
          <Button variant="danger" size="sm">
            Report
          </Button>
          <Button size="icon" variant="ghost" aria-label="Add">
            <Plus className="size-5" />
          </Button>
          <Button loading={loading} onClick={() => { setLoading(true); setTimeout(() => setLoading(false), 1500); }}>
            {loading ? "Reserving…" : "I'm coming"}
          </Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-card bg-deep p-6 grid-texture">
          <Button variant="accent" arrow>
            Share food
          </Button>
          <Button variant="glass">Find food near me</Button>
          <ButtonLink href="/" variant="glass" size="sm">
            Back home
          </ButtonLink>
        </div>
      </Section>

      <Section title="Badges & chips">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="fresh" live>Just posted</Badge>
          <Badge tone="soon">Ending soon</Badge>
          <Badge tone="gone">All gone</Badge>
          <Badge tone="demo">Demo</Badge>
          <Badge>Spot</Badge>
          <Badge tone="dark">12 near you</Badge>
        </div>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
          {["all", "ending soon", "cooked", "groceries", "spots"].map((f) => (
            <Chip key={f} selected={filter === f} onClick={() => setFilter(f)}>
              {f[0].toUpperCase() + f.slice(1)}
            </Chip>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {FOOD_TAGS.slice(0, 6).map((t) => (
            <FoodTagBadge key={t} tag={t} />
          ))}
        </div>
      </Section>

      <Section title="Food tags" note="Tap to pick up to 6. Used in the posting flow.">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {FOOD_TAGS.map((t) => (
            <FoodTagToggle key={t} tag={t} selected={tags.includes(t)} onClick={() => toggleTag(t)} />
          ))}
        </div>
      </Section>

      <Section title="Stickers" note="Original flat illustrations. Ink outline, bold fills, a little quirky.">
        <div className="grid grid-cols-4 gap-4 sm:grid-cols-6 lg:grid-cols-9">
          {Object.entries(FOOD_STICKERS).map(([tag, Cmp], i) => (
            <div key={tag} className="grid aspect-square place-items-center rounded-2xl border-2 border-hairline bg-white">
              <Cmp className="size-12 animate-float" style={{ animationDelay: `${i * 0.25}s` }} />
            </div>
          ))}
          {[FridgeSticker, PinSticker, HeartSticker, SparkleSticker, BoltSticker].map((Cmp, i) => (
            <div key={i} className="grid aspect-square place-items-center rounded-2xl border-2 border-hairline bg-white">
              <Cmp className="size-12" />
            </div>
          ))}
          <div className="col-span-2 grid place-items-center rounded-2xl border-2 border-hairline bg-white p-3">
            <BlobBuddy className="h-14 w-20" />
          </div>
        </div>
      </Section>

      <Section
        title="Profile characters"
        note="Each account gets one from its user ID, the same on every device. Header size only blinks; hover for the full motion."
      >
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {PROFILE_CHARACTERS.map((c, i) => (
            <div key={c.id} className="flex flex-col items-center gap-2 rounded-2xl border-2 border-hairline bg-white p-4 text-center">
              <CharacterAvatar character={c} size="lg" delay={-i * 0.37} />
              <p className="text-ink">{c.name}</p>
              <div className="group flex gap-1.5">
                <CharacterAvatar character={c} size="md" delay={-i * 0.41} />
                <CharacterAvatar character={c} size="sm" />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Time & portions" note="Live countdowns (amber under 45 min). Portion counts animate when they change.">
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col items-start gap-3 p-6">
            {now === null ? (
              <Skeleton className="h-20 w-40" />
            ) : (
              <>
                <Countdown endsAt={posts[0].ends_at} />
                <Countdown endsAt={posts[1].ends_at} />
                <Countdown endsAt={new Date(now - 60_000).toISOString()} />
              </>
            )}
          </Card>
          <Card className="p-6">
            <PortionsBar left={portions} total={30} />
            <div className="mt-4 flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setPortions((p) => Math.max(0, p - 4))}>
                Reserve 4
              </Button>
              <Button size="sm" variant="outline" onClick={() => setPortions(30)}>
                Reset
              </Button>
            </div>
          </Card>
        </div>
      </Section>

      <Section title="Post cards" note="The nearby list. Sticker, freshness, area and distance, countdown and portions.">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {posts.length === 0
            ? [0, 1, 2].map((i) => <PostCardSkeleton key={i} />)
            : posts.map((p) => (
                <PostCard key={p.id} post={p} active={selected === p.id} onSelect={() => setSelected(p.id)} />
              ))}
        </div>
      </Section>

      <Section title="Cards">
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-6" interactive>
            <span className="grid size-8 place-items-center rounded-full bg-sky text-sm">1</span>
            <h3 className="mt-5 text-2xl">Post your food</h3>
            <p className="mt-2 text-ink-70">Tap what you have, how much, and until when.</p>
          </Card>
          <Card tone="butter" className="p-6" interactive>
            <h3 className="text-2xl">Pastel card</h3>
            <p className="mt-2 text-ink-70">For audiences and food-type panels.</p>
          </Card>
          <Card tone="deep" className="grid-texture p-6">
            <h3 className="text-2xl">Dark card</h3>
            <p className="mt-2 text-white/80">For calls to action.</p>
          </Card>
        </div>
      </Section>

      <Section title="Loading & empty states">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <PostCardSkeleton />
            <PostCardSkeleton />
            <Skeleton className="h-10 w-40 rounded-full" />
          </div>
          <Card className="grid gap-2 md:grid-cols-2">
            <EmptyState
              mood="sleepy"
              title="Quiet around here"
              description="No food nearby right now. New posts appear here the moment they're shared."
            />
            <EmptyState
              mood="curious"
              title="Where are you?"
              description="Allow location to see food near you, or search for an area."
              action={<Button size="sm" icon={<Navigation className="size-4" />}>Use my location</Button>}
            />
          </Card>
        </div>
      </Section>

      <Section title="Sheet" note="Bottom sheet on phones (drag between peek, half and full). Side panel on desktop.">
        <div className="relative h-[620px] overflow-hidden rounded-card border-2 border-hairline bg-section grid-texture-light">
          {!sheetOpen ? (
            <div className="grid h-full place-items-center">
              <Button onClick={() => setSheetOpen(true)} icon={<Heart className="size-4" />}>
                Open sheet demo
              </Button>
            </div>
          ) : (
            <>
              <div className="absolute right-4 top-4 z-40">
                <Button size="sm" variant="ghost" onClick={() => setSheetOpen(false)}>
                  Close demo
                </Button>
              </div>
              <Sheet
                header={
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl">Food near you</h2>
                      <p className="text-sm text-ink-70">3 posts within 5 km</p>
                    </div>
                    <Badge tone="fresh" live>Live</Badge>
                  </div>
                }
              >
                <div className="space-y-3">
                  {posts.map((p) => (
                    <PostCard key={p.id} post={p} active={selected === p.id} onSelect={() => setSelected(p.id)} />
                  ))}
                  {posts.map((p) => (
                    <PostCard key={`b${p.id}`} post={{ ...p, id: `b${p.id}` }} onSelect={() => setSelected(p.id)} />
                  ))}
                </div>
              </Sheet>
            </>
          )}
        </div>
      </Section>
    </main>
  );
}
