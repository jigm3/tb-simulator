import { describe, expect, it } from 'vitest'
import { DEFAULT_CONTROLS } from '../model/controls.ts'
import { decodeScenario, encodeScenario } from './urlState.ts'

describe('shareable scenario URLs', () => {
  it('stores the infectiousness setting on its own', () => {
    expect(encodeScenario(DEFAULT_CONTROLS, 142, 142, 'high')).toBe('?inf=high')
    expect(decodeScenario('?inf=high')).toEqual({ controls: DEFAULT_CONTROLS, seed: null, infectiousness: 'high' })
  })

  it('writes nothing for the baseline', () => {
    expect(encodeScenario(DEFAULT_CONTROLS, 142, 142)).toBe('')
    expect(decodeScenario('')).toEqual({ controls: DEFAULT_CONTROLS, seed: null, infectiousness: 'typical' })
  })

  it('round-trips a full plan and seed', () => {
    const plan = {
      ...DEFAULT_CONTROLS,
      screeningEnabled: true,
      screeningMethod: 'cxr' as const,
      screeningIntervalDays: 90,
      tptEnabled: true,
      tptCoverage: 0.6,
      tptCompletion: 0.9,
      adherence: 0.95,
      nightWindowsOpenShare: 0.5,
      diagnosisDelayDays: 30,
      cashSupport: true,
      outreach: true,
    }
    const s = encodeScenario(plan, 7, 142, 'veryHigh')
    expect(s).toBe('?delay=30&screen=cxr&every=90&tpt=60%2C90&finish=95&windows=50&cash=1&outreach=1&inf=veryHigh&seed=7')
    expect(decodeScenario(s)).toEqual({ controls: plan, seed: 7, infectiousness: 'veryHigh' })
  })

  it('clamps out-of-range values and ignores junk', () => {
    const { controls, seed, infectiousness } = decodeScenario('?delay=1&cash=yes&outreach=0&windows=abc&screen=xray&finish=10&seed=-3&inf=extreme')
    expect(infectiousness).toBe('typical')
    expect(controls.diagnosisDelayDays).toBe(14)
    expect(controls.cashSupport).toBe(false)
    expect(controls.outreach).toBe(false)
    expect(controls.nightWindowsOpenShare).toBe(DEFAULT_CONTROLS.nightWindowsOpenShare)
    expect(controls.screeningEnabled).toBe(false)
    expect(controls.adherence).toBe(0.5)
    expect(seed).toBeNull()
  })
})
