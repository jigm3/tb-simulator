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
      chestCenterOpen: false,
      vdot: true,
      contactInvestigation: true,
      contactEvaluated: 0.85,
      ltbiTesting: true,
      regimen: '4R' as const,
      shelterScreening: true,
      shelterScreeningIntervalDays: 90,
      adherence: 0.9,
      diagnosisDelayDays: 30,
    }
    const s = encodeScenario(plan, 7, 142, 'veryHigh')
    expect(s).toBe('?delay=30&closed=1&vdot=1&contacts=85&ltbi=4R&shelter=90&finish=90&inf=veryHigh&seed=7')
    expect(decodeScenario(s)).toEqual({ controls: plan, seed: 7, infectiousness: 'veryHigh' })
    // a regimen choice without testing is kept too
    const r = { ...DEFAULT_CONTROLS, regimen: '9H' as const }
    expect(encodeScenario(r, null, 142)).toBe('?regimen=9H')
    expect(decodeScenario('?regimen=9H').controls).toEqual(r)
  })

  it('clamps out-of-range values and ignores junk', () => {
    const { controls, seed, infectiousness } = decodeScenario('?delay=1&closed=yes&vdot=0&contacts=5&ltbi=6H&regimen=xx&shelter=1&finish=10&seed=-3&inf=extreme')
    expect(infectiousness).toBe('typical')
    expect(controls.diagnosisDelayDays).toBe(14)
    expect(controls.chestCenterOpen).toBe(true)
    expect(controls.vdot).toBe(false)
    expect(controls.contactInvestigation).toBe(true)
    expect(controls.contactEvaluated).toBe(0.3)
    expect(controls.ltbiTesting).toBe(true)
    expect(controls.regimen).toBe(DEFAULT_CONTROLS.regimen)
    expect(controls.shelterScreeningIntervalDays).toBe(30)
    expect(controls.adherence).toBe(0.5)
    expect(seed).toBeNull()
  })

  it('keeps a style pitch in the address but leaves the scenario alone', () => {
    expect(encodeScenario(DEFAULT_CONTROLS, 142, 142, 'typical', 'blueprint')).toBe('?style=blueprint')
    expect(encodeScenario({ ...DEFAULT_CONTROLS, vdot: true }, 142, 142, 'typical', 'terminal')).toBe('?vdot=1&style=terminal')
    expect(decodeScenario('?vdot=1&style=terminal').controls.vdot).toBe(true)
  })
})
