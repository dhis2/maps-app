import { useEffect, useRef, useState } from 'react'

// Puts the caret back where the typing mask leaves it, in the input inside `ref`
const useMaskCaret = () => {
    const ref = useRef()
    // A new object on every keystroke, so the caret is set again after each mask
    const [caret, setCaret] = useState(null)

    useEffect(() => {
        if (caret) {
            ref.current
                ?.querySelector('input')
                ?.setSelectionRange(caret.position, caret.position)
        }
    }, [caret])

    return {
        ref,
        getCaret: () => ref.current?.querySelector('input')?.selectionStart,
        setCaret: (position) => setCaret({ position }),
    }
}

export default useMaskCaret
