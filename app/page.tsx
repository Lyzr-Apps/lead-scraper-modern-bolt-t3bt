'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import {
  HiOutlineMagnifyingGlass,
  HiOutlineClock,
  HiOutlineEnvelope,
  HiOutlineArrowDown,
  HiOutlineArrowUp,
  HiOutlineChevronLeft,
  HiOutlineChevronDown,
  HiOutlineChevronUp,
  HiOutlineCheck,
  HiOutlineXMark,
  HiOutlineExclamationTriangle,
  HiOutlineFunnel,
  HiOutlineArrowDownTray,
  HiOutlinePaperAirplane,
  HiOutlineSquares2X2,
  HiOutlineBars3,
  HiOutlineTrash,
  HiOutlineArrowPath,
  HiOutlineInformationCircle,
  HiOutlineChartBar,
  HiOutlineUserGroup,
  HiOutlineBolt,
  HiOutlineGlobeAlt,
  HiOutlineCheckCircle,
  HiOutlineXCircle,
} from 'react-icons/hi2'
import { FiDatabase, FiCpu, FiMail, FiTarget, FiActivity } from 'react-icons/fi'

// ==================== CONSTANTS ====================

const MANAGER_AGENT_ID = '699f06b1f2b62a5079543358'
const EMAIL_AGENT_ID = '699f06cb80c47eaf055eba6d'

const AGENTS_INFO = [
  { id: MANAGER_AGENT_ID, name: 'Lead Pipeline Manager', role: 'Manager', desc: 'Coordinates research, validation & categorization' },
  { id: '699f069a32f194e3b7d6ceef', name: 'Lead Research Agent', role: 'Sub-agent', desc: 'Searches web for matching prospects' },
  { id: '699f069a32f194e3b7d6cef1', name: 'Email Validation Agent', role: 'Sub-agent', desc: 'Validates email deliverability' },
  { id: '699f069a663a82c0405ecd54', name: 'Lead Categorization Agent', role: 'Sub-agent', desc: 'Assigns priority scores' },
  { id: EMAIL_AGENT_ID, name: 'Email Delivery Agent', role: 'Independent', desc: 'Sends lead list via Gmail' },
]

const LOADING_STEPS = [
  'Researching leads...',
  'Scanning industry databases...',
  'Validating email addresses...',
  'Checking domain deliverability...',
  'Categorizing prospects...',
  'Assigning priority scores...',
  'Compiling final lead list...',
]

// ==================== TYPES ====================

interface Lead {
  name: string
  email: string
  company: string
  role: string
  website: string
  location: string
  industry: string
  linkedin_url: string
  description: string
  validation_status: string
  confidence_score: number
  priority: string
  relevance_score: number
  company_size: string
  industry_category: string
  role_category: string
}

interface LeadSession {
  id: string
  date: string
  criteria: {
    industry: string
    role: string
    location: string
    keywords: string
    lead_count: number
  }
  leads: Lead[]
  total_found: number
  total_validated: number
  priority_breakdown: { hot: number; warm: number; cold: number }
  pipeline_summary: string
}

interface StatusMessage {
  type: 'success' | 'error' | 'info'
  text: string
}

type ActiveSection = 'dashboard' | 'review' | 'history'
type SortField = 'name' | 'company' | 'priority' | 'relevance_score' | 'validation_status'
type SortDirection = 'asc' | 'desc'

// ==================== SAMPLE DATA ====================

const SAMPLE_LEADS: Lead[] = [
  { name: 'Sarah Chen', email: 'sarah.chen@techinnovators.io', company: 'Tech Innovators', role: 'CTO', website: 'techinnovators.io', location: 'San Francisco, CA', industry: 'SaaS', linkedin_url: 'https://linkedin.com/in/sarahchen', description: 'Experienced CTO with 15 years in ML/AI-driven SaaS products.', validation_status: 'valid', confidence_score: 0.95, priority: 'hot', relevance_score: 9.2, company_size: '51-200', industry_category: 'Technology', role_category: 'C-Suite' },
  { name: 'Marcus Rivera', email: 'mrivera@cloudscale.dev', company: 'CloudScale', role: 'VP Engineering', website: 'cloudscale.dev', location: 'Austin, TX', industry: 'Cloud Infrastructure', linkedin_url: 'https://linkedin.com/in/marcusrivera', description: 'VP Engineering leading a 40-person engineering org focused on Kubernetes-native platforms.', validation_status: 'valid', confidence_score: 0.88, priority: 'hot', relevance_score: 8.7, company_size: '201-500', industry_category: 'Technology', role_category: 'VP' },
  { name: 'Emily Watson', email: 'e.watson@healthbridge.com', company: 'HealthBridge AI', role: 'Product Manager', website: 'healthbridge.com', location: 'Boston, MA', industry: 'Healthcare', linkedin_url: 'https://linkedin.com/in/emilywatson', description: 'PM specializing in AI-powered clinical decision support systems.', validation_status: 'valid', confidence_score: 0.92, priority: 'warm', relevance_score: 7.5, company_size: '51-200', industry_category: 'Healthcare', role_category: 'Product' },
  { name: 'James Liu', email: 'jliu@fintechflow.io', company: 'FintechFlow', role: 'CTO', website: 'fintechflow.io', location: 'New York, NY', industry: 'Fintech', linkedin_url: 'https://linkedin.com/in/jamesliu', description: 'Technical co-founder building real-time payment infrastructure.', validation_status: 'risky', confidence_score: 0.72, priority: 'warm', relevance_score: 7.1, company_size: '11-50', industry_category: 'Finance', role_category: 'C-Suite' },
  { name: 'Anika Patel', email: 'apatel@datanexus.ai', company: 'DataNexus', role: 'Head of AI', website: 'datanexus.ai', location: 'Seattle, WA', industry: 'AI/ML', linkedin_url: 'https://linkedin.com/in/anikapatel', description: 'Leading ML research team building enterprise data analytics solutions.', validation_status: 'valid', confidence_score: 0.96, priority: 'hot', relevance_score: 9.5, company_size: '51-200', industry_category: 'Technology', role_category: 'Director' },
  { name: 'Robert Kim', email: 'rkim@cyberguard.co', company: 'CyberGuard', role: 'VP Product', website: 'cyberguard.co', location: 'Denver, CO', industry: 'Cybersecurity', linkedin_url: 'https://linkedin.com/in/robertkim', description: 'VP Product for zero-trust security platform targeting mid-market enterprises.', validation_status: 'valid', confidence_score: 0.85, priority: 'cold', relevance_score: 5.8, company_size: '201-500', industry_category: 'Security', role_category: 'VP' },
  { name: 'Laura Gomez', email: 'lgomez@eduleap.com', company: 'EduLeap', role: 'CEO', website: 'eduleap.com', location: 'Miami, FL', industry: 'EdTech', linkedin_url: 'https://linkedin.com/in/lauragomez', description: 'Founder and CEO of an adaptive learning platform for K-12 educators.', validation_status: 'invalid', confidence_score: 0.45, priority: 'cold', relevance_score: 4.2, company_size: '11-50', industry_category: 'Education', role_category: 'C-Suite' },
]

