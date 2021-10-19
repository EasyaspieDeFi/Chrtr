const Reducer = (state, action) => {
    switch (action.type) {
        case 'SET_SEARCHRESULTS':
            return {
                ...state,
                results: action.payload
            }
        case 'SET_ERROR':
            return {
                ...state,
                error: action.payload
            }

        case "SEARCH_MOVIES_REQUEST":
            return {
                ...state,
                errorMessage: null
            }

        default:
            return state
    }
}

export default Reducer