import { useState, useMemo } from 'react'
import './App.css'

// ─── Data mockeada por país ───────────────────────────────────────────────────
const COUNTRY_PROFILES = {
  VE: { name: 'Venezuela', flag: '🇻🇪', avgPremium: 1100, commissionLevel: 65, addonPremium: 0,   agentCount: 312, topEarner: 4800 },
  HN: { name: 'Honduras',  flag: '🇭🇳', avgPremium: 1000, commissionLevel: 60, addonPremium: 0,   agentCount: 89,  topEarner: 3200 },
  MX: { name: 'México',    flag: '🇲🇽', avgPremium: 1600, commissionLevel: 70, addonPremium: 180, agentCount: 201, topEarner: 6100 },
  CO: { name: 'Colombia',  flag: '🇨🇴', avgPremium: 1400, commissionLevel: 65, addonPremium: 150, agentCount: 178, topEarner: 5400 },
  CL: { name: 'Chile',     flag: '🇨🇱', avgPremium: 2100, commissionLevel: 75, addonPremium: 300, agentCount: 94,  topEarner: 7200 },
  AR: { name: 'Argentina', flag: '🇦🇷', avgPremium: 1800, commissionLevel: 70, addonPremium: 220, agentCount: 112, topEarner: 5900 },
  PE: { name: 'Perú',      flag: '🇵🇪', avgPremium: 1300, commissionLevel: 65, addonPremium: 120, agentCount: 143, topEarner: 4700 },
  UY: { name: 'Uruguay',   flag: '🇺🇾', avgPremium: 2000, commissionLevel: 75, addonPremium: 280, agentCount: 47,  topEarner: 6800 },
  BR: { name: 'Brasil',    flag: '🇧🇷', avgPremium: 1700, commissionLevel: 70, addonPremium: 200, agentCount: 156, topEarner: 6300 },
}

// ─── Frecuencias de pago ──────────────────────────────────────────────────────
const FREQUENCIES = [
  { key: 'annual',     label: 'Anual',      periods: 1  },
  { key: 'semiannual', label: 'Semestral',   periods: 2  },
  { key: 'quarterly',  label: 'Trimestral',  periods: 4  },
  { key: 'monthly',    label: 'Mensual',     periods: 12 },
]

const QUICK_INCOMES = [1000, 3000, 5000, 10000]

// ─── Formatters ───────────────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)

// ─── Cálculo central ─────────────────────────────────────────────────────────
function calculate(targetIncome, countryKey, frequencyKey) {
  const p = COUNTRY_PROFILES[countryKey]
  if (!p || !targetIncome) return null

  const freq = FREQUENCIES.find(f => f.key === frequencyKey) || FREQUENCIES[0]

  // Comisión total año 1 por póliza
  const year1PerPolicy   = (p.avgPremium * p.commissionLevel / 100) + (p.addonPremium * 0.15)
  const renewalPerPolicy = p.avgPremium * 0.04

  // Pólizas necesarias a largo plazo (ritmo de venta sostenido para llegar a la meta)
  const policiesPerMonth = targetIncome / year1PerPolicy

  // Ingreso en el mes 1 vendiendo ese ritmo (depende de frecuencia)
  // En frecuencia anual: cobras todo al vender
  // En frecuencia X: cobras 1/periods por cada cuota que cae ese mes
  // Mes 1 solo tiene 1 cuota (la inicial) de las pólizas vendidas ese mes
  const month1Income = policiesPerMonth * year1PerPolicy * (1 / freq.periods)

  // Proyección de ingreso por mes (primeros 12 meses)
  const monthlyProjection = Array.from({ length: 12 }, (_, i) => {
    const m = i + 1
    const collectionsPerPolicy = Math.min(m, freq.periods) // cuotas acumuladas de pólizas activas
    return policiesPerMonth * year1PerPolicy * (collectionsPerPolicy / freq.periods)
  })

  // Mes en que alcanzás la meta — derivado directamente de la proyección (fuente única de verdad)
  const goalMonthIndex = monthlyProjection.findIndex(val => val >= targetIncome)
  const monthsToGoal = goalMonthIndex === -1 ? null : goalMonthIndex + 1

  const bookValue12m = policiesPerMonth * 12 * renewalPerPolicy

  return {
    year1PerPolicy,
    renewalPerPolicy,
    policiesPerMonth,
    month1Income,
    monthsToGoal,
    goalMonthIndex,
    monthlyProjection,
    bookValue12m,
    profile: p,
    frequency: freq,
  }
}

