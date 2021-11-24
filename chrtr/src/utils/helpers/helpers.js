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
    maximumSignificantDigits: 4,
})

export const decimalFormatter = new Intl.NumberFormat(locales, {
    style: "decimal",
    minimumSignificantDigits: 1,
    maximumSignificantDigits: 4,
})

// Refresh list - Settings
export const refreshList = [{ value: 10, label: 10 }, { value: 30, label: 30 }, { value: 60, label: 60 }, { value: 120, label: 120 }, { value: 180, label: 180 }]
// Amount of trades to display - Settings
export const displayList = [{ value: 10, label: 10 }, { value: 25, label: 25 }, { value: 50, label: 50 }, { value: 100, label: 100 }, { value: 250, label: 250 }, { value: 500, label: 500 }, { value: 750, label: 750 }, { value: 1000, label: 1000 }]

