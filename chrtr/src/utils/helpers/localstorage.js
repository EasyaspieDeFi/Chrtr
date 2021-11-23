// Localstorage for custom labels, bookmarks, ...
export const loadStorageState = (state) => {
    try {
        const localState = localStorage.getItem(state)
        return !!localState ? JSON.parse(localState) : undefined
    } catch (error) {
        console.error('Failed loading a state')
    }
}

export const setStorageState = (state, value) => {
    try {
        localStorage.setItem(state, JSON.stringify(value))
    } catch(error) {
        console.error('Failed setting a state')
    }
}

export const removeStorageState = (state) => {
    try {
        localStorage.removeItem(state)
    } catch(error) {
        console.log('Failed removing a state')
    }
}