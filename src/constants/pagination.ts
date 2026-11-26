export const DEFAULT_PAGE_SIZE = 20

export const PAGE_SIZE_OPTIONS = [20, 50, 100]

export function getPageSizeOptions(currentPageSize: number): number[] {
    return [...new Set([...PAGE_SIZE_OPTIONS, currentPageSize])].sort((left, right) => left - right)
}
