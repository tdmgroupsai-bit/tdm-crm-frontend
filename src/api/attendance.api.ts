import { apiClient } from '@/lib/api-client'
import type { Attendance, AttendanceStatus, EmployeeLocations, TeamAttendanceItem } from '@/types'
import type { WorkReportCounts } from '@/lib/work-report'

export interface CheckInPayload {
  dayType: Extract<AttendanceStatus, 'PRESENT' | 'HALF_DAY' | 'ON_SITE_VISIT'>
  notes?: string
  /** Where the employee is at check-in (browser geolocation; omitted if denied). */
  lat?: number
  lng?: number
  accuracy?: number
}

export interface LocationPingPayload {
  lat: number
  lng: number
  accuracy?: number
}

export interface CheckOutPayload {
  /** How many of each thing was done today (calls, site visits, meetings...). */
  counts?: WorkReportCounts
  /** Optional note. A check-out needs this and/or at least one count above 0. */
  summary?: string
  /** Leads the day's work was done on. */
  leadIds?: string[]
}

export interface AttendanceRangeQuery {
  from?: string
  to?: string
}

export const attendanceApi = {
  checkIn: (payload: CheckInPayload) =>
    apiClient.post<Attendance>('/attendance/check-in', payload).then((r) => r.data),

  checkOut: (payload: CheckOutPayload) =>
    apiClient.post<Attendance>('/attendance/check-out', payload).then((r) => r.data),

  today: () => apiClient.get<Attendance | null>('/attendance/today').then((r) => r.data),

  mine: (query: AttendanceRangeQuery = {}) =>
    apiClient.get<Attendance[]>('/attendance/me', { params: query }).then((r) => r.data),

  team: (date?: string) =>
    apiClient
      .get<TeamAttendanceItem[]>('/attendance/team', { params: date ? { date } : {} })
      .then((r) => r.data),

  org: (date?: string) =>
    apiClient
      .get<TeamAttendanceItem[]>('/attendance/org', { params: date ? { date } : {} })
      .then((r) => r.data),

  forEmployee: (employeeId: string, query: AttendanceRangeQuery = {}) =>
    apiClient.get<Attendance[]>(`/attendance/${employeeId}`, { params: query }).then((r) => r.data),

  /** Record a location ping for the caller's open work day (sent ~every 20 min while open). */
  recordLocation: (payload: LocationPingPayload) =>
    apiClient.post<{ ok: true; capturedAt: string }>('/attendance/location', payload).then((r) => r.data),

  /** An employee's check-in point and location trail for a day. */
  locations: (employeeId: string, date?: string) =>
    apiClient
      .get<EmployeeLocations>(`/attendance/${employeeId}/locations`, { params: date ? { date } : {} })
      .then((r) => r.data),
}
