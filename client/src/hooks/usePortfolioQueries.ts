import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getProjects,
  getAdminProjects,
  getSkills,
  getJourney,
  getContactLinks,
  getAdminContactLinks,
  getFloatingCards,
  getAdminFloatingCards,
  getAlertStatus,
  getProfileSettings,
  getServices,
  getAdminServices,
  getMessages,
  updateProfileSettings,
  submitContactMessage,
} from "@/lib/api"
import type { Project, Skill, JourneyItem, ContactLink, FloatingCard, ProfileSettings, Service, Message, AlertStatus } from "@/types/api"

// QUERY KEYS CONSTANTS FOR REUSE & INVALIDATION
export const QUERY_KEYS = {
  projects: ["projects"] as const,
  adminProjects: ["adminProjects"] as const,
  alerts: ["alerts"] as const,
  skills: ["skills"] as const,
  journey: ["journey"] as const,
  contactLinks: ["contactLinks"] as const,
  adminContactLinks: ["adminContactLinks"] as const,
  floatingCards: ["floatingCards"] as const,
  adminFloatingCards: ["adminFloatingCards"] as const,
  profileSettings: ["profileSettings"] as const,
  messages: ["messages"] as const,
  services: ["services"] as const,
  adminServices: ["adminServices"] as const,
}

const STALE_TIME = 1000 * 60 * 15 // 15 minutes cache
const GC_TIME = 1000 * 60 * 60 // 1 hour memory retention

// CACHED DATA FETCHING HOOKS
export function useServicesQuery() {
  return useQuery<Service[]>({
    queryKey: QUERY_KEYS.services,
    queryFn: getServices,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  })
}

export function useProjectsQuery() {
  return useQuery<Project[]>({
    queryKey: QUERY_KEYS.projects,
    queryFn: getProjects,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  })
}

export function useAdminProjectsQuery() {
  return useQuery<Project[]>({
    queryKey: QUERY_KEYS.adminProjects,
    queryFn: getAdminProjects,
    staleTime: 1000 * 60 * 5,
    gcTime: GC_TIME,
  })
}

export function useFloatingCardsQuery() {
  return useQuery<FloatingCard[]>({
    queryKey: QUERY_KEYS.floatingCards,
    queryFn: getFloatingCards,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  })
}

export function useAlertStatusQuery(enabled: boolean) {
  return useQuery<AlertStatus>({
    queryKey: QUERY_KEYS.alerts,
    queryFn: getAlertStatus,
    enabled,
    staleTime: 0,
  })
}

export function useSkillsQuery() {
  return useQuery<Skill[]>({
    queryKey: QUERY_KEYS.skills,
    queryFn: getSkills,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  })
}

export function useJourneyQuery() {
  return useQuery<JourneyItem[]>({
    queryKey: QUERY_KEYS.journey,
    queryFn: getJourney,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  })
}

export function useContactLinksQuery() {
  return useQuery<ContactLink[]>({
    queryKey: QUERY_KEYS.contactLinks,
    queryFn: getContactLinks,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  })
}

export function useAdminContactLinksQuery() {
  return useQuery<ContactLink[]>({
    queryKey: QUERY_KEYS.adminContactLinks,
    queryFn: getAdminContactLinks,
    staleTime: 1000 * 60 * 5,
    gcTime: GC_TIME,
  })
}

export function useAdminFloatingCardsQuery() {
  return useQuery<FloatingCard[]>({
    queryKey: QUERY_KEYS.adminFloatingCards,
    queryFn: getAdminFloatingCards,
    staleTime: 1000 * 60 * 5,
    gcTime: GC_TIME,
  })
}

export function useAdminServicesQuery() {
  return useQuery<Service[]>({
    queryKey: QUERY_KEYS.adminServices,
    queryFn: getAdminServices,
    staleTime: 1000 * 60 * 5,
    gcTime: GC_TIME,
  })
}

export function useMessagesQuery() {
  return useQuery<Message[]>({
    queryKey: QUERY_KEYS.messages,
    queryFn: getMessages,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: true,
  })
}

export function useProfileSettingsQuery() {
  return useQuery<ProfileSettings>({
    queryKey: QUERY_KEYS.profileSettings,
    queryFn: getProfileSettings,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  })
}

// MUTATION HOOKS WITH QUERY CACHE INVALIDATION
export function useUpdateProfileSettingsMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateProfileSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.profileSettings })
    },
  })
}

export function useSubmitContactMessageMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: submitContactMessage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.messages })
    },
  })
}
