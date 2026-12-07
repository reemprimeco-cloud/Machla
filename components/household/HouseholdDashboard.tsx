"use client";

import Link from "next/link";

import { MachlaLockup } from "@/components/brand/MachlaIcon";
import { CompleteAccountBanner } from "@/components/auth/CompleteAccountBanner";
import { QuickInviteWorker } from "@/components/household/QuickInviteWorker";
import { InstallGuide } from "@/components/pwa/InstallGuide";
import { BasketIcon, ChevronIcon, ListIcon, PersonIcon, SearchIcon } from "@/components/ui/Icons";
import { Card, GlassIconButton, Screen } from "@/components/ui/Primitives";
import { CategoryGrid } from "@/components/worker/CategoryGrid";
import { SearchBox } from "@/components/worker/WorkerChrome";
import type { Category } from "@/lib/catalog/queries";
import type { HouseholdList } from "@/lib/list/household";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { MessageKey } from "@/lib/i18n/messages";

/** `unreadCount` is currently unused here — the bottom tab bar's own
 * Notifications tab carries the badge instead of this screen's header —
 * kept as a prop so the caller (app/home/dashboard/page.tsx) doesn't need
 * to change its data fetching if a header badge comes back later.
 *
 * People/Invitations live in Settings now, not here (2026-08 feedback)
 * — see components/household/SettingsScreen.tsx — with one exception:
 * QuickInviteWorker, right under the greeting, is a one-tap shortcut to
 * create-and-share a helper invite without leaving the dashboard.
 * Managing existing invitations is still Settings' job; this is only
 * ever the fast path to a first (or another) one (2026-09 request: make
 * adding a helper easier and faster, right where a brand-new owner
 * lands). It disappears once the household has a worker (`hasWorker`) —
 * at that point it would just be clutter above the list the household
 * actually came here to look at; inviting a second helper is a rarer
 * enough need that Settings → Invitations is fine for it.
 *
 * Two things, one screen, and they used to be easy to mix up: the
 * gradient hero card (what a helper sent, needing this person's review)
 * and this person's own shopping (unrelated to the helper). The hero
 * carries its sender chip ("A request from {name}"); the search box and
 * category grid below it are the owner's own shopping.
 *
 * The category grid was removed in 2026-09 (it only duplicated the
 * screen "My own list" opened onto) and is back as of 2026-12, because
 * that extra tap was the complaint: the products are what this person
 * opens the app for, so they sit directly under the hero instead of
 * behind a tile. app/home/shop is still the destination of every tap —
 * this is the same SearchBox and CategoryGrid, just on the landing
 * screen. "My own list" now only shows once there's a draft to continue. */
