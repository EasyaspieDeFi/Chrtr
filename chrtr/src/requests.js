import axios from "axios"
import baseurl from './baseurl'

const BASE_URL = `${baseurl}/api/v1`

export const publicRequest = axios.create({
  baseURL: BASE_URL
})