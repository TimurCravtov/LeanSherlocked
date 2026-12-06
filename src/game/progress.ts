import { useEffect, useState } from 'react'

export interface Progress {
  solved: string[]
  hints: Record<string, number>
  drafts: Record<string, string>
  closedCases: string[]
}

const KEY = 'lambda-lane-progress-v1'
const EMPTY: Progress = { solved: [], hints: {}, drafts: {}, closedCases: [] }

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY
  } catch {
    return EMPTY
  }
}

export function useProgress() {
  const [progress, setProgress] = useState<Progress>(load)
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(progress))
  }, [progress])
  const reset = () => setProgress(EMPTY)
  return { progress, setProgress, reset }
}