export function HouseholdDashboard({
  householdId,
  householdName,
  hasWorker,
  memberCount,
  recentLists,
  openCount,
  categories,
  ownListItemCount,
  displayName,
  greetingKey,
  accountCompleted,
  multipleHomes,
}: {
  householdId: string;
  householdName: string;
  hasWorker: boolean;
  memberCount: number;
  recentLists: HouseholdList[];
  openCount: number;
  unreadCount: number;
  /** Active categories in aisle order (app/home/dashboard/page.tsx —
   * getCategories), shown as the grid under the hero. */
  categories: Category[];
  /** Items already on the caller's own draft (app/home/dashboard/page.tsx
   * — getDraftList). "My own list" only renders when this is above zero:
   * with nothing on the draft there is nothing to continue, and the
   * categories to start from are already on this screen. */
  ownListItemCount: number;
  displayName: string | null;
  greetingKey: MessageKey;
  /** Whether this account has added an email/username + password yet
   * (users.account_completed_at) — see CompleteAccountBanner. */
  accountCompleted: boolean;
  /** Whether the signed-in user has more than one owner/member household
   * (app/home/dashboard/page.tsx — getActiveMemberships). The bottom tab
   * bar's "Homes" tab already lands on `/home`, which shows the switcher
   * for exactly this case (app/home/page.tsx) — but that tab reads as
   * "active" on every /home/* route, including this one, so tapping it
   * again from here isn't obvious. This link makes the same destination
   * explicit and visible right where a multi-household owner actually
   * needs it (2026-09 feedback, asked three times). Hidden entirely for
   * the common one-household case, where `/home` would just bounce
   * straight back to this same screen. */
  multipleHomes: boolean;
}) {
  const { t } = useLocale();

  // The freshest list still worth acting on — sent or opened, not yet
  // completed. Shown large up top; "Lists" below links out to the rest
  // when there ARE any — with only one open list, that one IS this hero
  // card, so the row would just repeat it.
  const heroList = recentLists.find((list) => list.status !== "completed");

  return (
    <Screen>
      <div className="flex items-center justify-between">
        <GlassIconButton href="/home/settings" aria-label={t("settings.title")}>
          <PersonIcon className="size-5" />
        </GlassIconButton>
        <MachlaLockup size={34} showArabic={false} />
        <GlassIconButton href="/home/shop/search" aria-label={t("worker.browse")}>
          <SearchIcon className="size-5" />
        </GlassIconButton>
      </div>

      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-ink">
          {t(greetingKey, { name: displayName || t("members.unnamed") })}
        </h1>
        <p className="hl-caption mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span>
            {t("home.overview", { openCount, memberCount })} · {householdName}
          </span>
          {multipleHomes ? (
            <Link href="/home" className="text-primary underline underline-offset-2">
              {t("home.myHomes")}
            </Link>
          ) : null}
        </p>
      </div>

      {accountCompleted ? null : <CompleteAccountBanner />}

      {hasWorker ? null : <QuickInviteWorker householdId={householdId} />}

      <InstallGuide />

      {/* Sender/label now lives inside the card itself (the chip at its
          top-start) rather than above it — MACHLA_UI_REFRESH.md §4.1. */}
      {heroList ? <HeroListCard list={heroList} /> : <EmptyHero />}

      {/* Quick actions (§4.1.4), each shown only when it has something to
          point at. "My own list" resumes the owner's own draft — the same
          mechanism a helper uses to build and send a list (app/home/shop/*,
          a `basePath`-scoped reuse of the worker screens) — straight into
          its review screen, whose own Back link (app/home/shop/list/
          page.tsx) returns here. With an empty draft there's nothing to
          resume, and the categories to start one are right below.
          The full list inbox lives at /home/lists (ListsInbox.tsx). Its
          tile is shown only past one open list: with zero or one, heroList
          above already covers it, and this tile would just repeat the
          same list under a second link. Side by side when both show. */}
      {ownListItemCount > 0 || openCount > 1 ? (
        <div className={ownListItemCount > 0 && openCount > 1 ? "grid grid-cols-2 gap-3" : ""}>
          {ownListItemCount > 0 ? <OwnListTile ownListItemCount={ownListItemCount} /> : null}
          {openCount > 1 ? (
            <Link
              href="/home/lists"
              className="flex flex-col gap-3 rounded-card border border-glass-border bg-glass-bg p-[18px] shadow-card backdrop-blur-[20px] transition-colors duration-150 ease-hl active:bg-white/40"
            >
              <span
                aria-hidden
                className="flex size-[46px] items-center justify-center rounded-icon bg-[#0B1F3F] text-white"
              >
                <ListIcon className="size-6" />
              </span>
              <div>
                <p className="text-[17px] font-bold text-ink">{t("hlists.lists")}</p>
                <span className="mt-1 inline-block rounded-pill bg-badge-pink-bg px-2 py-0.5 text-xs font-semibold text-badge-pink-text">
                  {t("hlists.openLists", { count: openCount })}
                </span>
              </div>
            </Link>
          ) : null}
        </div>
      ) : null}

      <SearchBox basePath="/home/shop" />

      <section className="space-y-3">
        <h2 className="text-[17px] font-bold text-ink">{t("worker.categories")}</h2>
        <CategoryGrid categories={categories} basePath="/home/shop" />
      </section>
    </Screen>
  );
}

