import { useEffect, useRef, useState } from 'react'

const MIN_COLUMN_WIDTH = 100

// A last column of fixedLastWidth (the row actions) is left out of the
// measured and scaled widths
export const useColumnWidths = ({
    availableWidth,
    headers,
    error,
    fixedLastWidth = 0,
}) => {
    const headerRowRef = useRef(null)
    const minColumnWidthsRef = useRef([])
    const [columnWidths, setColumnWidths] = useState([])

    useEffect(() => {
        // Measure column widths in auto layout, then switch to fixed to prevent content shift during virtual scrolling
        if (columnWidths.length === 0 && headerRowRef.current) {
            const frameId = requestAnimationFrame(() => {
                if (!headerRowRef.current) {
                    return
                }

                const measuredColumnWidths = []
                const cells = [...headerRowRef.current.cells]
                if (fixedLastWidth) {
                    cells.pop()
                }

                for (const cell of cells) {
                    const rect = cell.getBoundingClientRect()
                    measuredColumnWidths.push(
                        Math.max(MIN_COLUMN_WIDTH, Math.floor(rect.width))
                    )
                }

                minColumnWidthsRef.current = measuredColumnWidths
                setColumnWidths(measuredColumnWidths)
            })

            return () => cancelAnimationFrame(frameId)
        }
    }, [columnWidths, fixedLastWidth])

    // The table rebuilds its headers on every data change, timeline periods included
    const columnsKey = (headers ?? [])
        .map(({ dataKey, name }) => `${dataKey}:${name}`)
        .join('|')

    useEffect(() => {
        // Reset to auto layout for re-measurement when the columns change
        if (!error) {
            minColumnWidthsRef.current = []
            setColumnWidths([])
        }
    }, [columnsKey, error])

    useEffect(() => {
        // Scale column widths proportionally on resize, clamped to initial measured widths
        if (!error) {
            setColumnWidths((prev) => {
                if (prev.length === 0) {
                    return prev
                }
                const prevTotal = prev.reduce((sum, w) => sum + w, 0)
                if (prevTotal === 0 || availableWidth === 0) {
                    return []
                }
                const minWidths = minColumnWidthsRef.current
                return prev.map((w, i) =>
                    Math.max(
                        minWidths[i] ?? 0,
                        Math.round(
                            (w / prevTotal) * (availableWidth - fixedLastWidth)
                        )
                    )
                )
            })
        }
    }, [availableWidth, error, fixedLastWidth])

    return { headerRowRef, columnWidths }
}
