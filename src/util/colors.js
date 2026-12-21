import { hcl } from 'd3-color'
import { isString } from 'lodash/fp'
import colorbrewer from '../constants/colorbrewer.js'

// Allowed color scales from ColorBrewer for EE (needs to have at least 9 classes)
export const colorScales = [
    // Sequential
    'YlOrBr',
    'Reds',
    'YlGn',
    'Greens',
    'Vegetation',
    'Purples',
    'Blues',
    'BuPu',
    'RdPu',
    'PuRd',
    'Greys',
    'YlOrBr_reverse',
    'Reds_reverse',
    'YlGn_reverse',
    'Greens_reverse',
    'Vegetation_reverse',
    'Purples_reverse',
    'Blues_reverse',
    'BuPu_reverse',
    'RdPu_reverse',
    'PuRd_reverse',
    'Greys_reverse',
    // Diverging
    'PuOr',
    'BrBG',
    'PRGn',
    'PiYG',
    'RdBu',
    'RdGy',
    'RdYlBu',
    'Spectral',
    'RdYlGn',
    'PuOr_reverse',
    'BrBG_reverse',
    'PRGn_reverse',
    'PiYG_reverse',
    'RdBu_reverse',
    'RdGy_reverse',
    'RdYlBu_reverse',
    'Spectral_reverse',
    'RdYlGn_reverse',
    // Qualitative
    'Paired',
    'Pastel1',
    'Set1',
    'Set3',
]

// Returns a color brewer scale for a number of classes
export const getColorPalette = (scale, classes) => colorbrewer[scale][classes]

// Returns color scale name for a palette
// join(',') is used to compare two arrays of colors
export const getColorScale = (palette) =>
    colorScales.find(
        (name) =>
            colorbrewer[name][palette.length]?.join(',') === palette.join(',')
    )

// Returns colors for a legend with a number of classes, taken from the color scale's palette
export const getColorsForClasses = (colorScale, classes) => {
    // A single color is saved as text
    if (!Array.isArray(colorScale) || classes === colorScale.length) {
        return colorScale
    }
    // Palettes start at 3 colors
    if (classes === 1) {
        return [colorScale[Math.floor((colorScale.length - 1) / 2)]]
    }
    if (classes === 2) {
        return [colorScale[0], colorScale.at(-1)]
    }
    const scale = getColorScale(colorScale)
    return (scale && colorbrewer[scale][classes]) || colorScale
}

export const defaultColorScaleName = 'YlOrBr'
export const defaultClasses = 5
export const defaultColorScale = getColorPalette(
    defaultColorScaleName,
    defaultClasses
)

// Correct colors not adhering to the css standard (add missing #)
export const cssColor = (color) => {
    if (!isString(color)) {
        return color
    } else if (color === '##normal') {
        // ##normal is used in old map favorites
        return null // Will apply default color
    }
    return (/(^[0-9A-F]{6}$)|(^[0-9A-F]{3}$)/i.test(color) ? '#' : '') + color
}

// Returns an unique color (first from an array, then random but still unique)
export const getUniqueColor = (defaultColors) => {
    const colors = [...defaultColors]

    function randomColor() {
        const color = '#000000'.replaceAll('0', () =>
            (~~(Math.random() * 16)).toString(16)
        )

        // Recursive until color is unique
        if (colors.includes(color)) {
            return randomColor()
        }

        colors.push(color)

        return color
    }

    return (index) => colors[index] || randomColor()
}

export const getCssColor = (cssVar) =>
    getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim()

// Returns true if a color is dark
export const isDarkColor = (color) => hcl(color).l < 70

// Returns constrasting color
export const getContrastColor = (color) =>
    isDarkColor(color) ? '#fff' : '#000'