// País hardcodeado para demo (en producción vendría del perfil del agente en Adminseg)
const DEMO_COUNTRY = 'CO'

// ─── Componente: selector de meta de ingreso ──────────────────────────────────
function IncomeSelector({ targetIncome, customIncome, onQuickSelect, onCustomChange }) {
  const isCustomActive = targetIncome && !QUICK_INCOMES.includes(targetIncome)

  return (
    <div className="step-block">
      <div className="step-content">
        <h2 className="step-title">¿Cuál es tu meta de ingresos en Olé?</h2>
        <p className="step-subtitle">Elige tu meta mensual en dólares</p>

        <div className="income-grid">
          {QUICK_INCOMES.map((amt) => (
            <button
              key={amt}
              className={`income-btn${targetIncome === amt && !isCustomActive ? ' income-btn--active' : ''}`}
              onClick={() => onQuickSelect(amt)}
            >
              {fmt(amt)}
              <span className="income-btn-period">/mes</span>
            </button>
          ))}
        </div>

        <div className={`income-custom${isCustomActive ? ' income-custom--active' : ''}`}>
          <span className="income-custom-label">Otro monto:</span>
          <div className="income-custom-wrap">
            <span className="income-custom-prefix">$</span>
            <input
              type="number"
              min={100}
              step={100}
              placeholder="4200"
              value={customIncome}
              onChange={(e) => onCustomChange(e.target.value)}
            />
            <span className="income-custom-suffix">mensuales</span>
          </div>
        </div>

        <p className="income-benchmark">
          Los asesores activos en OléLife ganan en promedio <strong>$3,200/mes</strong> · Los mejores superan <strong>$6,000/mes</strong>
        </p>
      </div>
    </div>
  )
}

