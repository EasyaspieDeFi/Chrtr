import { publicRequest } from "../../requests"

async function getTopTokens() {

    const response = await publicRequest.get(`/toppairs`)
    return await response.data
}

export default getTopTokens