const SAMPLE_SESSION: LeadSession = {
  id: 'sample-1',
  date: new Date().toISOString(),
  criteria: { industry: 'SaaS', role: 'CTO', location: 'San Francisco', keywords: 'AI, machine learning', lead_count: 25 },
  leads: SAMPLE_LEADS,
  total_found: 7,
  total_validated: 5,
  priority_breakdown: { hot: 3, warm: 2, cold: 2 },
  pipeline_summary: 'Successfully identified 7 leads matching SaaS/AI criteria. 3 hot leads with >85% relevance scores. 5 emails validated. Prioritized by role seniority and company fit.',
}

// ==================== HELPERS ====================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function downloadCSV(leads: Lead[], filename: string) {
  const headers = ['Name', 'Email', 'Company', 'Role', 'Industry', 'Location', 'Priority', 'Relevance Score', 'Validation Status', 'Company Size', 'Website', 'LinkedIn', 'Description']
  const rows = leads.map(l => [l.name, l.email, l.company, l.role, l.industry, l.location, l.priority, l.relevance_score, l.validation_status, l.company_size, l.website, l.linkedin_url, l.description])
  const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function getPriorityColor(priority: string): string {
  const p = (priority ?? '').toLowerCase()
  if (p === 'hot') return 'bg-destructive text-destructive-foreground'
  if (p === 'warm') return 'bg-[hsl(35,100%,50%)] text-black'
  return 'bg-muted text-muted-foreground'
}

function getValidationColor(status: string): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'valid') return 'text-accent'
  if (s === 'invalid') return 'text-destructive'
  if (s === 'risky') return 'text-[hsl(35,100%,50%)]'
  return 'text-muted-foreground'
}

function getValidationIcon(status: string) {
  const s = (status ?? '').toLowerCase()
  if (s === 'valid') return <HiOutlineCheckCircle className="w-4 h-4" />
  if (s === 'invalid') return <HiOutlineXCircle className="w-4 h-4" />
  return <HiOutlineExclamationTriangle className="w-4 h-4" />
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return dateStr ?? ''
  }
}

// ==================== ERROR BOUNDARY ====================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ==================== SUB-COMPONENTS ====================

function Sidebar({ activeSection, setActiveSection, sidebarOpen, setSidebarOpen }: {
  activeSection: ActiveSection
  setActiveSection: (s: ActiveSection) => void
  sidebarOpen: boolean
  setSidebarOpen: (o: boolean) => void
}) {
  const navItems: { id: ActiveSection; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <HiOutlineSquares2X2 className="w-5 h-5" /> },
    { id: 'history', label: 'Lead History', icon: <HiOutlineClock className="w-5 h-5" /> },
  ]

  return (
    <>
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <aside className={`fixed top-0 left-0 z-40 h-full w-60 bg-[hsl(var(--sidebar-background))] border-r border-[hsl(var(--sidebar-border))] flex flex-col transition-transform duration-200 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:z-auto`}>
        <div className="p-4 border-b border-[hsl(var(--sidebar-border))]">
          <div className="flex items-center gap-2">
            <FiTarget className="w-6 h-6 text-[hsl(var(--sidebar-primary))]" />
            <h1 className="font-mono font-bold text-lg text-[hsl(var(--sidebar-primary))]">Lead Scraper</h1>
          </div>
          <p className="text-xs text-muted-foreground mt-1 font-mono">AI-Powered Prospecting</p>
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => { setActiveSection(item.id); setSidebarOpen(false) }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors ${activeSection === item.id ? 'bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-primary))]' : 'text-[hsl(var(--sidebar-foreground))] hover:bg-[hsl(var(--sidebar-accent))]'}`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-[hsl(var(--sidebar-border))]">
          <AgentStatusPanel />
        </div>
      </aside>
    </>
  )
}

function AgentStatusPanel() {
  const [expanded, setExpanded] = useState(false)
  return (
    <div>
      <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground w-full">
        <FiCpu className="w-3.5 h-3.5" />
        <span className="font-mono">Agents ({AGENTS_INFO.length})</span>
        {expanded ? <HiOutlineChevronUp className="w-3 h-3 ml-auto" /> : <HiOutlineChevronDown className="w-3 h-3 ml-auto" />}
      </button>
      {expanded && (
        <div className="mt-2 space-y-1.5">
          {AGENTS_INFO.map((agent) => (
            <div key={agent.id} className="text-xs px-1 py-1">
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 bg-accent shrink-0" />
                <span className="text-foreground font-medium truncate">{agent.name}</span>
              </div>
              <p className="text-muted-foreground ml-3 truncate">{agent.desc}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, icon, sub }: { label: string; value: string | number; icon: React.ReactNode; sub?: string }) {
  return (
    <div className="bg-card border border-border p-4">
      <div className="flex items-center gap-2 text-muted-foreground mb-1">
        {icon}
        <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-2xl font-mono font-bold text-foreground">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  )
}

function LoadingOverlay({ elapsedSeconds }: { elapsedSeconds: number }) {
  const [stepIndex, setStepIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIndex(prev => (prev + 1) % LOADING_STEPS.length)
    }, 15000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (elapsedSeconds < 15) setStepIndex(0)
    else if (elapsedSeconds < 30) setStepIndex(1)
    else if (elapsedSeconds < 60) setStepIndex(2)
    else if (elapsedSeconds < 90) setStepIndex(3)
    else if (elapsedSeconds < 120) setStepIndex(4)
    else if (elapsedSeconds < 180) setStepIndex(5)
    else setStepIndex(6)
  }, [elapsedSeconds])

  const mins = Math.floor(elapsedSeconds / 60)
  const secs = elapsedSeconds % 60

  return (
    <div className="bg-card border border-border p-8">
      <div className="flex flex-col items-center text-center space-y-6">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 border-2 border-primary/30" />
          <div className="absolute inset-0 border-t-2 border-primary animate-spin" />
          <FiTarget className="absolute inset-0 m-auto w-6 h-6 text-primary" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Generating Your Lead List</h3>
          <p className="text-sm text-muted-foreground">This typically takes 2-5 minutes</p>
        </div>
        <div className="w-full max-w-md space-y-3">
          {LOADING_STEPS.map((step, idx) => (
            <div key={idx} className={`flex items-center gap-3 px-3 py-2 text-sm transition-all ${idx < stepIndex ? 'text-accent' : idx === stepIndex ? 'text-primary bg-primary/5 border border-primary/20' : 'text-muted-foreground/50'}`}>
              {idx < stepIndex ? (
                <HiOutlineCheck className="w-4 h-4 shrink-0" />
              ) : idx === stepIndex ? (
                <div className="w-4 h-4 shrink-0 flex items-center justify-center">
                  <div className="w-2 h-2 bg-primary animate-pulse" />
                </div>
              ) : (
                <div className="w-4 h-4 shrink-0" />
              )}
              <span className="font-mono text-xs">{step}</span>
            </div>
          ))}
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          Elapsed: {mins > 0 ? `${mins}m ` : ''}{secs}s
        </p>
      </div>
    </div>
  )
}

function InlineBanner({ message, onDismiss }: { message: StatusMessage; onDismiss: () => void }) {
  const colors = message.type === 'success'
    ? 'border-accent bg-accent/10 text-accent'
    : message.type === 'error'
    ? 'border-destructive bg-destructive/10 text-destructive'
    : 'border-primary bg-primary/10 text-primary'

  return (
    <div className={`p-3 border ${colors} flex items-center justify-between`}>
      <div className="flex items-center gap-2 text-sm">
        {message.type === 'success' ? <HiOutlineCheckCircle className="w-4 h-4 shrink-0" /> : message.type === 'error' ? <HiOutlineXCircle className="w-4 h-4 shrink-0" /> : <HiOutlineInformationCircle className="w-4 h-4 shrink-0" />}
        <span>{message.text}</span>
      </div>
      <button onClick={onDismiss} className="text-current hover:opacity-70 shrink-0">
        <HiOutlineXMark className="w-4 h-4" />
      </button>
    </div>
  )
}

function SampleDataToggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground font-mono">Sample Data</span>
      <button
        onClick={onToggle}
        className={`relative w-10 h-5 transition-colors ${enabled ? 'bg-primary' : 'bg-muted'}`}
        aria-label="Toggle sample data"
      >
        <div className={`absolute top-0.5 w-4 h-4 bg-foreground transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </button>
    </div>
  )
}

