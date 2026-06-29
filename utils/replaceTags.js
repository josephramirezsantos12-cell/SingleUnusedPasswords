function replaceTags(value, customer) {

    if (value === undefined || value === null) return value;

    return String(value)
        .replaceAll("{email}", customer.email || "")
        .replaceAll("{firstname}", customer.first_name || "")
        .replaceAll("{lastname}", customer.last_name || "")
        .replaceAll("{fullname}", `${customer.first_name || ""} ${customer.last_name || ""}`.trim())
        .replaceAll("{phone}", customer.phone || "")
        .replaceAll("{product}", customer.product_name || "")
        .replaceAll("{sku}", customer.sku || "")
        .replaceAll("{price}", customer.price || "")
        .replaceAll("{quantity}", customer.quantity || "");

}

module.exports = replaceTags;