// ─── Componente: selector de frecuencia ──────────────────────────────────────
function FrequencySelector({ selected, onChange }) {
  return (
    <div className="freq-block">
      <p className="freq-title">¿Con qué frecuencia pagan tus clientes?</p>
      <div className="freq-grid">
        {FREQUENCIES.map((f) => (
          <button
            key={f.key}
            className={`freq-btn${selected === f.key ? ' freq-btn--active' : ''}`}
            onClick={() => onChange(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Componente: barra de proyección mensual ──────────────────────────────────
function ProjectionBar({ projection, targetIncome, goalMonthIndex }) {
  const max = projection[projection.length - 1]
  const goalPct = Math.min(98, Math.round((targetIncome / max) * 100))

  return (
    <div className="projection">
      <p className="projection-title">Proyección de ingresos — primeros 12 meses</p>
      <div className="projection-wrap">
        <div className="projection-bars">
          {projection.map((val, i) => {
            const pct = Math.min(100, (val / max) * 100)
            const isGoal = val >= targetIncome
            const isGoalMonth = i === goalMonthIndex

            return (
              <div key={i} className={`proj-bar-col${isGoalMonth ? ' proj-bar-col--goal-month' : ''}`}>
                {isGoalMonth && (
                  <div className="proj-goal-marker">
                    <span className="proj-goal-marker-text">META {fmt(targetIncome)}</span>
                    <span className="proj-goal-marker-sub">Mes {i + 1}</span>
                  </div>
                )}
                <div className="proj-bar-track">
                  <div
                    className={`proj-bar-fill${isGoal ? ' proj-bar-fill--goal' : ''}`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="proj-bar-label">
                  {i === 0 || i === 2 || i === 5 || i === 11 ? `Mes ${i + 1}` : ''}
                </span>
              </div>
            )
          })}
        </div>

        {/* Línea horizontal de meta */}
        <div className="projection-goal-line" style={{ bottom: `calc(${goalPct}% + 18px)` }}>
          <div className="projection-goal-dash" />
        </div>
      </div>
    </div>
  )
}

// ─── Componente: accordeon del perfil ────────────────────────────────────────
function ProfileAccordion({ result, policiesCeil, targetIncome }) {
  const p = result.profile
  return (
    <details className="profile-accordion">
      <summary className="profile-accordion-toggle">
        ¿Cómo calculamos esto?
        <span className="accordion-arrow">›</span>
      </summary>
      <div className="profile-accordion-body">
        <p className="accordion-intro">
          Perfil promedio de agentes activos en <strong>{p.name}</strong>:
        </p>
        <table className="accordion-table">
          <tbody>
            <tr>
              <td>Prima anualizada por póliza</td>
              <td>{fmt(p.avgPremium)}</td>
            </tr>
            <tr>
              <td>Prima add-ons promedio</td>
              <td>{p.addonPremium > 0 ? fmt(p.addonPremium) : '—'}</td>
            </tr>
            <tr>
              <td>Nivel de comisión Año 1</td>
              <td>{p.commissionLevel}%</td>
            </tr>
            <tr className="accordion-row-highlight">
              <td>Comisión por venta (Año 1)</td>
              <td>{fmt(result.year1PerPolicy)}</td>
            </tr>
            <tr>
              <td>= ({fmt(p.avgPremium)} × {p.commissionLevel}%) + ({fmt(p.addonPremium)} × 15%)</td>
              <td></td>
            </tr>
            <tr className="accordion-row-highlight">
              <td>Pólizas necesarias por mes</td>
              <td>⌈{result.policiesPerMonth.toFixed(2)}⌉ = {policiesCeil}</td>
            </tr>
            <tr>
              <td>= ⌈{fmt(targetIncome)} ÷ {fmt(result.year1PerPolicy)}⌉</td>
              <td></td>
            </tr>
            <tr>
              <td>Frecuencia de pago clientes</td>
              <td>{result.frequency.label} ({result.frequency.periods} cuotas/año)</td>
            </tr>
            <tr>
              <td>Ingreso mes 1 (1 cuota de {result.frequency.periods})</td>
              <td>{fmt(result.month1Income)}</td>
            </tr>
            <tr>
              <td>Renovación anual por póliza (Años 2–6)</td>
              <td>{fmt(result.renewalPerPolicy)}</td>
            </tr>
            <tr>
              <td>Renovaciones proyectadas a 12 meses</td>
              <td>{fmt(result.bookValue12m)}/año</td>
            </tr>
          </tbody>
        </table>
        <p className="accordion-formula">
          <code>
            Comisión/venta = prima × nivel% + add-ons × 15%{'\n'}
            Pólizas/mes = ⌈meta mensual ÷ comisión/venta⌉{'\n'}
            Ingreso mes 1 = pólizas/mes × comisión × (1/cuotas){'\n'}
            Por semana = pólizas/mes ÷ 4{'\n'}
            Renovaciones = pólizas/mes × 12 × (prima × 4%)
          </code>
        </p>
      </div>
    </details>
  )
}

// ─── Componente: panel de resultados ─────────────────────────────────────────
function ResultsPanel({ result, targetIncome }) {
  if (!result) return null

  const policiesCeil   = Math.ceil(result.policiesPerMonth)
  const policiesPerWeek = (policiesCeil / 4).toFixed(1)
  const p = result.profile
  const isAnnual = result.frequency.key === 'annual'

  return (
    <div className="results-panel">
      <div className="results-gradient-bar" />
      <div className="results-inner">
        <h3 className="results-headline">Tu plan personalizado</h3>
        <p className="results-subheadline">
          Para ganar <span className="results-headline-amount">{fmt(targetIncome)}/mes</span>
        </p>

        {/* Barra de progreso hacia el top del país */}
        <div className="goal-tracker">
          <div className="goal-tracker-labels">
            <span>Tu meta</span>
            <span>Top {p.name}: {fmt(p.topEarner)}/mes</span>
          </div>
          <div className="goal-tracker-bar">
            <div
              className="goal-tracker-fill"
              style={{ width: `${Math.min(100, Math.round((targetIncome / p.topEarner) * 100))}%` }}
            />
          </div>
          <p className="goal-tracker-label">
            {targetIncome >= p.topEarner
              ? '🏆 Superás al mejor asesor del país'
              : `Estás al ${Math.round((targetIncome / p.topEarner) * 100)}% del top de ${p.name}`}
          </p>
        </div>

        {/* Cards */}
        <div className="results-cards">
          <div className="result-hero">
            <div className="result-hero-label">Pólizas por mes</div>
            <div className="result-hero-value">{policiesCeil}</div>
            <div className="result-hero-sub">pólizas nuevas a vender</div>
          </div>

          <div className="results-secondary-grid">
            <div className="result-secondary">
              <div className="result-secondary-label">Por semana</div>
              <div className="result-secondary-value">{policiesPerWeek}</div>
              <div className="result-secondary-sub">pólizas nuevas</div>
            </div>

            <div className="result-secondary">
              <div className="result-secondary-label">Prima anualizada promedio</div>
              <div className="result-secondary-value">{fmt(p.avgPremium)}</div>
              <div className="result-secondary-sub">por ventas nuevas</div>
            </div>
          </div>
        </div>

        {/* Impacto de frecuencia */}
        {!isAnnual && (
          <div className="freq-impact">
            <div className="freq-impact-row">
              <div className="freq-impact-card">
                <div className="freq-impact-label">Ingreso en tu mes 1</div>
                <div className="freq-impact-value">{fmt(result.month1Income)}</div>
                <div className="freq-impact-sub">con frecuencia {result.frequency.label.toLowerCase()}</div>
              </div>
              <div className="freq-impact-card freq-impact-card--highlight">
                <div className="freq-impact-label">Alcanzás tu meta en</div>
                <div className="freq-impact-value">
                  {result.monthsToGoal ? `Mes ${result.monthsToGoal}` : '+ 12 meses'}
                </div>
                <div className="freq-impact-sub">vendiendo {policiesCeil} pólizas/mes</div>
              </div>
            </div>
          </div>
        )}

        {/* Proyección mensual */}
        <ProjectionBar
          projection={result.monthlyProjection}
          targetIncome={targetIncome}
          goalMonthIndex={result.goalMonthIndex}
        />

        {/* Nota renovaciones */}
        <div className="renewal-note">
          <div className="renewal-note-icon">📈</div>
          <div className="renewal-note-text">
            Si mantenés este ritmo los 12 meses, generarás{' '}
            <strong>{fmt(result.bookValue12m)}/año</strong> en renovaciones —
            sin vender ninguna póliza adicional.
          </div>
        </div>

        <ProfileAccordion result={result} policiesCeil={policiesCeil} targetIncome={targetIncome} />
      </div>
    </div>
  )
}

// ─── App principal ────────────────────────────────────────────────────────────
export default function App() {
  const [targetIncome, setTargetIncome]   = useState(null)
  const [customIncome, setCustomIncome]   = useState('')
  const [frequency, setFrequency]         = useState('annual')
  const [showResults, setShowResults]     = useState(false)

  const handleQuickSelect = (amt) => {
    setTargetIncome(amt)
    setCustomIncome('')
    setShowResults(false)
  }

  const handleCustomChange = (val) => {
    setCustomIncome(val)
    const parsed = Number(val)
    if (parsed > 0) setTargetIncome(parsed)
    setShowResults(false)
  }

  const handleFrequencyChange = (key) => {
    setFrequency(key)
    setShowResults(false)
  }

  const handleCalculate = () => {
    if (targetIncome > 0) setShowResults(true)
  }

  const result = useMemo(
    () => (showResults && targetIncome ? calculate(targetIncome, DEMO_COUNTRY, frequency) : null),
    [targetIncome, frequency, showResults]
  )

  return (
    <div className="app">
      <header className="app-header">
        <div className="logo">
          <span className="logo-ole">Olé</span>
          <span className="logo-life">Life</span>
        </div>
        <p className="subtitle">Calculadora de Ingresos para Asesores</p>
      </header>

      <div className="wizard-card">
        <IncomeSelector
          targetIncome={targetIncome}
          customIncome={customIncome}
          onQuickSelect={handleQuickSelect}
          onCustomChange={handleCustomChange}
        />

        <FrequencySelector selected={frequency} onChange={handleFrequencyChange} />

        <div className="calculate-row">
          <button
            className="btn-calculate"
            onClick={handleCalculate}
            disabled={!targetIncome}
          >
            Calcular →
          </button>
        </div>

        <ResultsPanel result={result} targetIncome={targetIncome} />
      </div>

      <footer className="app-footer">
        <p>Basado en el Plan de Compensación de OléLife · Solo para uso interno</p>
      </footer>
    </div>
  )
}