function LeadTable({ leads, selectedIds, onSelectToggle, onSelectAll, sortField, sortDir, onSort }: {
  leads: Lead[]
  selectedIds: Set<string>
  onSelectToggle: (email: string) => void
  onSelectAll: () => void
  sortField: SortField
  sortDir: SortDirection
  onSort: (field: SortField) => void
}) {
  const allSelected = leads.length > 0 && leads.every(l => selectedIds.has(l.email))

  function SortHeader({ field, label }: { field: SortField; label: string }) {
    const active = sortField === field
    return (
      <th className="px-3 py-2.5 text-left text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground select-none" onClick={() => onSort(field)}>
        <span className="flex items-center gap-1">
          {label}
          {active && (sortDir === 'asc' ? <HiOutlineArrowUp className="w-3 h-3" /> : <HiOutlineArrowDown className="w-3 h-3" />)}
        </span>
      </th>
    )
  }

  return (
    <div className="overflow-x-auto border border-border">
      <table className="w-full text-sm">
        <thead className="bg-secondary">
          <tr>
            <th className="px-3 py-2.5 w-10">
              <input type="checkbox" checked={allSelected} onChange={onSelectAll} className="accent-primary" />
            </th>
            <SortHeader field="name" label="Name" />
            <th className="px-3 py-2.5 text-left text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">Email</th>
            <SortHeader field="company" label="Company" />
            <th className="px-3 py-2.5 text-left text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">Role</th>
            <th className="px-3 py-2.5 text-left text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">Industry</th>
            <SortHeader field="priority" label="Priority" />
            <SortHeader field="relevance_score" label="Score" />
            <SortHeader field="validation_status" label="Status" />
          </tr>
        </thead>
        <tbody>
          {leads.map((lead, idx) => (
            <tr key={lead.email + idx} className={`border-t border-border hover:bg-secondary/50 transition-colors ${selectedIds.has(lead.email) ? 'bg-primary/5' : ''}`}>
              <td className="px-3 py-2.5">
                <input type="checkbox" checked={selectedIds.has(lead.email)} onChange={() => onSelectToggle(lead.email)} className="accent-primary" />
              </td>
              <td className="px-3 py-2.5">
                <div className="font-medium text-foreground">{lead.name ?? '-'}</div>
                <div className="text-xs text-muted-foreground">{lead.location ?? ''}</div>
              </td>
              <td className="px-3 py-2.5 font-mono text-xs text-foreground">{lead.email ?? '-'}</td>
              <td className="px-3 py-2.5">
                <div className="text-foreground">{lead.company ?? '-'}</div>
                <div className="text-xs text-muted-foreground">{lead.company_size ? `${lead.company_size} employees` : ''}</div>
              </td>
              <td className="px-3 py-2.5 text-foreground">{lead.role ?? '-'}</td>
              <td className="px-3 py-2.5 text-foreground text-xs">{lead.industry ?? lead.industry_category ?? '-'}</td>
              <td className="px-3 py-2.5">
                <span className={`inline-block px-2 py-0.5 text-xs font-mono font-semibold uppercase ${getPriorityColor(lead.priority)}`}>
                  {lead.priority ?? '-'}
                </span>
              </td>
              <td className="px-3 py-2.5 font-mono text-sm text-foreground">{lead.relevance_score != null ? lead.relevance_score.toFixed(1) : '-'}</td>
              <td className="px-3 py-2.5">
                <span className={`flex items-center gap-1 text-xs font-medium ${getValidationColor(lead.validation_status)}`}>
                  {getValidationIcon(lead.validation_status)}
                  {lead.validation_status ?? '-'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {leads.length === 0 && (
        <div className="text-center py-12 text-muted-foreground text-sm">No leads match your filters.</div>
      )}
    </div>
  )
}

function HistoryCard({ session, onView, onResend, onDownload }: {
  session: LeadSession
  onView: () => void
  onResend: () => void
  onDownload: () => void
}) {
  return (
    <div className="bg-card border border-border p-4 hover:border-primary/40 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs font-mono text-muted-foreground">{formatDate(session.date)}</p>
          <p className="text-sm font-semibold text-foreground mt-1">{session.criteria?.industry || 'All Industries'} / {session.criteria?.role || 'All Roles'}</p>
        </div>
        <span className="font-mono text-lg font-bold text-primary">{session.total_found ?? 0}</span>
      </div>
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        {session.criteria?.location && <span className="text-xs bg-secondary px-2 py-0.5 text-foreground">{session.criteria.location}</span>}
        {session.criteria?.keywords && <span className="text-xs bg-secondary px-2 py-0.5 text-foreground">{session.criteria.keywords}</span>}
      </div>
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs bg-destructive/20 text-destructive px-1.5 py-0.5 font-mono">{session.priority_breakdown?.hot ?? 0} HOT</span>
        <span className="text-xs bg-[hsl(35,100%,50%)]/20 text-[hsl(35,100%,50%)] px-1.5 py-0.5 font-mono">{session.priority_breakdown?.warm ?? 0} WARM</span>
        <span className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 font-mono">{session.priority_breakdown?.cold ?? 0} COLD</span>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={onView} className="flex-1 text-xs px-3 py-1.5 bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors">View</button>
        <button onClick={onResend} className="text-xs px-3 py-1.5 border border-border text-foreground hover:bg-secondary transition-colors">
          <FiMail className="w-3.5 h-3.5" />
        </button>
        <button onClick={onDownload} className="text-xs px-3 py-1.5 border border-border text-foreground hover:bg-secondary transition-colors">
          <HiOutlineArrowDownTray className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}

// ==================== MAIN PAGE ====================

export default function Page() {
  // -- Navigation
  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // -- Sample data toggle
  const [sampleMode, setSampleMode] = useState(false)

  // -- Dashboard form
  const [formData, setFormData] = useState({
    industry: '',
    role: '',
    location: '',
    keywords: '',
    leadCount: 25,
  })

  // -- Loading state
  const [generating, setGenerating] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  // -- Current leads (from most recent generation)
  const [currentLeads, setCurrentLeads] = useState<Lead[]>([])
  const [currentSession, setCurrentSession] = useState<LeadSession | null>(null)

  // -- Review screen state
  const [filterPriority, setFilterPriority] = useState('all')
  const [searchFilter, setSearchFilter] = useState('')
  const [sortField, setSortField] = useState<SortField>('relevance_score')
  const [sortDir, setSortDir] = useState<SortDirection>('desc')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // -- Email sending
  const [recipientEmail, setRecipientEmail] = useState('')
  const [emailSubject, setEmailSubject] = useState('')
  const [sendingEmail, setSendingEmail] = useState(false)

  // -- History
  const [history, setHistory] = useState<LeadSession[]>([])
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null)

  // -- Status message
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null)

  // -- Active agent tracking
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // -- Stats
  const [totalGenerated, setTotalGenerated] = useState(0)
  const [totalEmailsSent, setTotalEmailsSent] = useState(0)

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('lead_history')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          setHistory(parsed)
          const total = parsed.reduce((sum: number, s: LeadSession) => sum + (s.total_found ?? 0), 0)
          setTotalGenerated(total)
        }
      }
      const emailCount = localStorage.getItem('lead_emails_sent')
      if (emailCount) setTotalEmailsSent(parseInt(emailCount, 10) || 0)
    } catch { /* ignore */ }
  }, [])

  // Save history to localStorage
  const saveHistory = useCallback((sessions: LeadSession[]) => {
    setHistory(sessions)
    try {
      localStorage.setItem('lead_history', JSON.stringify(sessions))
    } catch { /* ignore */ }
  }, [])

  // Timer during generation
  useEffect(() => {
    if (!generating) return
    setElapsedSeconds(0)
    const interval = setInterval(() => setElapsedSeconds(s => s + 1), 1000)
    return () => clearInterval(interval)
  }, [generating])

  // -- Sample data logic
  useEffect(() => {
    if (sampleMode) {
      setCurrentLeads(SAMPLE_LEADS)
      setCurrentSession(SAMPLE_SESSION)
      setFormData({ industry: 'SaaS', role: 'CTO', location: 'San Francisco', keywords: 'AI, machine learning', leadCount: 25 })
    } else {
      if (currentSession?.id === 'sample-1') {
        setCurrentLeads([])
        setCurrentSession(null)
      }
      setFormData({ industry: '', role: '', location: '', keywords: '', leadCount: 25 })
    }
  }, [sampleMode])

  // ====== GENERATE LEADS ======
  const handleGenerate = useCallback(async () => {
    if (!formData.industry && !formData.role && !formData.location && !formData.keywords) {
      setStatusMessage({ type: 'error', text: 'Please fill in at least one search criteria field.' })
      return
    }

    setGenerating(true)
    setStatusMessage(null)
    setActiveAgentId(MANAGER_AGENT_ID)

    const message = `Search for leads matching the following criteria:
- Industry: ${formData.industry || 'Any'}
- Role: ${formData.role || 'Any'}
- Location: ${formData.location || 'Any'}
- Keywords: ${formData.keywords || 'None specified'}
- Number of leads to find: ${formData.leadCount}

Please research prospects, validate their emails, and categorize them by priority.`

    try {
      const result = await callAIAgent(message, MANAGER_AGENT_ID)
      setActiveAgentId(null)

      if (result.success) {
        let data = result?.response?.result
        if (typeof data === 'string') {
          try { data = JSON.parse(data) } catch { /* keep as string */ }
        }

        const leads: Lead[] = Array.isArray(data?.categorized_leads) ? data.categorized_leads : []
        const session: LeadSession = {
          id: Date.now().toString(),
          date: new Date().toISOString(),
          criteria: {
            industry: formData.industry,
            role: formData.role,
            location: formData.location,
            keywords: formData.keywords,
            lead_count: formData.leadCount,
          },
          leads,
          total_found: data?.total_leads_found ?? leads.length,
          total_validated: data?.total_validated ?? 0,
          priority_breakdown: {
            hot: data?.priority_breakdown?.hot ?? 0,
            warm: data?.priority_breakdown?.warm ?? 0,
            cold: data?.priority_breakdown?.cold ?? 0,
          },
          pipeline_summary: data?.pipeline_summary ?? '',
        }

        setCurrentLeads(leads)
        setCurrentSession(session)
        setSelectedIds(new Set(leads.map(l => l.email)))

        const newHistory = [session, ...history]
        saveHistory(newHistory)
        setTotalGenerated(prev => prev + (session.total_found ?? 0))

        setActiveSection('review')
        setStatusMessage({ type: 'success', text: `Successfully found ${session.total_found} leads! ${session.total_validated} emails validated.` })
      } else {
        setStatusMessage({ type: 'error', text: result?.error ?? 'Failed to generate leads. Please try again.' })
      }
    } catch (err) {
      setActiveAgentId(null)
      setStatusMessage({ type: 'error', text: 'An unexpected error occurred. Please try again.' })
    }

    setGenerating(false)
  }, [formData, history, saveHistory])

  // ====== SEND EMAIL ======
  const handleSendEmail = useCallback(async (leads: Lead[]) => {
    if (!recipientEmail) {
      setStatusMessage({ type: 'error', text: 'Please enter a recipient email address.' })
      return
    }

    const selectedLeads = leads.filter(l => selectedIds.has(l.email))
    if (selectedLeads.length === 0) {
      setStatusMessage({ type: 'error', text: 'Please select at least one lead to send.' })
      return
    }

    setSendingEmail(true)
    setStatusMessage(null)
    setActiveAgentId(EMAIL_AGENT_ID)

    const subject = emailSubject || `Your Lead List - ${new Date().toLocaleDateString()}`
    const message = `Please send the following lead list to ${recipientEmail} with subject "${subject}".

Lead Data:
${JSON.stringify(selectedLeads, null, 2)}

Recipient Email: ${recipientEmail}
Subject: ${subject}`

    try {
      const result = await callAIAgent(message, EMAIL_AGENT_ID)
      setActiveAgentId(null)

      if (result.success) {
        let data = result?.response?.result
        if (typeof data === 'string') {
          try { data = JSON.parse(data) } catch { /* keep */ }
        }

        const sent = data?.email_sent ?? false
        const status = data?.send_status ?? ''

        if (sent || status?.toLowerCase()?.includes('success') || status?.toLowerCase()?.includes('sent')) {
          setStatusMessage({ type: 'success', text: `Lead list sent successfully to ${recipientEmail}!` })
          setTotalEmailsSent(prev => {
            const newVal = prev + 1
            try { localStorage.setItem('lead_emails_sent', String(newVal)) } catch { /* ignore */ }
            return newVal
          })
        } else {
          setStatusMessage({ type: 'success', text: data?.message ?? `Email delivery initiated to ${recipientEmail}.` })
        }
      } else {
        setStatusMessage({ type: 'error', text: result?.error ?? 'Failed to send email. Please try again.' })
      }
    } catch {
      setActiveAgentId(null)
      setStatusMessage({ type: 'error', text: 'An unexpected error occurred while sending.' })
    }

    setSendingEmail(false)
  }, [recipientEmail, emailSubject, selectedIds])

  // ====== FILTERING / SORTING ======
  const filteredLeads = useMemo(() => {
    let filtered = [...currentLeads]
    if (filterPriority !== 'all') {
      filtered = filtered.filter(l => (l.priority ?? '').toLowerCase() === filterPriority)
    }
    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase()
      filtered = filtered.filter(l =>
        (l.name ?? '').toLowerCase().includes(q) ||
        (l.email ?? '').toLowerCase().includes(q) ||
        (l.company ?? '').toLowerCase().includes(q) ||
        (l.role ?? '').toLowerCase().includes(q) ||
        (l.industry ?? '').toLowerCase().includes(q)
      )
    }
    filtered.sort((a, b) => {
      let aVal: string | number = ''
      let bVal: string | number = ''
      if (sortField === 'relevance_score') {
        aVal = a.relevance_score ?? 0
        bVal = b.relevance_score ?? 0
      } else if (sortField === 'priority') {
        const order: Record<string, number> = { hot: 3, warm: 2, cold: 1 }
        aVal = order[(a.priority ?? '').toLowerCase()] ?? 0
        bVal = order[(b.priority ?? '').toLowerCase()] ?? 0
      } else {
        aVal = (a[sortField] ?? '').toString().toLowerCase()
        bVal = (b[sortField] ?? '').toString().toLowerCase()
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return filtered
  }, [currentLeads, filterPriority, searchFilter, sortField, sortDir])

  const handleSort = useCallback((field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }, [sortField])

  const handleSelectToggle = useCallback((email: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(email)) next.delete(email)
      else next.add(email)
      return next
    })
  }, [])

  const handleSelectAll = useCallback(() => {
    if (filteredLeads.every(l => selectedIds.has(l.email))) {
      setSelectedIds(prev => {
        const next = new Set(prev)
        filteredLeads.forEach(l => next.delete(l.email))
        return next
      })
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev)
        filteredLeads.forEach(l => next.add(l.email))
        return next
      })
    }
  }, [filteredLeads, selectedIds])

  // ====== HISTORY ACTIONS ======
  const handleViewHistorySession = useCallback((session: LeadSession) => {
    setCurrentLeads(Array.isArray(session.leads) ? session.leads : [])
    setCurrentSession(session)
    setSelectedIds(new Set((Array.isArray(session.leads) ? session.leads : []).map(l => l.email)))
    setFilterPriority('all')
    setSearchFilter('')
    setActiveSection('review')
  }, [])

  const handleDeleteHistory = useCallback((sessionId: string) => {
    const newHistory = history.filter(s => s.id !== sessionId)
    saveHistory(newHistory)
    if (expandedHistoryId === sessionId) setExpandedHistoryId(null)
  }, [history, saveHistory, expandedHistoryId])

  // ====== LAST RUN ======
  const lastRun = useMemo(() => {
    if (history.length === 0) return null
    return history[0]
  }, [history])

  const successRate = useMemo(() => {
    if (totalGenerated === 0) return '0%'
    const validCount = history.reduce((sum, s) => sum + (s.total_validated ?? 0), 0)
    return `${Math.round((validCount / totalGenerated) * 100)}%`
  }, [history, totalGenerated])

  // ==================== RENDER ====================

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        <Sidebar
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />

        <main className="flex-1 min-h-screen overflow-y-auto">
          {/* Top bar */}
          <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
                <HiOutlineBars3 className="w-5 h-5 text-foreground" />
              </button>
              <h2 className="font-semibold text-foreground text-sm">
                {activeSection === 'dashboard' ? 'Dashboard' : activeSection === 'review' ? 'Review Leads' : 'Lead History'}
              </h2>
              {activeAgentId && (
                <span className="flex items-center gap-1.5 text-xs text-primary font-mono">
                  <FiActivity className="w-3 h-3 animate-pulse" />
                  {AGENTS_INFO.find(a => a.id === activeAgentId)?.name ?? 'Processing...'}
                </span>
              )}
            </div>
            <SampleDataToggle enabled={sampleMode} onToggle={() => setSampleMode(s => !s)} />
          </header>

          <div className="p-4 lg:p-6 max-w-7xl mx-auto">
            {/* Status message */}
            {statusMessage && (
              <div className="mb-4">
                <InlineBanner message={statusMessage} onDismiss={() => setStatusMessage(null)} />
              </div>
            )}

            {/* ============== DASHBOARD ============== */}
            {activeSection === 'dashboard' && (
              <div className="space-y-6">
                {generating ? (
                  <LoadingOverlay elapsedSeconds={elapsedSeconds} />
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    {/* Left Column - Search Form */}
                    <div className="lg:col-span-3 space-y-4">
                      <div className="bg-card border border-border p-5">
                        <div className="flex items-center gap-2 mb-4">
                          <HiOutlineMagnifyingGlass className="w-5 h-5 text-primary" />
                          <h3 className="font-semibold text-foreground">Search Criteria</h3>
                        </div>
                        <div className="space-y-3">
                          <div>
                            <label className="block text-xs font-medium text-muted-foreground mb-1 font-mono uppercase tracking-wider">Industry</label>
                            <input
                              type="text"
                              placeholder="e.g., SaaS, Healthcare, Fintech"
                              value={formData.industry}
                              onChange={(e) => setFormData(prev => ({ ...prev, industry: e.target.value }))}
                              className="w-full px-3 py-2 bg-input border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-muted-foreground mb-1 font-mono uppercase tracking-wider">Job Role</label>
                            <input
                              type="text"
                              placeholder="e.g., CTO, VP Engineering, Product Manager"
                              value={formData.role}
                              onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value }))}
                              className="w-full px-3 py-2 bg-input border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-muted-foreground mb-1 font-mono uppercase tracking-wider">Location</label>
                            <input
                              type="text"
                              placeholder="e.g., San Francisco, New York, Remote"
                              value={formData.location}
                              onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                              className="w-full px-3 py-2 bg-input border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-muted-foreground mb-1 font-mono uppercase tracking-wider">Keywords</label>
                            <input
                              type="text"
                              placeholder="e.g., AI, machine learning, startup"
                              value={formData.keywords}
                              onChange={(e) => setFormData(prev => ({ ...prev, keywords: e.target.value }))}
                              className="w-full px-3 py-2 bg-input border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-muted-foreground mb-1 font-mono uppercase tracking-wider">Lead Count</label>
                            <input
                              type="number"
                              min={5}
                              max={100}
                              value={formData.leadCount}
                              onChange={(e) => setFormData(prev => ({ ...prev, leadCount: Math.max(5, Math.min(100, parseInt(e.target.value, 10) || 25)) }))}
                              className="w-32 px-3 py-2 bg-input border border-border text-foreground text-sm font-mono focus:outline-none focus:border-primary"
                            />
                          </div>
                          <button
                            onClick={handleGenerate}
                            disabled={generating}
                            className="w-full mt-2 px-4 py-3 bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
                          >
                            <FiTarget className="w-4 h-4" />
                            Generate Lead List
                          </button>
                        </div>
                      </div>

                      {/* Pipeline Summary */}
                      {currentSession?.pipeline_summary && (
                        <div className="bg-card border border-border p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <HiOutlineInformationCircle className="w-4 h-4 text-primary" />
                            <h4 className="text-sm font-semibold text-foreground">Pipeline Summary</h4>
                          </div>
                          <div className="text-muted-foreground">
                            {renderMarkdown(currentSession.pipeline_summary)}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Column - Stats + Quick History */}
                    <div className="lg:col-span-2 space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <StatCard label="Total Leads" value={totalGenerated} icon={<HiOutlineUserGroup className="w-4 h-4" />} />
                        <StatCard label="Emails Sent" value={totalEmailsSent} icon={<HiOutlineEnvelope className="w-4 h-4" />} />
                        <StatCard label="Validation Rate" value={successRate} icon={<HiOutlineChartBar className="w-4 h-4" />} />
                        <StatCard label="Last Run" value={lastRun ? formatDate(lastRun.date).split(',')[0] ?? '-' : '-'} icon={<HiOutlineClock className="w-4 h-4" />} sub={lastRun ? `${lastRun.total_found ?? 0} leads` : 'No runs yet'} />
                      </div>

                      <div className="bg-card border border-border p-4">
                        <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                          <HiOutlineBolt className="w-4 h-4 text-primary" />
                          Recent Runs
                        </h4>
                        {history.length === 0 && !sampleMode ? (
                          <div className="text-center py-6 text-muted-foreground text-xs">
                            <FiDatabase className="w-8 h-8 mx-auto mb-2 opacity-40" />
                            <p>No lead lists generated yet.</p>
                            <p>Fill in the search criteria to get started.</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {(sampleMode && history.length === 0 ? [SAMPLE_SESSION] : history.slice(0, 3)).map((session) => (
                              <button
                                key={session.id}
                                onClick={() => handleViewHistorySession(session)}
                                className="w-full text-left p-3 border border-border hover:border-primary/30 transition-colors"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-mono text-muted-foreground">{formatDate(session.date).split(',')[0]}</span>
                                  <span className="text-xs font-mono text-primary font-semibold">{session.total_found ?? 0} leads</span>
                                </div>
                                <p className="text-sm text-foreground mt-1 truncate">
                                  {session.criteria?.industry || 'All'} / {session.criteria?.role || 'All'}
                                </p>
                                <div className="flex items-center gap-1.5 mt-1.5">
                                  <span className="text-[10px] bg-destructive/20 text-destructive px-1 font-mono">{session.priority_breakdown?.hot ?? 0}H</span>
                                  <span className="text-[10px] bg-[hsl(35,100%,50%)]/20 text-[hsl(35,100%,50%)] px-1 font-mono">{session.priority_breakdown?.warm ?? 0}W</span>
                                  <span className="text-[10px] bg-muted text-muted-foreground px-1 font-mono">{session.priority_breakdown?.cold ?? 0}C</span>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ============== REVIEW SCREEN ============== */}
            {activeSection === 'review' && (
              <div className="space-y-4">
                {/* Summary Bar */}
                {currentSession && (
                  <div className="bg-card border border-border p-4">
                    <div className="flex flex-wrap items-center gap-4 lg:gap-8">
                      <div>
                        <span className="text-xs font-mono text-muted-foreground uppercase">Total Found</span>
                        <p className="text-xl font-mono font-bold text-foreground">{currentSession.total_found ?? 0}</p>
                      </div>
                      <div>
                        <span className="text-xs font-mono text-muted-foreground uppercase">Validated</span>
                        <p className="text-xl font-mono font-bold text-accent">{currentSession.total_validated ?? 0}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-center">
                          <span className="block text-xs font-mono text-muted-foreground uppercase">Hot</span>
                          <span className="inline-block mt-0.5 px-3 py-1 bg-destructive text-destructive-foreground font-mono font-bold text-lg">{currentSession.priority_breakdown?.hot ?? 0}</span>
                        </div>
                        <div className="text-center">
                          <span className="block text-xs font-mono text-muted-foreground uppercase">Warm</span>
                          <span className="inline-block mt-0.5 px-3 py-1 bg-[hsl(35,100%,50%)] text-black font-mono font-bold text-lg">{currentSession.priority_breakdown?.warm ?? 0}</span>
                        </div>
                        <div className="text-center">
                          <span className="block text-xs font-mono text-muted-foreground uppercase">Cold</span>
                          <span className="inline-block mt-0.5 px-3 py-1 bg-muted text-muted-foreground font-mono font-bold text-lg">{currentSession.priority_breakdown?.cold ?? 0}</span>
                        </div>
                      </div>
                      <div className="ml-auto text-right hidden md:block">
                        <span className="text-xs font-mono text-muted-foreground uppercase">Criteria</span>
                        <p className="text-sm text-foreground">{currentSession.criteria?.industry || 'All'} / {currentSession.criteria?.role || 'All'} / {currentSession.criteria?.location || 'Anywhere'}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Pipeline Summary */}
                {currentSession?.pipeline_summary && (
                  <div className="bg-card border border-border p-4">
                    <details>
                      <summary className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-foreground">
                        <HiOutlineInformationCircle className="w-4 h-4 text-primary" />
                        Pipeline Summary
                      </summary>
                      <div className="mt-2 text-muted-foreground">
                        {renderMarkdown(currentSession.pipeline_summary)}
                      </div>
                    </details>
                  </div>
                )}

                {/* Filter Bar */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 bg-card border border-border px-3 py-1.5">
                    <HiOutlineFunnel className="w-4 h-4 text-muted-foreground" />
                    <select
                      value={filterPriority}
                      onChange={(e) => setFilterPriority(e.target.value)}
                      className="bg-transparent text-sm text-foreground focus:outline-none cursor-pointer"
                    >
                      <option value="all">All Priorities</option>
                      <option value="hot">Hot</option>
                      <option value="warm">Warm</option>
                      <option value="cold">Cold</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2 bg-card border border-border px-3 py-1.5 flex-1 min-w-[200px] max-w-sm">
                    <HiOutlineMagnifyingGlass className="w-4 h-4 text-muted-foreground shrink-0" />
                    <input
                      type="text"
                      placeholder="Search leads..."
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none w-full"
                    />
                    {searchFilter && (
                      <button onClick={() => setSearchFilter('')}>
                        <HiOutlineXMark className="w-4 h-4 text-muted-foreground" />
                      </button>
                    )}
                  </div>
                  <span className="text-xs font-mono text-muted-foreground">{filteredLeads.length} of {currentLeads.length} leads</span>
                  <span className="text-xs font-mono text-primary">{selectedIds.size} selected</span>
                </div>

                {/* Lead Table */}
                <LeadTable
                  leads={filteredLeads}
                  selectedIds={selectedIds}
                  onSelectToggle={handleSelectToggle}
                  onSelectAll={handleSelectAll}
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                />

                {/* Lead Detail (expanded row preview) */}
                {filteredLeads.length > 0 && (
                  <div className="bg-card border border-border p-4">
                    <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                      <HiOutlineGlobeAlt className="w-4 h-4 text-primary" />
                      Lead Details (click row checkboxes to select)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {filteredLeads.filter(l => selectedIds.has(l.email)).slice(0, 6).map((lead, idx) => (
                        <div key={lead.email + idx} className="border border-border p-3 text-xs space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-foreground text-sm">{lead.name ?? '-'}</span>
                            <span className={`px-1.5 py-0.5 font-mono font-semibold uppercase text-[10px] ${getPriorityColor(lead.priority)}`}>{lead.priority ?? '-'}</span>
                          </div>
                          <p className="text-muted-foreground">{lead.role ?? '-'} at {lead.company ?? '-'}</p>
                          <p className="font-mono text-foreground">{lead.email ?? '-'}</p>
                          {lead.website && (
                            <a href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline block truncate">{lead.website}</a>
                          )}
                          {lead.linkedin_url && (
                            <a href={lead.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-[hsl(var(--chart-3))] hover:underline block truncate">{lead.linkedin_url}</a>
                          )}
                          {lead.description && <p className="text-muted-foreground leading-relaxed">{lead.description}</p>}
                          <div className="flex items-center gap-2 pt-1 flex-wrap">
                            <span className="text-muted-foreground">Score: <span className="text-foreground font-mono">{lead.relevance_score != null ? lead.relevance_score.toFixed(1) : '-'}</span></span>
                            <span className="text-muted-foreground">Conf: <span className="text-foreground font-mono">{lead.confidence_score != null ? `${(lead.confidence_score * 100).toFixed(0)}%` : '-'}</span></span>
                            {lead.company_size && <span className="text-muted-foreground">{lead.company_size} emp</span>}
                            {lead.role_category && <span className="bg-secondary px-1.5 py-0.5 text-foreground">{lead.role_category}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Bar */}
                <div className="bg-card border border-border p-4 space-y-4">
                  <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <HiOutlinePaperAirplane className="w-4 h-4 text-primary" />
                    Send Lead List via Email
                  </h4>
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="flex-1 min-w-[220px]">
                      <label className="block text-xs font-medium text-muted-foreground mb-1 font-mono uppercase tracking-wider">Recipient Email *</label>
                      <input
                        type="email"
                        placeholder="john@example.com"
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-input border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div className="flex-1 min-w-[220px]">
                      <label className="block text-xs font-medium text-muted-foreground mb-1 font-mono uppercase tracking-wider">Subject (optional)</label>
                      <input
                        type="text"
                        placeholder={`Your Lead List - ${new Date().toLocaleDateString()}`}
                        value={emailSubject}
                        onChange={(e) => setEmailSubject(e.target.value)}
                        className="w-full px-3 py-2 bg-input border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => handleSendEmail(currentLeads)}
                      disabled={sendingEmail || !recipientEmail}
                      className="px-5 py-2.5 bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
                    >
                      {sendingEmail ? (
                        <>
                          <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" style={{ borderRadius: '50%' }} />
                          Sending...
                        </>
                      ) : (
                        <>
                          <FiMail className="w-4 h-4" />
                          Send to Gmail ({selectedIds.size} leads)
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => {
                        const selected = currentLeads.filter(l => selectedIds.has(l.email))
                        downloadCSV(selected.length > 0 ? selected : currentLeads, `leads_${Date.now()}.csv`)
                        setStatusMessage({ type: 'success', text: 'CSV downloaded successfully.' })
                      }}
                      className="px-4 py-2.5 border border-border text-foreground text-sm font-medium hover:bg-secondary flex items-center gap-2 transition-colors"
                    >
                      <HiOutlineArrowDownTray className="w-4 h-4" />
                      Download CSV
                    </button>
                    <button
                      onClick={() => setActiveSection('dashboard')}
                      className="px-4 py-2.5 text-muted-foreground text-sm hover:text-foreground flex items-center gap-2 transition-colors"
                    >
                      <HiOutlineChevronLeft className="w-4 h-4" />
                      Back to Dashboard
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ============== HISTORY SCREEN ============== */}
            {activeSection === 'history' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    <HiOutlineClock className="w-5 h-5 text-primary" />
                    Lead Generation History
                  </h3>
                  {history.length > 0 && (
                    <span className="text-xs font-mono text-muted-foreground">{history.length} session{history.length !== 1 ? 's' : ''}</span>
                  )}
                </div>

                {history.length === 0 && !sampleMode ? (
                  <div className="bg-card border border-border p-12 text-center">
                    <FiDatabase className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                    <h4 className="text-lg font-semibold text-foreground mb-1">No History Yet</h4>
                    <p className="text-sm text-muted-foreground mb-4">Generate your first lead list from the Dashboard to see it here.</p>
                    <button onClick={() => setActiveSection('dashboard')} className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
                      Go to Dashboard
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {(sampleMode && history.length === 0 ? [SAMPLE_SESSION] : history).map((session) => (
                        <HistoryCard
                          key={session.id}
                          session={session}
                          onView={() => handleViewHistorySession(session)}
                          onResend={() => {
                            handleViewHistorySession(session)
                            setStatusMessage({ type: 'info', text: 'Enter a recipient email in the action bar below to resend this list.' })
                          }}
                          onDownload={() => {
                            const leads = Array.isArray(session.leads) ? session.leads : []
                            downloadCSV(leads, `leads_${session.id}.csv`)
                            setStatusMessage({ type: 'success', text: 'CSV downloaded.' })
                          }}
                        />
                      ))}
                    </div>

                    {/* Expanded session detail */}
                    {expandedHistoryId && (
                      <div className="bg-card border border-border p-4">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-semibold text-foreground text-sm">Session Details</h4>
                          <button onClick={() => setExpandedHistoryId(null)}>
                            <HiOutlineXMark className="w-4 h-4 text-muted-foreground" />
                          </button>
                        </div>
                        {(() => {
                          const session = history.find(s => s.id === expandedHistoryId)
                          if (!session) return <p className="text-muted-foreground text-sm">Session not found.</p>
                          const leads = Array.isArray(session.leads) ? session.leads : []
                          return (
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs">
                                <thead className="bg-secondary">
                                  <tr>
                                    <th className="px-2 py-2 text-left font-mono text-muted-foreground">Name</th>
                                    <th className="px-2 py-2 text-left font-mono text-muted-foreground">Email</th>
                                    <th className="px-2 py-2 text-left font-mono text-muted-foreground">Company</th>
                                    <th className="px-2 py-2 text-left font-mono text-muted-foreground">Role</th>
                                    <th className="px-2 py-2 text-left font-mono text-muted-foreground">Priority</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {leads.map((lead, idx) => (
                                    <tr key={idx} className="border-t border-border">
                                      <td className="px-2 py-1.5 text-foreground">{lead.name ?? '-'}</td>
                                      <td className="px-2 py-1.5 font-mono text-foreground">{lead.email ?? '-'}</td>
                                      <td className="px-2 py-1.5 text-foreground">{lead.company ?? '-'}</td>
                                      <td className="px-2 py-1.5 text-foreground">{lead.role ?? '-'}</td>
                                      <td className="px-2 py-1.5">
                                        <span className={`px-1.5 py-0.5 font-mono uppercase text-[10px] font-semibold ${getPriorityColor(lead.priority)}`}>{lead.priority ?? '-'}</span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              {leads.length === 0 && <p className="text-center py-4 text-muted-foreground text-sm">No leads in this session.</p>}
                            </div>
                          )
                        })()}
                      </div>
                    )}

                    {history.length > 0 && (
                      <div className="text-right">
                        <button
                          onClick={() => {
                            if (confirm('Clear all lead generation history? This cannot be undone.')) {
                              saveHistory([])
                              setTotalGenerated(0)
                              setStatusMessage({ type: 'info', text: 'History cleared.' })
                            }
                          }}
                          className="text-xs text-destructive hover:text-destructive/80 flex items-center gap-1 ml-auto transition-colors"
                        >
                          <HiOutlineTrash className="w-3.5 h-3.5" />
                          Clear All History
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