/** "قائمتي الخاصة" quick-action tile — §4.1.4. Resumes the draft: only
 * rendered when it has items, so it always points at the review screen. */
function OwnListTile({ ownListItemCount }: { ownListItemCount: number }) {
  const { t } = useLocale();
  return (
    <Link
      href="/home/shop/list"
      className="flex flex-col gap-3 rounded-card border border-glass-border bg-glass-bg p-[18px] shadow-card backdrop-blur-[20px] transition-colors duration-150 ease-hl active:bg-white/40"
    >
      <span
        aria-hidden
        className="hl-gradient-cta flex size-[46px] items-center justify-center rounded-icon text-on-primary"
      >
        <BasketIcon className="size-6" />
      </span>
      <div>
        <p className="text-[17px] font-bold text-ink">{t("home.myOwnList")}</p>
        <p className="hl-caption mt-0.5">
          {t("home.ownListContinue", { count: ownListItemCount })}
        </p>
      </div>
    </Link>
  );
}

/** The hero panel — one of the two places on any screen the gradient is
 * allowed (app/globals.css: "the mark, hero panels, the single gradient
 * CTA per screen"). Soft Glass §4.1.3: gradient-hero (not the CTA
 * gradient — a distinct 3-stop ending in orange), two decorative
 * translucent circles clipped to the rounded corners, a glass sender chip,
 * a glass "open" chip, and a bigger progress ring. A ring rather than a
 * bar here, matching the kit's home screen; the checklist itself
 * (ListDetail) keeps the bar, where a long list makes a ring harder to
 * read at a glance. */
function HeroListCard({ list }: { list: HouseholdList }) {
  const { t } = useLocale();

  const total = Number(list.total_items);
  const purchased = Number(list.purchased_items);
  const remaining = Math.max(total - purchased, 0);
  const percent = total ? Math.round((purchased / total) * 100) : 0;

  return (
    <Link
      // ?from=home so the list screen's own Back link returns here
      // instead of to the full list inbox — this hero card is reached
      // from the dashboard, not from /home/lists.
      href={`/home/lists/${list.id}?from=home`}
      className="relative isolate flex items-center justify-between gap-4 overflow-hidden rounded-hero p-[22px] shadow-hero"
      style={{ backgroundImage: "var(--hl-gradient-hero)" }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -top-10 -start-10 size-[190px] rounded-full bg-white/[0.13]"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-10 end-2 size-40 rounded-full bg-white/[0.08]"
      />

      <div className="relative min-w-0">
        <span className="inline-flex items-center gap-1 rounded-pill border border-white/40 bg-white/[0.22] px-3 py-1 text-[12px] font-semibold text-white">
          {t("home.receivedLabel", { name: list.created_by_name ?? t("hlists.someone") })}
        </span>
        <p className="mt-3 text-[28px] font-bold leading-tight text-white">
          {remaining > 0
            ? t("hlists.itemsLeft", { count: remaining })
            : t("hlists.allDone")}
        </p>
        <span className="mt-4 inline-flex h-11 items-center gap-1 rounded-pill border border-white/50 bg-white/[0.24] px-4 text-[15px] font-semibold text-white backdrop-blur-[12px]">
          {t("hlists.openList")}
          <ChevronIcon className="size-3.5 rtl:-scale-x-100" />
        </span>
      </div>
      <ProgressRing percent={percent} />
    </Link>
  );
}

function ProgressRing({ percent }: { percent: number }) {
  const size = 92;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percent / 100);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[21px] font-bold text-white">
        {percent}%
      </span>
    </div>
  );
}

function EmptyHero() {
  const { t } = useLocale();
  return (
    <Card>
      <p className="hl-heading text-ink">{t("hlists.noLists")}</p>
      <p className="hl-caption mt-1">{t("hlists.noListsHint")}</p>
    </Card>
  );
}
