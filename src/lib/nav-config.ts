import {
  Building2,
  LayoutDashboard,
  Users2,
  FolderKanban,
  Contact,
  BarChart3,
  UsersRound,
  Webhook,
  CalendarCheck,
  Target,
  CircleUserRound,
  MessageCircle,
  ListChecks,
  Sheet,
  Shuffle,
  FileSpreadsheet,
  Megaphone,
  BellRing,
  ClipboardCheck,
} from 'lucide-react'
import { UserRole } from '@/types'
import type { Permission } from '@/types/access'

/** What a nav item's visibility is decided from. */
export interface NavContext {
  role: UserRole
  isSuperAdmin: boolean
  /** A member of an organization (everyone but the platform Super Admin). */
  isMember: boolean
  /** Holds the permission (a system admin holds all of them; the Super Admin too). */
  can: (permission: Permission) => boolean
  /** MD / system admin / Super Admin: the whole organization. */
  orgWide: boolean
}

export interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  /** Shown for this person? Driven by designation permissions, not the legacy role. */
  visible: (ctx: NavContext) => boolean
  /** Shown in the mobile bottom bar (max 5 recommended). */
  mobilePrimary?: boolean | ((ctx: NavContext) => boolean)
}

const everyone = () => true
const members = (ctx: NavContext) => ctx.isMember
const superAdminOnly = (ctx: NavContext) => ctx.isSuperAdmin
const memberWith = (...permissions: Permission[]) => (ctx: NavContext) =>
  ctx.isMember && permissions.some((p) => ctx.can(p))

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, visible: everyone, mobilePrimary: true },
  { to: '/organizations', label: 'Organizations', icon: Building2, visible: superAdminOnly, mobilePrimary: true },
  // The org chart: add people, move them, change designations. SSE/SE don't get it.
  { to: '/team', label: 'Team', icon: UsersRound, visible: memberWith('team.view'), mobilePrimary: true },
  { to: '/leads', label: 'Leads', icon: Contact, visible: everyone, mobilePrimary: true },
  // Approvals: designation changes and lead takeovers waiting for me, and my own requests.
  {
    to: '/approvals',
    label: 'Approvals',
    icon: ClipboardCheck,
    visible: memberWith('approvals.decide', 'users.manage', 'leads.takeover'),
  },
  { to: '/lead-sheet', label: 'Lead Sheet', icon: Sheet, visible: memberWith('leads.reassign') },
  { to: '/lost-leads', label: 'Lost Leads', icon: Shuffle, visible: memberWith('leads.reassign') },
  { to: '/lead-uploads', label: 'Lead Uploads', icon: FileSpreadsheet, visible: memberWith('leads.import') },
  { to: '/todo', label: 'My To-Do', icon: ListChecks, visible: everyone, mobilePrimary: true },
  // Read-only (plus WhatsApp sharing) unless the person may manage projects.
  {
    to: '/projects',
    label: 'Projects',
    icon: FolderKanban,
    visible: members,
    mobilePrimary: (ctx) => ctx.can('projects.manage'),
  },
  // Bulk WhatsApp follow-ups on the leads the person can see.
  { to: '/follow-ups', label: 'Follow-ups', icon: BellRing, visible: members },
  { to: '/messaging', label: 'WhatsApp Inbox', icon: MessageCircle, visible: everyone },
  { to: '/whatsapp-ads', label: 'WhatsApp Ads', icon: Megaphone, visible: memberWith('settings.manage') },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck, visible: members, mobilePrimary: (ctx) => !ctx.orgWide },
  {
    to: '/org-attendance',
    label: 'Org Attendance',
    icon: CalendarCheck,
    visible: (ctx) => ctx.orgWide,
    mobilePrimary: (ctx) => ctx.orgWide,
  },
  { to: '/targets', label: 'Targets', icon: Target, visible: members },
  { to: '/profile', label: 'My Profile', icon: CircleUserRound, visible: members },
  // Super Admin: platform users. Org-wide people: the archive of deleted accounts.
  {
    to: '/users',
    label: 'Users',
    icon: Users2,
    visible: (ctx) => ctx.isSuperAdmin || (ctx.isMember && ctx.orgWide),
  },
  { to: '/integrations', label: 'Integrations', icon: Webhook, visible: memberWith('settings.manage') },
  {
    to: '/reports',
    label: 'Reports',
    icon: BarChart3,
    visible: (ctx) => ctx.isSuperAdmin || ctx.can('reports.view'),
    mobilePrimary: true,
  },
]

export function navItemsFor(ctx: NavContext): NavItem[] {
  return NAV_ITEMS.filter((item) => item.visible(ctx))
}

export function isMobilePrimary(item: NavItem, ctx: NavContext): boolean {
  return typeof item.mobilePrimary === 'function' ? item.mobilePrimary(ctx) : !!item.mobilePrimary
}
