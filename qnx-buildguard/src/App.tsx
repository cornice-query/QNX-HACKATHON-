import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import {
  Activity, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight,
  BookOpen, Boxes, Bug, Check, CheckCircle2, ChevronDown, ChevronRight,
  CircleAlert, CircleCheck, ClipboardCheck, Code2, Copy, Cpu, Download,
  FileCode2, FileJson, FileText, Filter, Folder, GitBranch,
  Info, LayoutDashboard, Menu, Play, RefreshCw,
  ScanSearch, Search, Settings2, ShieldCheck, Sparkles, Terminal, TriangleAlert,
  X, Zap,
} from 'lucide-react'
import { getCounts, projects, type AuditCheck, type DemoProject, type Finding, type Severity } from './data'

type View = 'overview' | 'projects' | 'audit' | 'diagnostics' | 'reports' | 'docs'
type Toast = { kind: 'success' | 'info' | 'error'; message: string }

const navItems: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects', icon: Folder },
  { id: 'audit', label: 'Configuration audit', icon: ScanSearch },
  { id: 'diagnostics', label: 'Build diagnostics', icon: Bug },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'docs', label: 'Documentation', icon: BookOpen },
]

const severityMeta: Record<Severity, { label: string; icon: typeof CircleAlert }> = {
  error: { label: 'Error', icon: CircleAlert },
  warning: { label: 'Warning', icon: TriangleAlert },
  pass: { label: 'Passed', icon: CircleCheck },
  info: { label: 'Info', icon: Info },
}

