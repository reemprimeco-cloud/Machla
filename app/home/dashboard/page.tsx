import { HouseholdDashboard } from "@/components/household/HouseholdDashboard";
import { getServerUserProfile } from "@/lib/auth/session";
import { getCategories } from "@/lib/catalog/queries";
import { greetingKeyForNow } from "@/lib/household/greeting";
import { requireActiveSubscription, requireHouseholdAccess } from "@/lib/household/guard";
import { getActiveMemberships, getHouseholdMembers } from "@/lib/household/queries";
import { getHouseholdLists, isOpen } from "@/lib/list/household";
import { getDraftList } from "@/lib/list/queries";
import { getUnreadCount } from "@/lib/notifications/queries";

/** The currently-selected household's dashboard (see `app/home/page.tsx`
 * for the switcher that picks which one): incoming lists first, then the
 * categories to shop from. People and invitations live in Settings
 * (app/home/settings/page.tsx).
 *
 * Categories are back on this screen (2026-12: reaching the products took
 * an extra tap through "My own list" every time). They were removed once
 * before (2026-09) as a duplicate path to app/home/shop — now that path IS
 * this screen, and "My own list" only appears once there's a draft to
 * continue (getDraftList — same query WorkerPage uses for the worker's
 * item badge). getCategories is cache()'d and cross-request cached
 * (lib/catalog/queries.ts), so this adds no per-visit database read. */
export default async function DashboardPage() {
  const membership = await requireHouseholdAccess();
  await requireActiveSubscription(membership);

  const [members, lists, unreadCount, profile, draft, memberships, categories] = await Promise.all([
    getHouseholdMembers(membership.householdId),
    getHouseholdLists(membership.householdId),
    getUnreadCount(),
    getServerUserProfile(),
    getDraftList(membership.householdId),
    getActiveMemberships(),
    getCategories(),
  ]);

  return (
    <HouseholdDashboard
      householdId={membership.householdId}
      householdName={membership.householdName}
      hasWorker={members.some((member) => member.role === "worker")}
      memberCount={members.length}
      recentLists={lists.slice(0, 3)}
      openCount={lists.filter(isOpen).length}
      unreadCount={unreadCount}
      categories={categories}
      ownListItemCount={draft?.itemCount ?? 0}
      displayName={profile?.display_name ?? null}
      greetingKey={greetingKeyForNow()}
      accountCompleted={Boolean(profile?.account_completed_at)}
      multipleHomes={memberships.filter((entry) => entry.role !== "worker").length > 1}
    />
  );
}
