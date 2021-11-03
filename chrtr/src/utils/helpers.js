export const shortenAddress = (address) => address.substr(0, 5) + "..." + address.substr(-3)

const locales = ["en-US"]
export const currencyFormatter = new Intl.NumberFormat(locales, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
})

export const currencyFormattervolume = new Intl.NumberFormat(locales, {
    style: "currency",
    currency: "USD",
    // minimumFractionDigits: 4,
    maximumSignificantDigits: 4,
})

export const decimalFormatter = new Intl.NumberFormat(locales, {
    style: "decimal",
    minimumSignificantDigits: 1,
    maximumSignificantDigits: 4,
})