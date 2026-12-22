// Accessing localStorage itself may throw in restricted browsing contexts.
export function createStorage(getStorage: () => Storage = () => window.localStorage) {
  const key = (name: string) => '3dcena:' + name
  return {
    read<T>(name: string, valid: (value: unknown) => value is T, fallback: T): T {
      try {
        const value: unknown = JSON.parse(getStorage().getItem(key(name)) ?? 'null')
        return valid(value) ? value : fallback
      } catch { return fallback }
    },
    write(name: string, value: unknown) {
      try {
        const data = JSON.stringify(value)
        if (data === undefined) return false
        getStorage().setItem(key(name), data)
        return true
      } catch { return false }
    },
    remove(name: string) {
      try { getStorage().removeItem(key(name)); return true } catch { return false }
    },
  }
}