function App() {
  const [workspace, setWorkspace] = useState(false)
  const [view, setView] = useState<View>('overview')
  const [projectId, setProjectId] = useState('robotics-control-service')
  const [selectedFindingId, setSelectedFindingId] = useState('compiler-path')
  const [selectedFile, setSelectedFile] = useState('qnx-toolchain.cmake')
  const [filter, setFilter] = useState<'all' | 'error' | 'warning' | 'pass'>('all')
  const [search, setSearch] = useState('')
  const [isRunning, setIsRunning] = useState(false)
  const [runCount, setRunCount] = useState(0)
  const [lastRun, setLastRun] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const [mobileSidebar, setMobileSidebar] = useState(false)

  const activeProject = projects.find((p) => p.id === projectId) ?? projects[1]
  const counts = getCounts(activeProject.findings)
  const selectedFinding = (activeProject.findings.find((f) => f.id === selectedFindingId) ?? activeProject.findings[0])!
  const visibleFindings = useMemo(() => activeProject.findings.filter((finding) => {
    const filterMatch = filter === 'all' || finding.severity === filter
    const q = search.trim().toLowerCase()
    const searchMatch = !q || [finding.title, finding.file, finding.description, finding.severity].some((v) => v.toLowerCase().includes(q))
    return filterMatch && searchMatch
  }), [activeProject, filter, search])

  function notify(message: string, kind: Toast['kind'] = 'success') {
    setToast({ message, kind })
    window.setTimeout(() => setToast(null), 3200)
  }

  function openWorkspace(nextView: View = 'overview') {
    setWorkspace(true)
    setView(nextView)
    setMobileSidebar(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function chooseProject(id: string) {
    setProjectId(id)
    const next = projects.find((p) => p.id === id) ?? projects[0]
    setSelectedFindingId(next.findings[0]?.id ?? '')
    setSelectedFile(Object.keys(next.files)[0] ?? 'README.md')
    setLastRun(null)
    setFilter('all')
    setSearch('')
    setRunCount(0)
  }

  function runAudit() {
    setIsRunning(true)
    const started = new Date()
    window.setTimeout(() => {
      setLastRun(started.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
      setRunCount((n) => n + 1)
      setIsRunning(false)
      notify('Demo audit completed. Results are based on sample fixture data.', 'success')
    }, 650)
  }

  function downloadBlob(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  function reportObject() {
    return {
      product: 'QNX BuildGuard',
      environment: 'SIMULATED DEMO — no QNX toolchain was invoked',
      project: activeProject.name,
      target: activeProject.target,
      sdp: activeProject.sdp,
      buildSystem: activeProject.buildSystem,
      compiler: activeProject.compiler,
      generatedAt: new Date().toISOString(),
      auditRunsInSession: runCount,
      summary: counts,
      checks: activeProject.checks,
      findings: activeProject.findings,
      limitation: 'These findings are generated from a built-in example fixture. They do not represent analysis of a real filesystem, QNX compiler, QEMU target, or hardware device.',
    }
  }

  function exportJson() {
    downloadBlob(`${activeProject.id}-buildguard-report.json`, JSON.stringify(reportObject(), null, 2), 'application/json;charset=utf-8')
    notify('JSON report downloaded.')
  }

  function reportMarkdown() {
    const report = reportObject()
    return `# QNX BuildGuard — Diagnostic Report\n\n> DEMO REPORT — simulated fixture results. No QNX compiler was invoked.\n\n- **Project:** ${report.project}\n- **Target:** ${report.target}\n- **SDK metadata:** ${report.sdp}\n- **Build system:** ${report.buildSystem}\n- **Compiler:** ${report.compiler}\n- **Generated:** ${new Date(report.generatedAt).toLocaleString()}\n\n## Summary\n\n- Errors: ${counts.errors}\n- Warnings: ${counts.warnings}\n- Checks passed: ${activeProject.checks.filter((c) => c.status === 'passed').length}\n\n## Findings\n\n${activeProject.findings.map((f) => `### ${f.severity.toUpperCase()}: ${f.title}\n\n- **File:** ${f.file}${f.line ? `:${f.line}` : ''}\n- **Description:** ${f.description}\n- **Why it matters:** ${f.why}\n- **Suggested next step:** ${f.fix}\n- **Evidence:** ${f.evidence}\n`).join('\n')}\n\n## Verification limitations\n\n${report.limitation}\n`
  }

  function downloadReport() {
    downloadBlob(`${activeProject.id}-buildguard-report.md`, reportMarkdown(), 'text/markdown;charset=utf-8')
    notify('Readable Markdown report downloaded.')
  }

  async function copySummary() {
    const summary = `QNX BuildGuard demo report for ${activeProject.name}: ${counts.errors} errors, ${counts.warnings} warnings, ${counts.passed} passed findings. Fixture-based simulation; no QNX compiler was invoked.`
    try {
      await navigator.clipboard.writeText(summary)
      notify('Report summary copied to clipboard.')
    } catch {
      const textArea = document.createElement('textarea')
      textArea.value = summary
      document.body.appendChild(textArea)
      textArea.select()
      const ok = document.execCommand('copy')
      textArea.remove()
      notify(ok ? 'Report summary copied to clipboard.' : 'Copy was blocked by the browser. Use Export JSON instead.', ok ? 'success' : 'error')
    }
  }

  function changeView(next: View) {
    setView(next)
    setMobileSidebar(false)
    if (next === 'diagnostics' && !activeProject.findings.some((f) => f.id === selectedFindingId)) setSelectedFindingId(activeProject.findings[0]?.id ?? '')
  }

  return (
    <div className="app-shell">
      {!workspace ? (
        <LandingPage onLaunch={() => openWorkspace('overview')} onDemo={() => openWorkspace('diagnostics')} />
      ) : (
        <div className="workspace-shell">
          <div className={`mobile-backdrop ${mobileSidebar ? 'is-visible' : ''}`} onClick={() => setMobileSidebar(false)} />
          <aside className={`sidebar ${mobileSidebar ? 'sidebar-open' : ''}`}>
            <button className="brand-lockup side-brand" onClick={() => { setWorkspace(false); setView('overview') }} aria-label="Return to homepage">
              <span className="brand-mark"><ShieldCheck size={18} strokeWidth={2.3} /></span>
              <span className="brand-copy"><strong>QNX BuildGuard</strong><small>Build & Compatibility Auditor</small></span>
            </button>
            <div className="sidebar-demo-label"><span className="demo-dot" /> DEMO ENVIRONMENT</div>
            <div className="side-section-label">WORKSPACE</div>
            <nav className="side-nav" aria-label="Workspace navigation">
              {navItems.map((item) => {
                const Icon = item.icon
                return <button key={item.id} className={`side-nav-item ${view === item.id ? 'active' : ''}`} onClick={() => changeView(item.id)}><Icon size={17} strokeWidth={1.8} /><span>{item.label}</span>{view === item.id && <ChevronRight className="nav-current" size={14} />}</button>
              })}
            </nav>
            <div className="sidebar-projects">
              <div className="side-section-row"><span className="side-section-label">SAMPLE PROJECTS</span><span className="tiny-counter">03</span></div>
              {projects.map((project) => <button key={project.id} className={`mini-project ${projectId === project.id ? 'current' : ''}`} onClick={() => { chooseProject(project.id); changeView('projects') }}><span className="project-file-icon"><FileCode2 size={15} /></span><span className="mini-project-text"><strong>{project.name}</strong><small>{project.target}</small></span><span className={`mini-state ${project.status === 'Needs attention' ? 'warn' : 'ok'}`} /></button>)}
            </div>
            <div className="sidebar-bottom">
              <div className="sidebar-note"><Info size={15} /><p>All project data is illustrative. No local files or QNX tools are accessed.</p></div>
              <button className="profile-row" onClick={() => changeView('docs')}><span className="profile-avatar">BG</span><span><strong>BuildGuard Demo</strong><small>Local sample workspace</small></span><ChevronDown size={15} /></button>
            </div>
          </aside>
          <main className="workspace-main">
            <header className="workspace-topbar">
              <div className="topbar-leading"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileSidebar(true)}><Menu size={18} /></button><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{navItems.find((n) => n.id === view)?.label ?? 'Overview'}</strong></div></div>
              <div className="topbar-actions"><span className="session-label"><span className="demo-dot" /> Sample session</span><button className="topbar-button" onClick={() => { setWorkspace(false); setView('overview') }}><ArrowLeft size={15} /> Exit demo</button></div>
            </header>
            <div className="workspace-content">
              {view === 'overview' && <OverviewView activeProject={activeProject} counts={counts} lastRun={lastRun} onNavigate={changeView} onRun={runAudit} onProject={chooseProject} isRunning={isRunning} />}
              {view === 'projects' && <ProjectsView activeProject={activeProject} onProject={chooseProject} onNavigate={changeView} />}
              {view === 'audit' && <AuditView activeProject={activeProject} lastRun={lastRun} onRun={runAudit} isRunning={isRunning} onNavigate={changeView} />}
              {view === 'diagnostics' && <DiagnosticsView activeProject={activeProject} counts={counts} selectedFinding={selectedFinding} selectedFindingId={selectedFindingId} setSelectedFindingId={setSelectedFindingId} selectedFile={selectedFile} setSelectedFile={setSelectedFile} filter={filter} setFilter={setFilter} search={search} setSearch={setSearch} visibleFindings={visibleFindings} lastRun={lastRun} onRun={runAudit} isRunning={isRunning} />}
              {view === 'reports' && <ReportsView activeProject={activeProject} counts={counts} lastRun={lastRun} onExportJson={exportJson} onDownload={downloadReport} onCopy={copySummary} onRun={runAudit} isRunning={isRunning} />}
              {view === 'docs' && <DocsView onNavigate={changeView} />}
              <footer className="workspace-footer"><span>QNX BuildGuard <span className="footer-separator">/</span> Prototype preview</span><span>Built to make QNX configuration work more explainable.</span></footer>
            </div>
          </main>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.kind}`} role="status"><span className="toast-icon">{toast.kind === 'success' ? <CheckCircle2 size={17} /> : toast.kind === 'error' ? <CircleAlert size={17} /> : <Info size={17} />}</span>{toast.message}<button aria-label="Dismiss message" onClick={() => setToast(null)}><X size={14} /></button></div>}
    </div>
  )
}

function Brand({ inverse = false }: { inverse?: boolean }) {
  return <span className={`brand-lockup ${inverse ? 'brand-inverse' : ''}`}><span className="brand-mark"><ShieldCheck size={19} strokeWidth={2.3} /></span><span className="brand-copy"><strong>QNX BuildGuard</strong><small>Build & Compatibility Auditor</small></span></span>
}

function LandingPage({ onLaunch, onDemo }: { onLaunch: () => void; onDemo: () => void }) {
  return <div className="landing-page">
    <header className="landing-nav"><a href="#top" className="nav-brand" aria-label="QNX BuildGuard home"><Brand /></a><nav className="landing-links"><a href="#capabilities">Capabilities</a><a href="#workflow">Workflow</a><a href="#about-demo">About the demo</a></nav><div className="landing-nav-actions"><button className="nav-text-button" onClick={onDemo}>View diagnostics <ArrowUpRight size={15} /></button><button className="button button-primary button-small" onClick={onLaunch}>Launch demo <ArrowRight size={15} /></button></div></header>
    <main id="top">
      <section className="hero-section page-wrap">
        <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> QNX 8.0 DEVELOPMENT TOOLING</div><h1>Find the fault<br /><em>before the build fails.</em></h1><p className="hero-description">Inspect project configurations, understand compiler diagnostics, and turn build issues into clear next steps — in one focused developer workflow.</p><div className="hero-actions"><button className="button button-primary button-large" onClick={onLaunch}>Explore live demo <ArrowRight size={17} /></button><button className="button button-quiet button-large" onClick={onDemo}><Play size={15} /> View sample report</button></div><div className="hero-proof"><span><Check size={14} /> Configuration inspection</span><span><Check size={14} /> Actionable diagnostics</span><span><Check size={14} /> Exportable reports</span></div></div>
        <HeroPreview onOpen={onLaunch} />
        <div className="hero-bottom-note"><span className="note-dot" /> Prototype interface · Sample results are clearly identified</div>
      </section>
      <section className="trust-strip"><div className="page-wrap trust-inner"><span className="trust-intro">BUILT AROUND A DEVELOPER'S WORKFLOW</span><span><ScanSearch size={16} /> Inspect</span><span><Terminal size={16} /> Diagnose</span><span><ClipboardCheck size={16} /> Resolve</span><span><FileText size={16} /> Report</span></div></section>
      <section className="capabilities-section page-wrap" id="capabilities"><div className="section-heading"><div><div className="eyebrow">CAPABILITIES</div><h2>Less guesswork.<br /><em>More useful signals.</em></h2></div><p>BuildGuard organizes the checks and context developers need when a configuration is not behaving as expected.</p></div><div className="capability-grid"><Capability number="01" icon={<Settings2 size={20} />} title="Configuration inspection" description="Review the presence and consistency of important build files, target settings, compiler paths, and environment assumptions." /><Capability number="02" icon={<Bug size={20} />} title="Diagnostic context" description="Group issues by severity, connect findings to a file and line, and explain why a mismatch may matter." /><Capability number="03" icon={<FileJson size={20} />} title="Reproducible reports" description="Export structured findings for debugging sessions, handoffs, issue trackers, and project documentation." /></div></section>
      <section className="workflow-section" id="workflow"><div className="page-wrap workflow-inner"><div className="workflow-intro"><div className="eyebrow">A CLEARER WORKFLOW</div><h2>From first check<br />to useful next step.</h2><p>Keep the debugging process deliberate: inspect the supplied configuration, understand the evidence, then record what to investigate next.</p><button className="button button-primary" onClick={onLaunch}>Open the workspace <ArrowRight size={16} /></button></div><div className="workflow-steps"><WorkflowStep number="01" title="Select a project" text="Start from one of the included sample projects and review its environment metadata." /><WorkflowStep number="02" title="Run the audit" text="See configuration checks and fixture-based diagnostics update together." /><WorkflowStep number="03" title="Inspect a finding" text="Read the context, evidence, risk, and suggested next step for each issue." /><WorkflowStep number="04" title="Export the report" text="Download a readable summary or structured JSON of the current sample results." /></div></div></section>
      <section className="demo-disclosure page-wrap" id="about-demo"><div className="disclosure-icon"><Info size={21} /></div><div><h3>Transparent by design</h3><p>This website is an interactive demonstration using built-in sample fixtures. It does not access your computer, detect a QNX installation, run a compiler, or validate a hardware or QEMU target. Real toolchain integration must be implemented and tested separately.</p></div><button className="text-link" onClick={onDemo}>Inspect sample results <ArrowRight size={15} /></button></section>
    </main>
    <footer className="landing-footer page-wrap"><Brand /><p>Built for clearer QNX build workflows.</p><span>Interactive prototype · Not a verified compiler integration</span></footer>
  </div>
}

function HeroPreview({ onOpen }: { onOpen: () => void }) {
  return <div className="hero-preview-wrap"><div className="preview-shadow-label"><span className="preview-mark"><Activity size={15} /></span> WORKSPACE PREVIEW <span className="preview-live"><i /> DEMO DATA</span></div><div className="hero-preview"><div className="preview-top"><div className="preview-project-title"><span className="mini-app-icon"><Code2 size={15} /></span><div><strong>robotics-control-service</strong><small>QNX SDP 8.0 · sample configuration</small></div></div><button className="preview-ellipsis" aria-label="More options"><span /><span /><span /></button></div><div className="preview-metrics"><PreviewMetric label="Errors" value="01" kind="error" /><PreviewMetric label="Warnings" value="02" kind="warning" /><PreviewMetric label="Checks passed" value="03" kind="pass" /></div><div className="preview-divider" /><div className="preview-issues-title"><span>DIAGNOSTIC FINDINGS</span><span className="sample-chip">SAMPLE</span></div><PreviewFinding severity="error" title="Compiler path appears unresolved" subtitle="qnx-toolchain.cmake · line 8" /><PreviewFinding severity="warning" title="Target architecture settings disagree" subtitle="config/build.conf · lines 3–4" /><PreviewFinding severity="pass" title="QNX-specific include detected" subtitle="src/main.c · line 2" /><button className="preview-open" onClick={onOpen}>Open diagnostic workspace <ArrowRight size={14} /></button></div><div className="floating-note"><span className="floating-note-icon"><CheckCircle2 size={16} /></span><div><strong>Evidence, not guesswork</strong><small>Every sample finding includes context</small></div></div></div>
}
function PreviewMetric({ label, value, kind }: { label: string; value: string; kind: string }) { return <div className={`preview-metric ${kind}`}><span>{label}</span><strong>{value}</strong></div> }
function PreviewFinding({ severity, title, subtitle }: { severity: Severity; title: string; subtitle: string }) { const Icon = severityMeta[severity].icon; return <div className="preview-finding"><span className={`severity-icon ${severity}`}><Icon size={14} /></span><div><strong>{title}</strong><small>{subtitle}</small></div><ChevronRight size={14} className="preview-finding-arrow" /></div> }
function Capability({ number, icon, title, description }: { number: string; icon: React.ReactNode; title: string; description: string }) { return <article className="capability-card"><div className="capability-card-top"><span className="capability-icon">{icon}</span><span className="capability-number">{number}</span></div><h3>{title}</h3><p>{description}</p><div className="capability-rule" /></article> }
function WorkflowStep({ number, title, text }: { number: string; title: string; text: string }) { return <div className="workflow-step"><span className="workflow-step-number">{number}</span><div><h3>{title}</h3><p>{text}</p></div><ChevronRight size={17} className="workflow-chevron" /></div> }

function PageTitle({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description: string; actions?: React.ReactNode }) { return <div className="page-title-row"><div><div className="eyebrow">{eyebrow}</div><h1 className="workspace-title">{title}</h1><p className="workspace-subtitle">{description}</p></div>{actions && <div className="page-title-actions">{actions}</div>}</div> }
function DemoBanner() { return <div className="demo-banner"><Info size={16} /><div><strong>Sample environment</strong><span>Results below come from local fixtures. This demo has not invoked a QNX compiler or inspected a real target.</span></div><span className="banner-label">SIMULATED</span></div> }
function Button({ children, onClick, variant = 'secondary', disabled, className = '' }: { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'quiet'; disabled?: boolean; className?: string }) { return <button className={`button button-${variant} ${className}`} onClick={onClick} disabled={disabled}>{children}</button> }
function StatCard({ label, value, helper, icon, tone = 'default' }: { label: string; value: string | number; helper: string; icon: React.ReactNode; tone?: string }) { return <div className={`stat-card ${tone}`}><div className="stat-card-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong className="stat-value">{value}</strong><span className="stat-helper">{helper}</span></div> }
function ProjectSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) { return <label className="project-select-label"><span>ACTIVE PROJECT</span><span className="project-select-wrap"><Folder size={15} /><select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Select sample project">{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select><ChevronDown size={14} /></span></label> }

function OverviewView({ activeProject, counts, lastRun, onNavigate, onRun, onProject, isRunning }: { activeProject: DemoProject; counts: ReturnType<typeof getCounts>; lastRun: string | null; onNavigate: (view: View) => void; onRun: () => void; onProject: (id: string) => void; isRunning: boolean }) {
  return <><PageTitle eyebrow="WORKSPACE OVERVIEW" title="Development workspace" description="A focused view of project configuration and diagnostic findings." actions={<><ProjectSelect value={activeProject.id} onChange={onProject} /><Button variant="primary" onClick={onRun} disabled={isRunning}>{isRunning ? <RefreshCw size={15} className="spin" /> : <Play size={15} />}{isRunning ? 'Running audit…' : 'Run demo audit'}</Button></>} /><DemoBanner /><div className="stats-grid"><StatCard label="Configuration checks" value={activeProject.checks.length} helper={`${activeProject.checks.filter((c) => c.status === 'passed').length} passed in sample`} icon={<ClipboardCheck size={18} />} /><StatCard label="Errors detected" value={counts.errors} helper="Fixture-based findings" icon={<CircleAlert size={18} />} tone="error" /><StatCard label="Warnings" value={counts.warnings} helper="Need further review" icon={<TriangleAlert size={18} />} tone="warning" /><StatCard label="Passed findings" value={counts.passed} helper="Not a real build result" icon={<CircleCheck size={18} />} tone="success" /></div><div className="overview-grid"><section className="panel project-overview-panel"><div className="panel-heading"><div><div className="panel-kicker">CURRENT PROJECT</div><h2>{activeProject.name}</h2><p>{activeProject.description}</p></div><span className={`status-pill ${activeProject.status === 'Needs attention' ? 'status-warning' : 'status-success'}`}><i />{activeProject.status}</span></div><div className="project-specs"><Spec label="QNX version" value={activeProject.sdp} /><Spec label="Target" value={activeProject.target} /><Spec label="Build system" value={activeProject.buildSystem} /><Spec label="Compiler" value={activeProject.compiler} /></div><div className="panel-divider" /><div className="panel-footer-line"><span><GitBranch size={14} /> Sample project fixture</span><button className="text-link" onClick={() => onNavigate('projects')}>Inspect project <ArrowRight size={14} /></button></div></section><section className="panel recent-findings-panel"><div className="panel-title-row"><div><div className="panel-kicker">PRIORITY REVIEW</div><h2>Recent findings</h2></div><button className="text-link" onClick={() => onNavigate('diagnostics')}>View all <ArrowRight size={14} /></button></div><div className="recent-finding-list">{activeProject.findings.slice(0, 3).map((finding) => <button className="recent-finding" key={finding.id} onClick={() => onNavigate('diagnostics')}><span className={`severity-icon ${finding.severity}`}>{finding.severity === 'error' ? <CircleAlert size={15} /> : finding.severity === 'warning' ? <TriangleAlert size={15} /> : <CircleCheck size={15} />}</span><span className="recent-finding-content"><strong>{finding.title}</strong><small>{finding.file}{finding.line ? ` · line ${finding.line}` : ''}</small></span><ChevronRight size={15} /></button>)}</div></section></div><section className="panel project-list-panel"><div className="panel-title-row"><div><div className="panel-kicker">EXAMPLE FIXTURES</div><h2>Sample projects</h2></div><button className="text-link" onClick={() => onNavigate('projects')}>Browse projects <ArrowRight size={14} /></button></div><div className="sample-project-grid">{projects.map((project) => { const c = getCounts(project.findings); return <button key={project.id} className={`sample-project-card ${project.id === activeProject.id ? 'selected' : ''}`} onClick={() => onProject(project.id)}><span className="sample-project-icon"><Code2 size={18} /></span><span className="sample-project-card-title">{project.name}</span><span className="sample-project-card-subtitle">{project.target}</span><span className="sample-project-bottom"><span>{c.errors} errors · {c.warnings} warnings</span><ArrowUpRight size={14} /></span></button>})}</div></section><section className="callout-row"><div className="callout-icon"><Zap size={19} /></div><div><strong>Start with the evidence</strong><p>Open a diagnostic to review its supporting fixture, context, and suggested next step.</p></div><Button onClick={() => onNavigate('diagnostics')}>Explore diagnostics <ArrowRight size={15} /></Button></section><div className="last-run-line"><span><Activity size={14} /> Session status</span><span>{lastRun ? `Last demo audit: ${lastRun}` : 'No audit run in this session yet'}</span></div></>
}
function Spec({ label, value }: { label: string; value: string }) { return <div className="spec-cell"><span>{label}</span><strong>{value}</strong></div> }

function ProjectsView({ activeProject, onProject, onNavigate }: { activeProject: DemoProject; onProject: (id: string) => void; onNavigate: (view: View) => void }) {
  return <><PageTitle eyebrow="PROJECT LIBRARY" title="Sample projects" description="Choose a built-in fixture to explore a different configuration and diagnostic scenario." actions={<span className="total-projects"><Boxes size={16} /> 3 sample projects</span>} /><DemoBanner /><div className="project-cards-list">{projects.map((project, index) => { const c = getCounts(project.findings); const isActive = project.id === activeProject.id; return <article key={project.id} className={`project-library-card ${isActive ? 'active-project-card' : ''}`}><div className="project-card-main"><span className="project-large-icon"><Code2 size={20} /></span><div className="project-card-text"><div className="project-card-titleline"><h2>{project.name}</h2>{isActive && <span className="current-label">CURRENT</span>}</div><p>{project.description}</p><div className="project-card-meta"><span><Cpu size={14} /> {project.target}</span><span><Settings2 size={14} /> {project.buildSystem}</span><span><FileText size={14} /> {Object.keys(project.files).length} sample files</span></div></div></div><div className="project-card-stats"><span className="mini-stat error-text"><CircleAlert size={14} /> {c.errors} errors</span><span className="mini-stat warning-text"><TriangleAlert size={14} /> {c.warnings} warnings</span><span className="mini-stat pass-text"><CircleCheck size={14} /> {project.checks.filter((x) => x.status === 'passed').length} checks pass</span></div><div className="project-card-actions"><span className={`status-pill ${project.status === 'Needs attention' ? 'status-warning' : 'status-success'}`}><i />{project.status}</span><Button variant={isActive ? 'primary' : 'secondary'} onClick={() => { onProject(project.id); onNavigate('diagnostics') }}>{isActive ? 'Open diagnostics' : 'Inspect project'} <ArrowRight size={15} /></Button></div><div className="project-number">0{index + 1}</div></article>})}</div><div className="note-panel"><Info size={17} /><p>These projects and file contents are demonstration fixtures created for the website. They are not cloned repositories and do not represent real developer workspace scans.</p></div></>
}

function AuditView({ activeProject, lastRun, onRun, isRunning, onNavigate }: { activeProject: DemoProject; lastRun: string | null; onRun: () => void; isRunning: boolean; onNavigate: (view: View) => void }) {
  const passed = activeProject.checks.filter((c) => c.status === 'passed').length
  const warnings = activeProject.checks.filter((c) => c.status === 'warning').length
  const failed = activeProject.checks.filter((c) => c.status === 'failed').length
  return <><PageTitle eyebrow="CONFIGURATION AUDIT" title="Configuration audit" description="Review deterministic checks against the selected sample project's fixture data." actions={<Button variant="primary" onClick={onRun} disabled={isRunning}>{isRunning ? <RefreshCw size={15} className="spin" /> : <Play size={15} />}{isRunning ? 'Running…' : 'Run demo audit'}</Button>} /><DemoBanner /><div className="audit-summary panel"><div className="audit-summary-copy"><span className="panel-kicker">AUDIT SUMMARY</span><h2>{failed ? 'Configuration needs attention' : warnings ? 'Configuration needs review' : 'Sample checks passed'}</h2><p>{failed ? `${failed} failed check${failed !== 1 ? 's' : ''} and ${warnings} warning${warnings !== 1 ? 's' : ''} in the sample fixture.` : warnings ? `${warnings} warning${warnings !== 1 ? 's' : ''} remain in the sample fixture.` : 'No issues were identified by the checks represented in this fixture.'}</p><span className="audit-last-run"><Activity size={14} /> {lastRun ? `Last run in this session at ${lastRun}` : 'Not run in this session · fixture preview shown'}</span></div><div className="audit-ring-wrap"><div className="audit-ring" style={{ '--ring-pass': `${Math.round((passed / Math.max(activeProject.checks.length, 1)) * 100)}%` } as CSSProperties}><strong>{Math.round((passed / Math.max(activeProject.checks.length, 1)) * 100)}%</strong><span>checks passed</span></div></div><div className="audit-summary-counts"><div><span className="dot dot-pass" /> Passed<strong>{passed}</strong></div><div><span className="dot dot-warning" /> Warnings<strong>{warnings}</strong></div><div><span className="dot dot-error" /> Failed<strong>{failed}</strong></div></div></div><div className="audit-section-heading"><div><h2>Check results</h2><p>Open a check to review its evidence and recommended follow-up.</p></div><span className="checks-count">{activeProject.checks.length} checks</span></div><div className="check-results-list">{activeProject.checks.map((check) => <AuditCheckRow key={check.id} check={check} />)}</div><section className="panel audit-next-step"><div className="next-step-icon"><Bug size={20} /></div><div><h3>Continue to diagnostic details</h3><p>Review the underlying sample finding, source excerpt, rationale, and suggested correction.</p></div><Button onClick={() => onNavigate('diagnostics')}>View diagnostics <ArrowRight size={15} /></Button></section></>
}
function AuditCheckRow({ check }: { check: AuditCheck }) { const [open, setOpen] = useState(false); const status = check.status === 'passed' ? 'pass' : check.status === 'warning' ? 'warning' : 'error'; const Icon = severityMeta[status].icon; return <article className={`audit-check-row ${open ? 'expanded' : ''}`}><button className="audit-check-main" onClick={() => setOpen((x) => !x)} aria-expanded={open}><span className={`severity-icon ${status}`}><Icon size={16} /></span><span className="check-main-copy"><strong>{check.label}</strong><small>{check.detail}</small></span><span className={`check-status-text ${status}`}>{check.status === 'passed' ? 'Passed' : check.status === 'warning' ? 'Warning' : 'Failed'}</span><ChevronDown className={`check-chevron ${open ? 'rotated' : ''}`} size={16} /></button>{open && <div className="audit-check-details"><span>Evidence</span><code>{check.evidence}</code><p>{check.status === 'passed' ? 'This is a fixture-level check only. A real analysis must verify the same condition against the actual project and installed toolchain.' : 'Review this sample evidence, then validate the condition in the actual QNX project before applying a change.'}</p></div>}</article> }

function DiagnosticsView({ activeProject, counts, selectedFinding, selectedFindingId, setSelectedFindingId, selectedFile, setSelectedFile, filter, setFilter, search, setSearch, visibleFindings, lastRun, onRun, isRunning }: { activeProject: DemoProject; counts: ReturnType<typeof getCounts>; selectedFinding: Finding; selectedFindingId: string; setSelectedFindingId: (id: string) => void; selectedFile: string; setSelectedFile: (file: string) => void; filter: 'all' | 'error' | 'warning' | 'pass'; setFilter: (f: 'all' | 'error' | 'warning' | 'pass') => void; search: string; setSearch: (q: string) => void; visibleFindings: Finding[]; lastRun: string | null; onRun: () => void; isRunning: boolean }) {
  const fileContent = activeProject.files[selectedFile] ?? activeProject.files['README.md'] ?? ''
  const codeLines = fileContent.split('\n')
  return <><PageTitle eyebrow="BUILD DIAGNOSTICS" title="Diagnostic findings" description="Triage sample build and configuration issues with source context and suggested next steps." actions={<Button variant="primary" onClick={onRun} disabled={isRunning}>{isRunning ? <RefreshCw size={15} className="spin" /> : <RefreshCw size={15} />}{isRunning ? 'Running…' : 'Run demo audit'}</Button>} /><DemoBanner /><div className="diagnostics-toolbar"><div className="diagnostic-quick-stats"><span className="quick-stat error-text"><CircleAlert size={14} /> {counts.errors} errors</span><span className="quick-stat warning-text"><TriangleAlert size={14} /> {counts.warnings} warnings</span><span className="quick-stat pass-text"><CircleCheck size={14} /> {counts.passed} passed</span></div><div className="diagnostics-last-run">{lastRun ? `Demo audit · ${lastRun}` : 'Fixture results'}</div></div><div className="diagnostics-layout"><section className="diagnostic-list-panel"><div className="diagnostic-list-header"><div><span className="panel-kicker">FINDINGS</span><h2>All diagnostics <span>{visibleFindings.length}</span></h2></div><button className="icon-button bordered-icon" title="Filters" onClick={() => setFilter(filter === 'all' ? 'error' : 'all')}><Filter size={16} /></button></div><div className="diagnostics-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search findings…" aria-label="Search diagnostic findings" />{search && <button onClick={() => setSearch('')} aria-label="Clear search"><X size={14} /></button>}</div><div className="filter-tabs" role="group" aria-label="Filter findings">{(['all', 'error', 'warning', 'pass'] as const).map((item) => <button key={item} className={filter === item ? 'selected' : ''} onClick={() => setFilter(item)}>{item === 'all' ? 'All' : item === 'pass' ? 'Passed' : item[0].toUpperCase() + item.slice(1)}<span>{item === 'all' ? activeProject.findings.length : activeProject.findings.filter((f) => f.severity === item).length}</span></button>)}</div><div className="diagnostic-items">{visibleFindings.length ? visibleFindings.map((finding) => <button key={finding.id} className={`diagnostic-item ${selectedFindingId === finding.id ? 'selected' : ''}`} onClick={() => { setSelectedFindingId(finding.id); setSelectedFile(finding.file) }}><span className={`severity-icon ${finding.severity}`}>{finding.severity === 'error' ? <CircleAlert size={15} /> : finding.severity === 'warning' ? <TriangleAlert size={15} /> : finding.severity === 'pass' ? <CircleCheck size={15} /> : <Info size={15} />}</span><span className="diagnostic-item-copy"><strong>{finding.title}</strong><small>{finding.file}{finding.line ? `:${finding.line}` : ''}</small><span className={`severity-label ${finding.severity}`}>{severityMeta[finding.severity].label}</span></span><ChevronRight size={15} className="diagnostic-item-chevron" /></button>) : <div className="empty-findings"><Search size={21} /><strong>No findings match</strong><span>Try another search term or filter.</span></div>}</div><div className="diagnostic-list-foot"><span>{activeProject.findings.length} total sample findings</span><span>Fixture data</span></div></section><section className="diagnostic-detail-panel"><div className="detail-topline"><span className="panel-kicker">FINDING DETAIL</span><span className="simulated-label"><span className="demo-dot" /> SIMULATED</span></div>{selectedFinding ? <><div className="detail-title-row"><span className={`severity-icon large ${selectedFinding.severity}`}>{selectedFinding.severity === 'error' ? <CircleAlert size={20} /> : selectedFinding.severity === 'warning' ? <TriangleAlert size={20} /> : <CircleCheck size={20} />}</span><div><h2>{selectedFinding.title}</h2><span className="file-location"><FileCode2 size={14} /> {selectedFinding.file}{selectedFinding.line ? `:${selectedFinding.line}` : ''}</span></div></div><div className="detail-description"><p>{selectedFinding.description}</p></div><div className="detail-code-block"><div className="code-block-toolbar"><span><Code2 size={14} /> {selectedFinding.file}</span><span>Sample excerpt</span></div><div className="code-line"><span className="line-number">{selectedFinding.line ?? 1}</span><code>{selectedFinding.code}</code></div></div><div className="detail-section"><h3><Info size={15} /> Why this matters</h3><p>{selectedFinding.why}</p></div><div className="detail-section recommendation"><h3><Sparkles size={15} /> Suggested next step</h3><p>{selectedFinding.fix}</p></div><div className="detail-section evidence-section"><h3><ShieldCheck size={15} /> Evidence and verification</h3><p>{selectedFinding.evidence}</p><div className="evidence-disclaimer"><Info size={14} /><span>This evidence belongs to a built-in fixture. It is not a compiler diagnostic or verification from an actual QNX environment.</span></div></div><div className="detail-bottom-actions"><button className="button button-secondary" onClick={() => setSelectedFile(selectedFinding.file)}><FileText size={15} /> Open file in explorer</button><span className="detail-id">ID: {selectedFinding.id}</span></div></> : <div className="empty-detail">Select a finding to inspect its details.</div>}</section></div><section className="source-explorer panel"><div className="source-explorer-heading"><div><span className="panel-kicker">PROJECT CONTEXT</span><h2>Sample file explorer</h2></div><span className="sample-chip">LOCAL FIXTURES</span></div><div className="source-explorer-layout"><div className="source-file-list"><div className="file-list-heading"><Folder size={14} /> {activeProject.name}</div>{Object.keys(activeProject.files).map((file) => <button key={file} className={selectedFile === file ? 'selected' : ''} onClick={() => setSelectedFile(file)}><FileCode2 size={14} /><span>{file}</span>{selectedFinding?.file === file && <span className="file-has-finding" title="Selected finding references this file" />}</button>)}</div><div className="source-code-panel"><div className="source-code-toolbar"><span><FileCode2 size={14} /> {selectedFile}</span><span>Illustrative content</span></div><div className="source-code-lines">{codeLines.map((line, index) => <div className={`source-code-line ${selectedFinding?.file === selectedFile && selectedFinding.line === index + 1 ? 'highlighted' : ''}`} key={`${index}-${line}`}><span className="source-line-number">{index + 1}</span><code>{line || ' '}</code></div>)}</div></div></div></section></>
}

function ReportsView({ activeProject, counts, lastRun, onExportJson, onDownload, onCopy, onRun, isRunning }: { activeProject: DemoProject; counts: ReturnType<typeof getCounts>; lastRun: string | null; onExportJson: () => void; onDownload: () => void; onCopy: () => void; onRun: () => void; isRunning: boolean }) {
  return <><PageTitle eyebrow="REPORTS & EXPORTS" title="Diagnostic reports" description="Package the current sample findings into a shareable report or structured JSON." actions={<Button variant="primary" onClick={onExportJson}><Download size={15} /> Export JSON</Button>} /><DemoBanner /><div className="report-overview-grid"><div className="panel report-main-card"><div className="report-paper-top"><div className="report-brand-line"><span className="brand-mark"><ShieldCheck size={18} /></span><span>QNX BuildGuard</span><span className="report-draft-label">DEMO REPORT</span></div><span className="report-document-icon"><FileText size={23} /></span></div><div className="report-paper-content"><div className="eyebrow">CONFIGURATION REVIEW</div><h2>{activeProject.name}</h2><p>Sample analysis report generated from the current demo fixture.</p><div className="report-meta-grid"><Spec label="SDK metadata" value={activeProject.sdp} /><Spec label="Target" value={activeProject.target} /><Spec label="Build system" value={activeProject.buildSystem} /><Spec label="Last audit" value={lastRun ?? 'Fixture preview'} /></div><div className="report-count-row"><ReportCount tone="error" label="Errors" value={counts.errors} /><ReportCount tone="warning" label="Warnings" value={counts.warnings} /><ReportCount tone="pass" label="Passed" value={counts.passed} /></div><h3>Included in this report</h3><ul className="report-includes"><li><CheckCircle2 size={15} /> Project configuration summary</li><li><CheckCircle2 size={15} /> {activeProject.checks.length} configuration check results</li><li><CheckCircle2 size={15} /> {activeProject.findings.length} diagnostic finding records</li><li><CheckCircle2 size={15} /> Recommended follow-up steps</li></ul></div><div className="report-paper-bottom"><span><ShieldCheck size={14} /> Verification limitation included</span><span>Preview</span></div></div><aside className="report-actions-column"><div className="panel report-action-panel"><div className="action-panel-icon"><FileJson size={19} /></div><h3>Export structured data</h3><p>Download the active fixture's checks, findings, and limitation metadata as JSON.</p><Button variant="secondary" onClick={onExportJson} className="full-width"><ArrowDownToLine size={15} /> Download JSON</Button></div><div className="panel report-action-panel"><div className="action-panel-icon"><FileText size={19} /></div><h3>Readable report</h3><p>Export a Markdown document suitable for a repository, issue, or development handoff.</p><Button variant="secondary" onClick={onDownload} className="full-width"><Download size={15} /> Download Markdown</Button></div><div className="panel report-action-panel"><div className="action-panel-icon"><Copy size={19} /></div><h3>Quick summary</h3><p>Copy the current project's finding counts with a clear simulated-data disclaimer.</p><Button variant="secondary" onClick={onCopy} className="full-width"><Copy size={15} /> Copy summary</Button></div><button className="rerun-link" onClick={onRun} disabled={isRunning}><RefreshCw size={14} className={isRunning ? 'spin' : ''} /> {isRunning ? 'Running demo audit…' : 'Rerun demo audit'}</button></aside></div><div className="note-panel report-note"><Info size={17} /><p>Reports preserve their simulated status and explain what remains unverified. They are generated locally in your browser; nothing is uploaded to a server.</p></div></>
}
function ReportCount({ tone, label, value }: { tone: string; label: string; value: number }) { return <div className={`report-count ${tone}`}><span>{label}</span><strong>{value.toString().padStart(2, '0')}</strong></div> }

function DocsView({ onNavigate }: { onNavigate: (view: View) => void }) {
  const [openFaq, setOpenFaq] = useState('real')
  const faqs = [
    { id: 'real', q: 'Does this website run the QNX compiler?', a: 'No. This version runs a deterministic audit against built-in sample fixtures. It does not inspect your filesystem, access QNX SDP, invoke qcc, launch QEMU, or connect to physical hardware.' },
    { id: 'data', q: 'Are these real build findings?', a: 'No. They are illustrative findings designed to demonstrate how diagnostics could be presented. A real integration must capture actual tool output and clearly retain provenance for each result.' },
    { id: 'integration', q: 'What would a real integration require?', a: 'A separate host-side implementation would need controlled access to project files, validated QNX SDP/toolchain paths, safe invocation of build commands, structured parsing of output, and tests on a supported environment. UI changes alone do not provide that integration.' },
    { id: 'export', q: 'Where do exported reports go?', a: 'Exports are generated in your browser and downloaded to your default downloads folder. The demo does not send reports to a remote service.' },
  ]
  return <><PageTitle eyebrow="DOCUMENTATION" title="Understand the demo" description="A short guide to the current capabilities, fixture-based results, and requirements for real toolchain integration." /><DemoBanner /><div className="docs-intro panel"><div className="docs-intro-icon"><BookOpen size={22} /></div><div><h2>Designed for more explainable build workflows</h2><p>QNX BuildGuard is a prototype interface for reviewing configuration checks and developer-facing diagnostics. It demonstrates a workflow, not a completed QNX build engine.</p></div></div><div className="docs-content-grid"><section className="panel docs-section-card"><span className="panel-kicker">CURRENT DEMO</span><h2>What works today</h2><ul className="docs-check-list"><li><CheckCircle2 size={16} /> Three selectable sample project fixtures</li><li><CheckCircle2 size={16} /> Deterministic configuration audit results</li><li><CheckCircle2 size={16} /> Searchable, filterable diagnostic findings</li><li><CheckCircle2 size={16} /> Source/configuration sample viewer</li><li><CheckCircle2 size={16} /> JSON and Markdown report exports</li><li><CheckCircle2 size={16} /> Client-side copy-summary action</li></ul></section><section className="panel docs-section-card"><span className="panel-kicker">NOT YET IMPLEMENTED</span><h2>What remains to verify</h2><ul className="docs-risk-list"><li><CircleAlert size={16} /> Real local filesystem inspection</li><li><CircleAlert size={16} /> QNX SDP discovery and version validation</li><li><CircleAlert size={16} /> Real compiler invocation and output capture</li><li><CircleAlert size={16} /> QEMU or hardware execution checks</li><li><CircleAlert size={16} /> Integration tests against a supported QNX environment</li></ul></section></div><section className="panel docs-faq-panel"><div className="panel-kicker">FREQUENTLY ASKED QUESTIONS</div><h2>Know what you can trust.</h2>{faqs.map((faq) => <div key={faq.id} className={`faq-row ${openFaq === faq.id ? 'open' : ''}`}><button onClick={() => setOpenFaq(openFaq === faq.id ? '' : faq.id)} aria-expanded={openFaq === faq.id}><span>{faq.q}</span><ChevronDown size={17} /></button>{openFaq === faq.id && <p>{faq.a}</p>}</div>)}</section><section className="callout-row docs-callout"><div className="callout-icon"><Terminal size={19} /></div><div><strong>Ready to inspect the sample findings?</strong><p>Open the diagnostics workspace to explore source excerpts, evidence, and next-step guidance.</p></div><Button onClick={() => onNavigate('diagnostics')}>Open diagnostics <ArrowRight size={15} /></Button></section></>
}

export default App
